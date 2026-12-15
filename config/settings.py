# config/settings.py
from dotenv import load_dotenv
import os

load_dotenv()

MISTRAL_API_KEY = os.getenv("MISTRAL_API_KEY")
GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")
HF_TOKEN = os.getenv("HF_TOKEN") or os.getenv("HUGGINGFACEHUB_API_TOKEN")
GROQ_API_KEY = os.getenv("GROQ_API_KEY")

# Vector Database (PostgreSQL + pgvector)
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+psycopg://postgres:postgres@localhost:5432/docmind",
)
PGVECTOR_COLLECTION_NAME = os.getenv(
    "PGVECTOR_COLLECTION_NAME",
    "docmind_documents",
)

# Text Splitting
CHUNK_SIZE = 1000
CHUNK_OVERLAP = 200

# Embedding Model
EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "BAAI/bge-large-en-v1.5")

# LLM (Local Ollama by default; set LLM_PROVIDER=groq to use Groq)
LLM_PROVIDER = os.getenv("LLM_PROVIDER", "ollama").lower()
OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "qwen2.5:3b")
LLM_MODEL = (
    OLLAMA_MODEL
    if LLM_PROVIDER == "ollama"
    else os.getenv("LLM_MODEL", "openai/gpt-oss-120b")
)
LLM_TEMPERATURE = float(os.getenv("LLM_TEMPERATURE", "0.2"))

# Retriever
RETRIEVER_SEARCH_TYPE = "similarity"
RETRIEVER_K = 10
RETRIEVER_FETCH_K = 10
RETRIEVER_LAMBDA = 0.5
