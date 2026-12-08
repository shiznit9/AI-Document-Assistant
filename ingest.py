from pathlib import Path

from document_processing.document_loader import DocumentLoader
from document_processing.document_manager import DocumentManager
from embeddings.embedding_manager import EmbeddingManager
from vector_store.vector_store_manager import VectorStoreManager

DOCUMENTS_DIRECTORY = Path("data/documents")


def main() -> None:

    print(f"Scanning '{DOCUMENTS_DIRECTORY}'...\n")

    embedding_model = EmbeddingManager.get_embedding_model()
    vector_store = VectorStoreManager.load(embedding_model=embedding_model)

    for file_path in DOCUMENTS_DIRECTORY.rglob("*"):

        if not file_path.is_file() or file_path.name == ".gitkeep":
            continue

        if not DocumentLoader.is_supported(file_path):
            print(f"Skipping unsupported file: {file_path.name}")
            continue

        print(f"Ingesting: {file_path.name}")

        try:
            DocumentManager.ingest(file_path, vector_store=vector_store)
        except Exception as e:
            print(f"Failed to ingest '{file_path.name}': {e}")

    print("\nDocument ingestion completed.")


if __name__ == "__main__":
    main()