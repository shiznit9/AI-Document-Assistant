from contextlib import asynccontextmanager
from pathlib import Path
import threading

import httpx
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from config import settings
from document_processing.document_loader import DocumentLoader
from document_processing.document_manager import DocumentManager
from embeddings.embedding_manager import EmbeddingManager
from rag.rag_manager import RAGManager
from vector_store.vector_store_manager import VectorStoreManager

DOCUMENTS_DIRECTORY = Path("data/documents")
FRONTEND_DIST_DIR = Path("frontend/dist")


class AskRequest(BaseModel):
    question: str
    document_names: list[str] | None = None


_init_lock = threading.Lock()


def _init_pipeline(target_app: FastAPI) -> None:
    """Initialize embeddings, vector store, and RAG manager thread-safely."""
    with _init_lock:
        if getattr(target_app.state, "vector_store", None) is not None:
            return

        DOCUMENTS_DIRECTORY.mkdir(parents=True, exist_ok=True)
        embedding_model = EmbeddingManager.get_embedding_model()
        vector_store = VectorStoreManager.load(embedding_model=embedding_model)

        target_app.state.embedding_model = embedding_model
        target_app.state.vector_store = vector_store
        target_app.state.rag_error = None

        try:
            target_app.state.rag_manager = RAGManager(embedding_model=embedding_model)
        except Exception as exc:
            target_app.state.rag_manager = None
            target_app.state.rag_error = str(exc)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Start pipeline warmup in background so port 7860 binds immediately."""
    DOCUMENTS_DIRECTORY.mkdir(parents=True, exist_ok=True)
    app.state.embedding_model = None
    app.state.vector_store = None
    app.state.rag_manager = None
    app.state.rag_error = None

    threading.Thread(target=_init_pipeline, args=(app,), daemon=True).start()
    yield


app = FastAPI(
    title="AI Document Assistant API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5173",
        "http://localhost:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _get_vector_store():
    store = getattr(app.state, "vector_store", None)
    if store is None:
        _init_pipeline(app)
        store = getattr(app.state, "vector_store", None)
    if store is None:
        raise HTTPException(status_code=503, detail="Vector store is not initialized.")
    return store


@app.get("/api/health")
def get_health() -> dict:
    """Returns backend health, model configuration, and ChromaDB counts."""
    store = getattr(app.state, "vector_store", None)
    if store is None:
        return {
            "status": "ok",
            "initializing": True,
            "embedding_model": settings.EMBEDDING_MODEL,
            "llm_provider": "groq",
            "llm_model": settings.LLM_MODEL,
            "llm_temperature": settings.LLM_TEMPERATURE,
            "api_key_set": bool(settings.GROQ_API_KEY),
            "groq_api_key_set": bool(settings.GROQ_API_KEY),
            "chunk_size": settings.CHUNK_SIZE,
            "chunk_overlap": settings.CHUNK_OVERLAP,
            "retriever_k": settings.RETRIEVER_K,
            "retriever_search_type": settings.RETRIEVER_SEARCH_TYPE,
            "chroma_directory": settings.CHROMA_DB_DIRECTORY,
            "document_count": 0,
            "chunk_count": 0,
        }

    docs = VectorStoreManager.list_documents(store)
    total_chunks = sum(d["chunk_count"] for d in docs)

    return {
        "status": "ok",
        "initializing": False,
        "embedding_model": settings.EMBEDDING_MODEL,
        "llm_provider": "groq",
        "llm_model": settings.LLM_MODEL,
        "llm_temperature": settings.LLM_TEMPERATURE,
        "api_key_set": bool(settings.GROQ_API_KEY),
        "groq_api_key_set": bool(settings.GROQ_API_KEY),
        "chunk_size": settings.CHUNK_SIZE,
        "chunk_overlap": settings.CHUNK_OVERLAP,
        "retriever_k": settings.RETRIEVER_K,
        "retriever_search_type": settings.RETRIEVER_SEARCH_TYPE,
        "chroma_directory": settings.CHROMA_DB_DIRECTORY,
        "document_count": len(docs),
        "chunk_count": total_chunks,
    }


@app.get("/api/documents")
def list_documents() -> dict:
    """Lists all ingested documents currently stored in ChromaDB."""
    store = _get_vector_store()
    return {"documents": VectorStoreManager.list_documents(store)}


@app.post("/api/documents/upload")
async def upload_documents(files: list[UploadFile] = File(...)) -> dict:
    """Saves uploaded files to data/documents and ingests them into ChromaDB."""
    store = _get_vector_store()
    DOCUMENTS_DIRECTORY.mkdir(parents=True, exist_ok=True)
    results = []

    for upload in files:
        safe_name = Path(upload.filename or "").name
        if not safe_name:
            results.append({
                "document_name": "unknown",
                "status": "error",
                "message": "Invalid or empty filename.",
            })
            continue

        dest_path = DOCUMENTS_DIRECTORY / safe_name
        if not DocumentLoader.is_supported(dest_path):
            results.append({
                "document_name": safe_name,
                "status": "unsupported",
                "message": f"Unsupported file format '{dest_path.suffix}'.",
            })
            continue

        content = await upload.read()
        dest_path.write_bytes(content)

        try:
            status = DocumentManager.ingest(dest_path, vector_store=store)
            msg_map = {
                "ingested": f"Indexed '{safe_name}' into ChromaDB.",
                "duplicate_skipped": f"Skipped '{safe_name}': matching SHA-256 hash already exists in vault.",
                "empty_skipped": f"Skipped '{safe_name}': no extractable text found.",
            }
            results.append({
                "document_name": safe_name,
                "status": status,
                "message": msg_map.get(status, f"Processed '{safe_name}'."),
            })
        except Exception as exc:
            results.append({
                "document_name": safe_name,
                "status": "error",
                "message": str(exc),
            })

    return {"results": results}


@app.delete("/api/documents/{document_name}")
def delete_document(document_name: str) -> dict:
    """Deletes a document's chunks from ChromaDB and removes the file from disk."""
    store = _get_vector_store()
    safe_name = Path(document_name).name
    if not safe_name:
        raise HTTPException(status_code=400, detail="Invalid document name.")

    VectorStoreManager.delete_by_document_name(store, safe_name)

    file_path = DOCUMENTS_DIRECTORY / safe_name
    if file_path.exists() and file_path.is_file():
        file_path.unlink()

    return {"status": "deleted", "document_name": safe_name}


