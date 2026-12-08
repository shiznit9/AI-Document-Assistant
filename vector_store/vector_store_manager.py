from langchain_core.documents import Document
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_chroma import Chroma

from config import settings

class VectorStoreManager:
    """
    Creates and manages the application's Chroma vector store.
    """

    @staticmethod
    def load(
        embedding_model: HuggingFaceEmbeddings,
    ) -> Chroma:
        """
        Loads the application's Chroma vector store.
        If it doesn't exist, Chroma will create it automatically.
        """

        vector_store = Chroma(
            persist_directory=settings.CHROMA_DB_DIRECTORY,
            embedding_function=embedding_model,
        )

        return vector_store

    @staticmethod
    def add_documents(
        vector_store: Chroma,
        documents: list[Document],
    ) -> None:
        """
        Adds new document chunks to the vector store.
        """
        if not documents:
            return

        vector_store.add_documents(documents)

    @staticmethod
    def delete_by_document_name(
        vector_store: Chroma,
        document_name: str,
    ) -> None:
        """
        Deletes all chunks belonging to a document by its document_name metadata.
        """
        results = vector_store.get(
            where={
                "document_name": document_name,
            }
        )

        if results["ids"]:
            vector_store.delete(ids=results["ids"])

    @staticmethod
    def list_documents(vector_store: Chroma) -> list[dict]:
        """
        Aggregates ingested document metadata and chunk counts from the vector store.
        """
        results = vector_store.get(include=["metadatas"])
        metadatas = results.get("metadatas") or []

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
    def count_chunks(vector_store: Chroma) -> int:
        """
        Returns the total number of stored chunks in the vector store.
        """
        results = vector_store.get(include=[])
        return len(results.get("ids") or [])

    @staticmethod
    def document_exists(
        vector_store: Chroma,
        file_hash: str,
    ) -> bool:
        """
        Checks whether a document with the given file hash already
        exists in the vector store.

        Args:
            vector_store: Chroma vector store instance.
            file_hash: SHA-256 hash of the document.

        Returns:
            True if the document already exists, otherwise False.
        """

        results = vector_store.get(
            where={
                "file_hash": file_hash,
            },
            limit=1,
        )

        return len(results["ids"]) > 0