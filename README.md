# MetricMind

AI Business Analyst combining deterministic Pandas calculations on tabular data (CSV/Excel) with RAG-retrieved evidence from PDF business reports.

## Live Demo

- **Frontend URL:** `https://metricmind-seven.vercel.app/`
- **Backend API (Render):** `https://metricmind-2e04.onrender.com/`

---

## Overview

MetricMind enables business users to upload structured datasets (`.csv`, `.xlsx`) alongside unstructured business reports (`.pdf`) and ask questions in plain English. The backend routes numerical queries through Pandas and textual/strategic queries through a ChromaDB vector store, synthesizing both into a single cited response.

---

## Key Features

- **Hybrid Analysis Engine**: Combines exact Pandas computations with RAG-retrieved PDF evidence and source provenance.
- **Smart Multi-Tab Excel & Formula Support**: Automatically detects the cleanest tabular sheet in multi-tab `.xlsx` workbooks (or accepts an explicit `sheet_name`), evaluates uncached arithmetic cell-reference formulas in-memory, and enforces strict numeric column guards for aggregations.
- **Intent-Aware Grouping & Token Budgeting**: Routes queries to relevant breakdowns (`region`, `product`, `order_status`, `segment`/`channel`, `month`/`quarter`) and compacts LLM payloads to stay within Groq TPM limits.
- **Interactive Landing Page**: Dynamic preview showcasing live Pandas + RAG synthesis, with Sign In, Create Account, and Demo Workspace access.
- **JWT Authentication & Isolated Workspaces**: FastAPI + SQLite user management with PBKDF2-SHA256 password hashing, HS256 JWT tokens, and per-user file isolation (`data/user_<id>/`).
- **Light & Dark Theme**: Persistent theme toggle with custom CSS variables and clean Markdown rendering for tables, code blocks, and lists.
- **Drag-and-Drop Ingestion**: Multi-file upload for CSV, XLSX, and PDF files with automatic PDF vector indexing.

---

## Tech Stack

**Frontend**
- React 19 + Vite
- Tailwind CSS v4
- Axios (with Vite dev proxy and JWT request interceptor)
- React Dropzone, React Markdown, Lucide React

**Backend**
- FastAPI + Uvicorn
- Pandas (tabular data analysis)
- ChromaDB (vector store for PDF RAG)
- SQLite + PBKDF2-SHA256 + HS256 JWT (authentication)

---

## Project Structure

```text
metricmind/
├── backend/
│   ├── api/
│   │   ├── analysis.py      # Tabular analysis endpoints
│   │   ├── auth.py          # Register, login, and current-user endpoints
│   │   ├── chat.py          # Combined Pandas + RAG chat endpoint
│   │   ├── rag.py           # PDF indexing and retrieval endpoints
│   │   └── upload.py        # Per-user file upload and listing
│   ├── services/
│   │   ├── auth_service.py  # SQLite user store, password hashing, JWT helpers
│   │   ├── chat_service.py  # Intent detection, smart sheet analysis, RAG + LLM orchestration
│   │   ├── data_analysis.py # CSV/XLSX loading, sheet detection, formula hydration, Pandas metrics
│   │   ├── llm_service.py   # Groq client, prompt compaction, and token budgeting
│   │   ├── pdf_parser.py    # PDF text extraction and chunking
│   │   ├── storage.py       # Per-user file path resolution
│   │   └── vector_store.py  # ChromaDB indexing and similarity search
│   ├── config.py            # Environment configuration
│   └── main.py              # FastAPI app entry point
├── frontend/
│   ├── public/
│   │   └── square logo.png  # Brand logo & favicon
│   ├── src/
│   │   ├── components/      # LandingPage, AuthPage, Sidebar, ContextBar, ChatMessage, ChatInput, EmptyState
│   │   ├── context/         # AuthContext (JWT session management)
│   │   ├── api.js           # Axios client & API helpers
│   │   ├── App.jsx          # Main application shell
│   │   └── index.css        # Theme tokens & Markdown styles
│   └── vite.config.js       # Vite config with /api and /health proxy
├── requirements.txt
└── README.md
```

---

## Local Setup

### Prerequisites
- Python 3.10+
- Node.js 18+

### 1. Backend Setup

```powershell
# From the project root
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt

# Start the FastAPI server
cd backend
uvicorn main:app --reload --port 8000
```

The API will be available at `http://localhost:8000` (interactive docs at `http://localhost:8000/docs`).

### 2. Frontend Setup

```powershell
cd frontend
npm install
npm run dev
```

The frontend will be available at `http://localhost:5173`.

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Backend health check |
| `POST` | `/api/v1/auth/register` | Register a new user account |
| `POST` | `/api/v1/auth/login` | Authenticate and receive a JWT |
| `GET` | `/api/v1/auth/me` | Get current authenticated user |
| `POST` | `/api/v1/upload/` | Upload CSV, XLSX, or PDF (per-user) |
| `GET` | `/api/v1/upload/files` | List uploaded files for current user |
| `POST` | `/api/v1/rag/index` | Index a PDF into ChromaDB |
| `GET` | `/api/v1/rag/documents` | List indexed PDF documents |
| `GET` | `/api/v1/analysis/sheets/{filename}` | List available sheet names in a spreadsheet |
| `GET` | `/api/v1/analysis/summary/{filename}` | Get dataset summary (optional `sheet_name` query param) |
| `POST` | `/api/v1/analysis/revenue` | Compute revenue metrics (optional `sheet_name`) |
| `POST` | `/api/v1/analysis/anomalies` | Detect z-score anomalies in a numeric column (optional `sheet_name`) |
| `POST` | `/api/v1/analysis/trends` | Compute period-over-period growth trends (optional `sheet_name`) |
| `POST` | `/api/v1/chat/` | Ask a question combining Pandas + RAG (optional `sheet_name`) |
