---
title: AI Document Assistant
emoji: 📄
colorFrom: gray
colorTo: blue
sdk: gradio
app_file: app.py
pinned: false
license: mit
---

# 📄 AI Document Assistant (`docmind`)

A full-stack Retrieval-Augmented Generation (RAG) application built with **LangChain**, **ChromaDB**, **Hugging Face Embeddings**, **Groq**, **FastAPI**, and **React**. The assistant ingests documents across 12 formats, creates semantic embeddings locally, stores them in a persistent vector database, and answers questions using only the information in your uploaded documents—with single- and multi-document scoping and verified page-level citations.

---

## ✨ Features

- 📄 **12 Supported Document Formats:** PDF, DOCX, TXT, Markdown, HTML, CSV, XLSX, XLS, PPTX, JSON, XML, EML
- 🧩 **Modular Backend Architecture:** Dedicated managers for document loading/splitting/metadata, embeddings, Chroma vector store, retrieval, prompts, LLM (`ChatGroq`), and the RAG pipeline
- 🌐 **Full-Stack Web App (FastAPI + React):**
  - **Studio 3D Hero:** Interactive WebGL Möbius centerpiece with cursor parallax
  - **Open Book Q&A Workspace:** Two-page spread with Markdown/KaTeX math rendering, 3D page turns, clickable source citations, and a compact Möbius retrieval loader
  - **Knowledge Vault (`Documents`):** Drag-and-drop multi-file upload, SHA-256 duplicate skipping, single/multi-document scoping, and safe delete confirmation
  - **Pipeline Telemetry (`Status`):** Live model, chunk, and ChromaDB health readout
- 🔐 **SHA-256 Deduplication & Update Cleanup:** Skips unchanged files and replaces stale chunks when an existing file is modified
- 💬 **CLI Support:** Also includes `ingest.py` and `run.py` for terminal workflows

---

## 📂 Project Structure

```text
AI-Document-Assistant
│
├── api/
│   └── server.py                  # FastAPI REST endpoints (/api/health, /api/documents, /api/ask)
├── config/
│   └── settings.py                # Centralized model, chunking, and retriever config
├── data/
│   ├── documents/                 # Uploaded source files
│   └── chroma_db/                 # Persistent ChromaDB vector store
├── document_processing/
│   ├── document_loader.py
│   ├── document_manager.py
│   ├── document_metadata.py
│   └── document_splitter.py
├── embeddings/
│   └── embedding_manager.py
├── llm/
│   └── llm_manager.py
├── prompts/
│   └── prompt_manager.py
├── rag/
│   └── rag_manager.py
├── retrieval/
│   └── retriever_manager.py
├── vector_store/
│   └── vector_store_manager.py
├── frontend/                      # React + Vite + Tailwind web interface
├── tests/                         # Unit & FastAPI endpoint tests
├── requirements/
│   ├── base.txt
│   └── loaders.txt
├── .env.example
├── ingest.py
└── run.py
```

---

## 🚀 Setup & Installation

### 1. Clone & Create Python Virtual Environment

```bash
git clone https://github.com/shiznit9/AI-Document-Assistant.git
cd AI-Document-Assistant
python -m venv .venv
```

Activate the environment:
- **Windows:** `.venv\Scripts\activate`
- **Linux / macOS:** `source .venv/bin/activate`

Install Python dependencies:

```bash
pip install -r requirements/base.txt -r requirements/loaders.txt
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and add your [Groq API key](https://console.groq.com/keys):

```env
GROQ_API_KEY=your_groq_api_key_here
```

Modify embedding model, LLM model, chunk size, or retriever parameters in [config/settings.py](config/settings.py).

### 3. Install Frontend Dependencies

```bash
cd frontend
npm install
cd ..
```

---

## ▶️ Running the Application

### Web App (FastAPI + React)

Start the FastAPI backend:

```bash
uvicorn api.server:app --host 127.0.0.1 --port 8000
```

In a second terminal, start the React frontend:

```bash
cd frontend
npm run dev
```

Open `http://127.0.0.1:5173/` in your browser.

### CLI Mode (Optional)

Place documents in `data/documents/` and run:

```bash
python ingest.py
python run.py
```

---

## 🧪 Running Tests

```bash
python -m unittest discover -s tests -v
```

Frontend lint & build check:

```bash
cd frontend
npm run lint
npm run build
```

---

## 🛠️ Tech Stack

- **Backend:** Python, FastAPI, Uvicorn, LangChain, ChromaDB, Hugging Face Embeddings (`BAAI/bge-large-en-v1.5`), Groq (`ChatGroq`)
- **Frontend:** React, Vite, Tailwind CSS, WebGL, React Markdown + KaTeX

---

## 📜 License

This project is licensed under the MIT License.
