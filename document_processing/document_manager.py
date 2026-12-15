from pathlib import Path

from langchain_postgres import PGVector

from document_processing.document_loader import DocumentLoader
from document_processing.document_splitter import DocumentSplitter
from embeddings.embedding_manager import EmbeddingManager
from vector_store.vector_store_manager import VectorStoreManager


class DocumentManager:
    """
    Coordinates the document ingestion workflow.
    """

    @staticmethod
    def ingest(
        file_path: Path,
        vector_store: PGVector | None = None,
    ) -> str:
        """
        Loads a document, checks for duplicates, splits it into chunks,
        generates embeddings, and stores them in the vector database.

        Args:
            file_path: Path to the document.
            vector_store: Optional pre-loaded PGVector store instance.

        Returns:
            Status string: 'ingested', 'duplicate_skipped', or 'empty_skipped'.
        """
        documents = DocumentLoader.load(file_path)

        if not documents:
            print(f"No extractable text in '{file_path.name}'. Skipping ingestion.")
            return "empty_skipped"

        file_hash = documents[0].metadata["file_hash"]

        if vector_store is None:
            embedding_model = EmbeddingManager.get_embedding_model()
            vector_store = VectorStoreManager.load(
                embedding_model=embedding_model,
            )

        if VectorStoreManager.document_exists(
            vector_store=vector_store,
            file_hash=file_hash,
        ):
            print(f"Document '{file_path.name}' already exists. Skipping ingestion.")
            return "duplicate_skipped"

        # Remove stale chunks if an older version of this file was previously ingested
        VectorStoreManager.delete_by_document_name(
            vector_store=vector_store,
            document_name=file_path.name,
        )

        chunks = DocumentSplitter.split(documents)

        if not chunks:
            print(f"No text chunks generated for '{file_path.name}'. Skipping ingestion.")
            return "empty_skipped"

        VectorStoreManager.add_documents(
            vector_store=vector_store,
            documents=chunks,
        )
        return "ingested"