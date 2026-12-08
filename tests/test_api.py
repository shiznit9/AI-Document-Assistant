import tempfile
import unittest
from pathlib import Path
from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient
from langchain_core.documents import Document
from langchain_core.embeddings import Embeddings

import api.server as api_server
from config import settings
from vector_store.vector_store_manager import VectorStoreManager


class FakeEmbeddings(Embeddings):
    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        return [[float(len(t) % 10), 1.0, 0.5, 0.25] for t in texts]

    def embed_query(self, text: str) -> list[float]:
        return [float(len(text) % 10), 1.0, 0.5, 0.25]


class TestFastAPIServer(unittest.TestCase):
    def test_health_upload_list_ask_and_delete(self) -> None:
        with (
            tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as db_dir,
            tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as docs_dir,
        ):
            fake_emb = FakeEmbeddings()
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

            with (
                patch.object(settings, "CHROMA_DB_DIRECTORY", db_dir),
                patch.object(api_server, "DOCUMENTS_DIRECTORY", Path(docs_dir)),
                patch.object(
                    api_server.EmbeddingManager,
                    "get_embedding_model",
                    return_value=fake_emb,
                ),
                patch.object(api_server, "RAGManager", return_value=mock_rag),
            ):
                with TestClient(api_server.app) as client:
                    # 1. Health on empty DB
                    r_health = client.get("/api/health")
                    self.assertEqual(r_health.status_code, 200)
                    self.assertEqual(r_health.json()["status"], "ok")
                    self.assertEqual(r_health.json()["document_count"], 0)

                    # 2. Ask on empty DB returns clean 400
                    r_empty_ask = client.post(
                        "/api/ask", json={"question": "Hello?"}
                    )
                    self.assertEqual(r_empty_ask.status_code, 400)

                    # 3. Upload a valid TXT file
                    r_up = client.post(
                        "/api/documents/upload",
                        files=[("files", ("sample.txt", b"Hello vector store!", "text/plain"))],
                    )
                    self.assertEqual(r_up.status_code, 200)
                    self.assertEqual(r_up.json()["results"][0]["status"], "ingested")

                    # 4. Duplicate upload is skipped
                    r_dup = client.post(
                        "/api/documents/upload",
                        files=[("files", ("sample.txt", b"Hello vector store!", "text/plain"))],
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

                    # 7. Delete removes from ChromaDB and disk
                    r_del = client.delete("/api/documents/sample.txt")
                    self.assertEqual(r_del.status_code, 200)
                    self.assertEqual(
                        VectorStoreManager.count_chunks(api_server.app.state.vector_store),
                        0,
                    )
                    self.assertFalse((Path(docs_dir) / "sample.txt").exists())


if __name__ == "__main__":
    unittest.main()
