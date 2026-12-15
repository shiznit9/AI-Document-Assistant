from langchain_core.documents import Document
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_postgres import PGVector
from sqlalchemy import delete as sa_delete, func, select

from config import settings


class VectorStoreManager:
    """
    Creates and manages the application's PostgreSQL (pgvector) vector store.
    """

    @staticmethod
    def load(
        embedding_model: HuggingFaceEmbeddings,
    ) -> PGVector:
        """
        Connects to PostgreSQL + pgvector and ensures the collection/extension exist.
        """
        return PGVector(
            embeddings=embedding_model,
            collection_name=settings.PGVECTOR_COLLECTION_NAME,
            connection=settings.DATABASE_URL,
            use_jsonb=True,
        )

    @staticmethod
    def add_documents(
        vector_store: PGVector,
        documents: list[Document],
    ) -> None:
        """
        Adds new document chunks to the pgvector store.
        """
        if not documents:
            return

        vector_store.add_documents(documents)

    @staticmethod
    def delete_by_document_name(
        vector_store: PGVector,
        document_name: str,
    ) -> None:
        """
        Deletes all chunks belonging to a document by its document_name metadata.
        """
        with vector_store._make_sync_session() as session:
            collection = vector_store.get_collection(session)
            if not collection:
                return

            stmt = sa_delete(vector_store.EmbeddingStore).where(
                vector_store.EmbeddingStore.collection_id == collection.uuid,
                vector_store.EmbeddingStore.cmetadata["document_name"].astext
                == document_name,
            )
            session.execute(stmt)
            session.commit()

    @staticmethod
    def list_documents(vector_store: PGVector) -> list[dict]:
        """
        Aggregates ingested document metadata and chunk counts from pgvector.
        """
        with vector_store._make_sync_session() as session:
            collection = vector_store.get_collection(session)
            if not collection:
                return []

            metadatas = (
                session.execute(
                    select(vector_store.EmbeddingStore.cmetadata).where(
                        vector_store.EmbeddingStore.collection_id == collection.uuid
                    )
                )
                .scalars()
                .all()
            )

        grouped: dict[str, dict] = {}
        for meta in metadatas:
            if not meta:
                continue
            name = meta.get("document_name") or "unknown"
            if name not in grouped:
                grouped[name] = {
                    "document_name": name,
                    "file_type": meta.get("file_type", "doc"),
                    "file_hash": meta.get("file_hash", ""),
                    "chunk_count": 0,
                }
            grouped[name]["chunk_count"] += 1

        return sorted(grouped.values(), key=lambda d: d["document_name"].lower())

    @staticmethod
    def count_chunks(vector_store: PGVector) -> int:
        """
        Returns the total number of stored chunks in the pgvector collection.
        """
        with vector_store._make_sync_session() as session:
            collection = vector_store.get_collection(session)
            if not collection:
                return 0

            count = session.execute(
                select(func.count())
                .select_from(vector_store.EmbeddingStore)
                .where(vector_store.EmbeddingStore.collection_id == collection.uuid)
            ).scalar_one()

        return int(count)

    @staticmethod
    def document_exists(
        vector_store: PGVector,
        file_hash: str,
    ) -> bool:
        """
        Checks whether a document with the given SHA-256 file hash already exists.
        """
        with vector_store._make_sync_session() as session:
            collection = vector_store.get_collection(session)
            if not collection:
                return False

            exists_id = session.execute(
                select(vector_store.EmbeddingStore.id)
                .where(
                    vector_store.EmbeddingStore.collection_id == collection.uuid,
                    vector_store.EmbeddingStore.cmetadata["file_hash"].astext
                    == file_hash,
                )
                .limit(1)
            ).scalar_one_or_none()

        return exists_id is not None
