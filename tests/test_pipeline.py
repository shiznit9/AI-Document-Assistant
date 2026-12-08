import tempfile
import unittest
from pathlib import Path
from unittest.mock import MagicMock, patch

from langchain_core.documents import Document
from langchain_core.embeddings import Embeddings

from config import settings
from document_processing.document_loader import DocumentLoader
from document_processing.document_manager import DocumentManager
from document_processing.document_metadata import DocumentMetadata
from llm.llm_manager import LLMManager
from rag.rag_manager import RAGManager
from retrieval.retriever_manager import RetrieverManager
from vector_store.vector_store_manager import VectorStoreManager


class FakeEmbeddings(Embeddings):
    """Minimal deterministic embeddings for offline unit tests."""

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        return [[float(len(t) % 10), 1.0, 0.5, 0.25] for t in texts]

    def embed_query(self, text: str) -> list[float]:
        return [float(len(text) % 10), 1.0, 0.5, 0.25]


class TestDocumentLoaderAndMetadata(unittest.TestCase):
    def test_is_supported(self) -> None:
        self.assertTrue(DocumentLoader.is_supported(Path("sample.pdf")))
        self.assertTrue(DocumentLoader.is_supported(Path("NOTES.TXT")))
        self.assertTrue(DocumentLoader.is_supported(Path("data.json")))
        self.assertFalse(DocumentLoader.is_supported(Path("image.png")))

    def test_load_missing_file_raises(self) -> None:
        with self.assertRaises(FileNotFoundError):
            DocumentLoader.load(Path("nonexistent_file.txt"))

    def test_load_unsupported_file_raises(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "file.xyz"
            p.write_text("hello", encoding="utf-8")
            with self.assertRaises(ValueError):
                DocumentLoader.load(p)

    def test_load_utf8_text_adds_metadata(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "utf8_sample.txt"
            p.write_text("Café résumé — UTF-8 content.", encoding="utf-8")
            docs = DocumentLoader.load(p)
            self.assertEqual(len(docs), 1)
            self.assertIn("Café", docs[0].page_content)
            self.assertEqual(docs[0].metadata["document_name"], "utf8_sample.txt")
            self.assertEqual(docs[0].metadata["file_type"], "txt")
            self.assertEqual(
                docs[0].metadata["file_hash"],
                DocumentMetadata.generate_file_hash(p),
            )

    def test_ingest_empty_file_skips_without_crashing(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "empty.txt"
            p.write_text("", encoding="utf-8")
            mock_store = MagicMock()
            DocumentManager.ingest(p, vector_store=mock_store)
            mock_store.add_documents.assert_not_called()


class TestVectorStoreAndManagers(unittest.TestCase):
    def test_add_exists_and_delete_by_document_name(self) -> None:
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
            with patch.object(settings, "CHROMA_DB_DIRECTORY", tmp):
                store = VectorStoreManager.load(embedding_model=FakeEmbeddings())
                doc = Document(
                    page_content="Hello world",
                    metadata={
                        "document_name": "notes.txt",
                        "file_hash": "abc123",
                    },
                )
                VectorStoreManager.add_documents(store, [])
                self.assertFalse(VectorStoreManager.document_exists(store, "abc123"))

                VectorStoreManager.add_documents(store, [doc])
                self.assertTrue(VectorStoreManager.document_exists(store, "abc123"))

                VectorStoreManager.delete_by_document_name(store, "notes.txt")
                self.assertFalse(VectorStoreManager.document_exists(store, "abc123"))

    def test_retriever_passes_mmr_kwargs(self) -> None:
        mock_store = MagicMock()
        with (
            patch.object(VectorStoreManager, "load", return_value=mock_store),
            patch.object(settings, "RETRIEVER_SEARCH_TYPE", "mmr"),
            patch.object(settings, "RETRIEVER_K", 5),
            patch.object(settings, "RETRIEVER_FETCH_K", 15),
            patch.object(settings, "RETRIEVER_LAMBDA", 0.7),
        ):
            RetrieverManager.get_retriever(embedding_model=MagicMock())
            mock_store.as_retriever.assert_called_once_with(
                search_type="mmr",
                search_kwargs={"k": 5, "fetch_k": 15, "lambda_mult": 0.7},
            )

    def test_llm_raises_when_api_key_missing(self) -> None:
        with patch.object(settings, "GROQ_API_KEY", None):
            with self.assertRaises(ValueError):
                LLMManager.get_llm()

    def test_build_document_filter_variants(self) -> None:
        self.assertIsNone(RAGManager._build_document_filter(None))
        self.assertIsNone(RAGManager._build_document_filter([]))
        self.assertEqual(
            RAGManager._build_document_filter(["a.pdf"]),
            {"document_name": "a.pdf"},
        )
        self.assertEqual(
            RAGManager._build_document_filter(["a.pdf", "b.pdf"]),
            {"document_name": {"$in": ["a.pdf", "b.pdf"]}},
        )


if __name__ == "__main__":
    unittest.main()
