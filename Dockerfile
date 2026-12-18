# Stage 1: Build React + WebGL frontend
FROM node:22-alpine AS frontend-builder
WORKDIR /frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: FastAPI + Local Embeddings (BAAI/bge-large-en-v1.5)
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    HF_HOME=/root/.cache/huggingface

WORKDIR /app

# System libraries needed for psycopg, lxml/pdf parsing, and torch CPU
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install CPU-only PyTorch first to avoid ~2.5 GB of unused CUDA packages
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu

COPY requirements/ ./requirements/
RUN pip install --no-cache-dir -r requirements/base.txt && \
    pip install --no-cache-dir -r requirements/loaders.txt && \
    rm -rf /tmp/pip-* /root/.cache/pip

COPY api/ ./api/
COPY config/ ./config/
COPY document_processing/ ./document_processing/
COPY embeddings/ ./embeddings/
COPY llm/ ./llm/
COPY prompts/ ./prompts/
COPY rag/ ./rag/
COPY retrieval/ ./retrieval/
COPY vector_store/ ./vector_store/
COPY ingest.py run.py ./
COPY --from=frontend-builder /frontend/dist ./frontend/dist

RUN mkdir -p data/documents

EXPOSE 8000

CMD ["uvicorn", "api.server:app", "--host", "0.0.0.0", "--port", "8000"]
