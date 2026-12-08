# config/settings.py
from dotenv import load_dotenv
import os

load_dotenv()

MISTRAL_API_KEY = os.getenv("MISTRAL_API_KEY")
GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")
HF_TOKEN = os.getenv("HF_TOKEN") or os.getenv("HUGGINGFACEHUB_API_TOKEN")
GROQ_API_KEY = os.getenv("GROQ_API_KEY")

# Vector Database
CHROMA_DB_DIRECTORY = "data/chroma_db"

# Text Splitting
CHUNK_SIZE = 1000
CHUNK_OVERLAP = 200

# Embedding Model
EMBEDDING_MODEL = "BAAI/bge-large-en-v1.5"

# LLM
LLM_PROVIDER = "groq"
LLM_MODEL = "openai/gpt-oss-120b"
LLM_TEMPERATURE = 0.2

# Retriever
RETRIEVER_SEARCH_TYPE = "similarity"
RETRIEVER_K = 10
RETRIEVER_FETCH_K = 10
RETRIEVER_LAMBDA = 0.5