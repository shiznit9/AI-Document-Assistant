import tempfile
import unittest
from pathlib import Path
from unittest.mock import MagicMock, patch

from langchain_core.documents import Document
from langchain_ollama import ChatOllama
from sqlalchemy import Column, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase

from config import settings
from document_processing.document_loader import DocumentLoader
from document_processing.document_manager import DocumentManager
from document_processing.document_metadata import DocumentMetadata
from llm.llm_manager import LLMManager
from rag.rag_manager import RAGManager
from retrieval.retriever_manager import RetrieverManager
from vector_store.vector_store_manager import VectorStoreManager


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
            with (
                patch.object(VectorStoreManager, "document_exists", return_value=False),
                patch.object(VectorStoreManager, "delete_by_document_name"),
            ):
                DocumentManager.ingest(p, vector_store=mock_store)
            mock_store.add_documents.assert_not_called()


class TestVectorStoreAndManagers(unittest.TestCase):
    def test_pgvector_load_and_add_documents(self) -> None:
        fake_emb = MagicMock()
        with (
            patch("vector_store.vector_store_manager.PGVector") as mock_pgvector_cls,
            patch.object(settings, "DATABASE_URL", "postgresql+psycopg://u:p@db:5432/docmind"),
            patch.object(settings, "PGVECTOR_COLLECTION_NAME", "docmind_test"),
        ):
            store = VectorStoreManager.load(embedding_model=fake_emb)
            mock_pgvector_cls.assert_called_once_with(
                embeddings=fake_emb,
                collection_name="docmind_test",
                connection="postgresql+psycopg://u:p@db:5432/docmind",
                use_jsonb=True,
            )

            VectorStoreManager.add_documents(store, [])
            store.add_documents.assert_not_called()

            doc = Document(
                page_content="Hello world",
                metadata={"document_name": "notes.txt", "file_hash": "abc123"},
            )
            VectorStoreManager.add_documents(store, [doc])
            store.add_documents.assert_called_once_with([doc])

    def test_pgvector_session_queries(self) -> None:
        class _Base(DeclarativeBase):
            pass

        class _FakeEmbeddingStore(_Base):
            __tablename__ = "langchain_pg_embedding"
            id = Column(String, primary_key=True)
            collection_id = Column(String)
            cmetadata = Column(JSONB)

        mock_store = MagicMock()
        mock_store.EmbeddingStore = _FakeEmbeddingStore
        mock_session = MagicMock()
        mock_collection = MagicMock(uuid="col-123")
        mock_store.get_collection.return_value = mock_collection
        mock_store._make_sync_session.return_value.__enter__.return_value = mock_session

        # list_documents aggregates metadatas
        mock_session.execute.return_value.scalars.return_value.all.return_value = [
            {"document_name": "a.pdf", "file_type": "pdf", "file_hash": "h1"},
            {"document_name": "a.pdf", "file_type": "pdf", "file_hash": "h1"},
            {"document_name": "b.txt", "file_type": "txt", "file_hash": "h2"},
        ]
        docs = VectorStoreManager.list_documents(mock_store)
        self.assertEqual(len(docs), 2)
        self.assertEqual(docs[0]["document_name"], "a.pdf")
        self.assertEqual(docs[0]["chunk_count"], 2)

        # count_chunks returns integer count
        mock_session.execute.return_value.scalar_one.return_value = 3
        self.assertEqual(VectorStoreManager.count_chunks(mock_store), 3)

        # document_exists returns True/False
        mock_session.execute.return_value.scalar_one_or_none.return_value = "row-1"
        self.assertTrue(VectorStoreManager.document_exists(mock_store, "h1"))
        mock_session.execute.return_value.scalar_one_or_none.return_value = None
        self.assertFalse(VectorStoreManager.document_exists(mock_store, "missing"))

        # delete_by_document_name executes delete and commits
        VectorStoreManager.delete_by_document_name(mock_store, "a.pdf")
        mock_session.commit.assert_called()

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

    def test_llm_ollama_default_and_groq_missing_key(self) -> None:
        with (
            patch.object(settings, "LLM_PROVIDER", "ollama"),
            patch.object(settings, "OLLAMA_MODEL", "qwen2.5:3b"),
            patch.object(settings, "OLLAMA_BASE_URL", "http://ollama:11434"),
        ):
            llm = LLMManager.get_llm()
            self.assertIsInstance(llm, ChatOllama)
            self.assertEqual(llm.model, "qwen2.5:3b")

        with (
            patch.object(settings, "LLM_PROVIDER", "groq"),
            patch.object(settings, "GROQ_API_KEY", None),
        ):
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
