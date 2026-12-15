import tempfile
import unittest
from pathlib import Path
from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient
from langchain_core.documents import Document

import api.server as api_server
from config import settings
from vector_store.vector_store_manager import VectorStoreManager


class InMemoryPGVectorStore:
    """In-memory stand-in for PGVector used by offline FastAPI endpoint tests."""

    def __init__(self) -> None:
        self.docs: list[Document] = []

    def add_documents(self, documents: list[Document]) -> None:
        self.docs.extend(documents)


class TestFastAPIServer(unittest.TestCase):
    def test_health_upload_list_ask_and_delete(self) -> None:
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as docs_dir:
            fake_emb = MagicMock()
            fake_store = InMemoryPGVectorStore()
            mock_rag = MagicMock()
            mock_rag.ask.return_value = {
                "answer": "Test grounded answer.",
                "sources": [
                    Document(
                        page_content="Test passage content.",
                        metadata={
                            "document_name": "sample.txt",
                            "file_type": "txt",
                            "page": 0,
                        },
                    )
                ],
            }

            def fake_list_docs(vector_store: InMemoryPGVectorStore) -> list[dict]:
                grouped: dict[str, dict] = {}
                for d in vector_store.docs:
                    name = d.metadata.get("document_name", "unknown")
                    if name not in grouped:
                        grouped[name] = {
                            "document_name": name,
                            "file_type": d.metadata.get("file_type", "doc"),
                            "file_hash": d.metadata.get("file_hash", ""),
                            "chunk_count": 0,
                        }
                    grouped[name]["chunk_count"] += 1
                return sorted(grouped.values(), key=lambda item: item["document_name"].lower())

            def fake_delete_doc(vector_store: InMemoryPGVectorStore, document_name: str) -> None:
                vector_store.docs = [
                    d for d in vector_store.docs if d.metadata.get("document_name") != document_name
                ]

            with (
                patch.object(settings, "LLM_PROVIDER", "ollama"),
                patch.object(settings, "LLM_MODEL", "qwen2.5:3b"),
                patch.object(api_server, "DOCUMENTS_DIRECTORY", Path(docs_dir)),
                patch.object(
                    api_server.EmbeddingManager,
                    "get_embedding_model",
                    return_value=fake_emb,
                ),
                patch.object(VectorStoreManager, "load", return_value=fake_store),
                patch.object(
                    VectorStoreManager,
                    "add_documents",
                    side_effect=lambda vector_store, documents: vector_store.add_documents(documents),
                ),
                patch.object(
                    VectorStoreManager,
                    "document_exists",
                    side_effect=lambda vector_store, file_hash: any(
                        d.metadata.get("file_hash") == file_hash for d in vector_store.docs
                    ),
                ),
                patch.object(
                    VectorStoreManager,
                    "list_documents",
                    side_effect=fake_list_docs,
                ),
                patch.object(
                    VectorStoreManager,
                    "count_chunks",
                    side_effect=lambda vector_store: len(vector_store.docs),
                ),
                patch.object(
                    VectorStoreManager,
                    "delete_by_document_name",
                    side_effect=fake_delete_doc,
                ),
                patch.object(api_server, "RAGManager", return_value=mock_rag),
            ):
                with TestClient(api_server.app) as client:
                    # 1. Health on empty DB
                    r_health = client.get("/api/health")
                    self.assertEqual(r_health.status_code, 200)
                    health = r_health.json()
                    self.assertEqual(health["status"], "ok")
                    self.assertEqual(health["vector_store"], "pgvector")
                    self.assertEqual(health["llm_provider"], "ollama")
                    self.assertEqual(health["document_count"], 0)

                    # 2. Ask on empty DB returns clean 400
                    r_empty_ask = client.post(
                        "/api/ask", json={"question": "Hello?"}
                    )
                    self.assertEqual(r_empty_ask.status_code, 400)

                    # 3. Upload a valid TXT file
                    r_up = client.post(
                        "/api/documents/upload",
                        files=[("files", ("sample.txt", b"Hello pgvector!", "text/plain"))],
                    )
                    self.assertEqual(r_up.status_code, 200)
                    self.assertEqual(r_up.json()["results"][0]["status"], "ingested")

                    # 4. Duplicate upload is skipped
                    r_dup = client.post(
                        "/api/documents/upload",
                        files=[("files", ("sample.txt", b"Hello pgvector!", "text/plain"))],
                    )
                    self.assertEqual(r_dup.status_code, 200)
                    self.assertEqual(
                        r_dup.json()["results"][0]["status"], "duplicate_skipped"
                    )

                    # 5. List documents
                    r_list = client.get("/api/documents")
                    self.assertEqual(r_list.status_code, 200)
                    docs = r_list.json()["documents"]
                    self.assertEqual(len(docs), 1)
                    self.assertEqual(docs[0]["document_name"], "sample.txt")

                    # 6. Ask returns serialized answer & sources and forwards document_names
                    r_ask = client.post(
                        "/api/ask",
                        json={
                            "question": "What is in sample?",
                            "document_names": ["sample.txt"],
                        },
                    )
                    self.assertEqual(r_ask.status_code, 200)
                    self.assertEqual(r_ask.json()["answer"], "Test grounded answer.")
                    self.assertEqual(
                        r_ask.json()["sources"][0]["document_name"], "sample.txt"
                    )
                    mock_rag.ask.assert_called_with(
                        "What is in sample?",
                        document_names=["sample.txt"],
                    )

                    # 7. Delete removes from pgvector and disk
                    r_del = client.delete("/api/documents/sample.txt")
                    self.assertEqual(r_del.status_code, 200)
                    self.assertEqual(len(fake_store.docs), 0)
                    self.assertFalse((Path(docs_dir) / "sample.txt").exists())


if __name__ == "__main__":
    unittest.main()