@app.post("/api/ask")
def ask_question(payload: AskRequest) -> dict:
    """Answers a question using the RAG pipeline and returns serialized sources."""
    question = payload.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Question must not be empty.")

    store = _get_vector_store()
    if VectorStoreManager.count_chunks(store) == 0:
        raise HTTPException(
            status_code=400,
            detail="Your knowledge vault is empty. Upload at least one document first.",
        )

    rag_manager = getattr(app.state, "rag_manager", None)
    if rag_manager is None:
        rag_error = getattr(app.state, "rag_error", None) or "RAGManager failed to initialize."
        raise HTTPException(status_code=500, detail=rag_error)

    try:
        response = rag_manager.ask(
            question,
            document_names=payload.document_names,
        )
    except httpx.HTTPStatusError as exc:
        status_code = exc.response.status_code if exc.response is not None else 500
        # Avoid 502/504 so Vite proxy doesn't confuse LLM API errors with backend-offline
        mapped_status = 402 if status_code == 402 else 400
        raise HTTPException(
            status_code=mapped_status,
            detail=f"LLM provider error ({status_code}): {exc.response.text if exc.response is not None else exc}",
        ) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    sources = [
        {
            "document_name": doc.metadata.get("document_name", "unknown"),
            "file_type": doc.metadata.get("file_type", "doc"),
            "page": doc.metadata.get("page"),
            "content": doc.page_content,
        }
        for doc in response.get("sources", [])
    ]

    return {
        "answer": response.get("answer", ""),
        "sources": sources,
    }


def mount_frontend_static(target_app: FastAPI) -> None:
    """Mount built React SPA assets and catch-all route after all API/sub-apps."""
    if getattr(target_app.state, "frontend_mounted", False):
        return
    if FRONTEND_DIST_DIR.is_dir():
        assets_dir = FRONTEND_DIST_DIR / "assets"
        if assets_dir.is_dir():
            target_app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

        @target_app.get("/{full_path:path}")
        def serve_frontend(full_path: str):
            """Serve built React SPA files in production while keeping /api/* priority."""
            candidate = (FRONTEND_DIST_DIR / full_path).resolve()
            dist_root = FRONTEND_DIST_DIR.resolve()
            if full_path and candidate.is_file() and dist_root in candidate.parents:
                return FileResponse(candidate)
            return FileResponse(dist_root / "index.html")

        target_app.state.frontend_mounted = True
