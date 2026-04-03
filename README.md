# AI Code Editor

A modern, web-based AI-powered code editor that allows users to write, execute, and interact with an AI assistant for code generation, explanation, and debugging.

## 🚀 Features
`
- **Integrated Monaco Editor** — The same high-performance editor that powers VS Code.
- **AI Chat Assistant** — Interactive panel for code generation, refactoring, explanations, and fixes.
- **Inline Code Analysis** — AI-powered suggestions and analysis directly in the editor.
- **Local Code Execution** — Run Python code from the editor with a built-in output panel.
- **Local AI Engine** — Powered by [Ollama](https://ollama.com/), keeping your code private and fast.
- **Modern UI** — Clean, responsive interface with syntax highlighting, markdown rendering, and smooth animations.

---

## 🏗️ Architecture

```text
┌─────────────────────────────────────────────────────┐
│                     Browser                         │
│  ┌───────────────┐  ┌────────────────────────────┐  │
│  │ Monaco Editor │  │  AI Chat / Analysis Panel  │  │
│  └───────┬───────┘  └─────────────┬──────────────┘  │
│          │         api.js         │                  │
│          └──────────┬─────────────┘                  │
└─────────────────────┼───────────────────────────────┘
                      │ HTTP (localhost:8000)
┌─────────────────────┼───────────────────────────────┐
│              FastAPI Backend                         │
│  ┌──────────────────┴──────────────────┐            │
│  │          Routes Layer               │            │
│  │  /ai/*  (chat, analyze, fix, etc.)  │            │
│  │  /run/* (execute Python code)       │            │
│  └──────────────────┬──────────────────┘            │
│  ┌──────────────────┴──────────────────┐            │
│  │         Services Layer              │            │
│  │  ai_service  ←→  Ollama (local)     │            │
│  │  execution_service (subprocess)     │            │
│  └─────────────────────────────────────┘            │
└─────────────────────────────────────────────────────┘
```

---

## 🛠️ Prerequisites

Make sure you have the following installed before running the project:

| Requirement       | Version   | Link                                         |
| ----------------- | --------- | -------------------------------------------- |
| **Python**        | 3.8+      | [python.org](https://www.python.org/)        |
| **Ollama**        | Latest    | [ollama.com/download](https://ollama.com/download) |
| **Web Browser**   | Any modern | Chrome, Firefox, Edge, etc.                  |

### Install Ollama Models

After installing Ollama, pull the required AI models:

```bash
ollama pull codellama
ollama pull llama3
```

> **Note:** `codellama` is used for code-specific tasks (generation, fixing). `llama3` is used for general chat and explanations. You can change these in `backend/routes/config/settings.py`.

---

## 🚦 Getting Started

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd "AI code editor"
```

### 2. Set Up the Backend

```bash
# Navigate to the backend directory
cd backend

# (Optional) Create and activate a virtual environment
python -m venv venv

# Windows
venv\Scripts\activate

# macOS / Linux
source venv/bin/activate

# Install dependencies
pip install -r Requirements.txt
```

### 3. Start Ollama

Make sure Ollama is running before starting the backend. Open a separate terminal:

```bash
ollama serve
```

> If Ollama is already running as a system service, you can skip this step.

### 4. Start the Backend Server

From inside the `backend/` directory:

```bash
cd backend
py -m uvicorn App:app --reload --port 8000
```

The API server will start at **http://localhost:8000**.

You can verify it's running by visiting: [http://localhost:8000/health](http://localhost:8000/health) — you should see `{"status": "ok"}`.

### 5. Start the Frontend

Open a **new terminal** at the project root and serve the frontend:

```bash
cd Frontend
py -m http.server 5500
```

Then open your browser and go to: **http://localhost:5500**

> **Tip:** You can also just open `Frontend/index.html` directly in your browser, but using a local server avoids potential CORS issues with ES modules.

---

## 📁 Project Structure

```text
AI code editor/
├── backend/
│   ├── App.py                        # FastAPI entry point & CORS config
│   ├── Requirements.txt              # Python dependencies
│   ├── routes/
│   │   ├── ai_routes.py              # AI endpoints (chat, analyze, fix, suggest)
│   │   ├── run_routes.py             # Code execution endpoint
│   │   └── config/
│   │       └── settings.py           # Model configuration (model names, etc.)
│   └── services/
│       ├── ai_service.py             # Ollama integration & prompt handling
│       └── execution_service.py      # Sandboxed Python code execution
│
├── Frontend/
│   ├── index.html                    # Main application shell
│   ├── main.js                       # JS entry point (module loader)
│   ├── style.css                     # Root stylesheet imports
│   ├── components/
│   │   ├── editor.js                 # Monaco Editor setup & configuration
│   │   ├── chat.js                   # AI chat panel logic
│   │   ├── analysis.js               # Code analysis panel logic
│   │   ├── suggestions.js            # AI suggestion handling
│   │   ├── toolbar.js                # Toolbar actions (run, clear, etc.)
│   │   └── services/
│   │       ├── api.js                # All backend API calls
│   │       ├── prompts.js            # AI prompt templates
│   │       └── state.js              # Application state management
│   └── css/
│       ├── variables.css             # Design system tokens (colors, fonts)
│       ├── layout.css                # Page layout rules
│       └── components/
│           ├── editor.css            # Editor panel styles
│           ├── chat.css              # Chat panel styles
│           ├── analysis.css          # Analysis panel styles
│           └── toolbar.css           # Toolbar styles
│
├── GEMINI.md                         # AI coding assistant project context
└── README.md                         # ← You are here
```

---

## 🔌 API Reference

All API endpoints are served from `http://localhost:8000`.

### AI Endpoints (`/ai`)

| Method | Endpoint         | Description                                    |
| ------ | ---------------- | ---------------------------------------------- |
| POST   | `/ai/chat`       | Send a message to the AI assistant              |
| POST   | `/ai/analyze`    | Analyze code for issues and improvements        |
| POST   | `/ai/fix`        | Get AI-generated fixes for code                 |
| POST   | `/ai/suggest`    | Get AI-powered code suggestions                 |

### Execution Endpoints (`/run`)

| Method | Endpoint     | Description                          |
| ------ | ------------ | ------------------------------------ |
| POST   | `/run/`      | Execute Python code and return output |

### Utility Endpoints

| Method | Endpoint     | Description               |
| ------ | ------------ | ------------------------- |
| GET    | `/health`    | Health check              |

---

## 🛠️ Technologies Used

| Category               | Technology                                                    |
| ---------------------- | ------------------------------------------------------------- |
| **AI Engine**          | [Ollama](https://ollama.com/) (`codellama`, `llama3`)         |
| **Backend Framework**  | [FastAPI](https://fastapi.tiangolo.com/) + Uvicorn            |
| **Code Editor**        | [Monaco Editor](https://microsoft.github.io/monaco-editor/)  |
| **Syntax Highlighting**| [Highlight.js](https://highlightjs.org/)                     |
| **Markdown Parsing**   | [Marked.js](https://marked.js.org/)                          |
| **Styling**            | Vanilla CSS with [Inter](https://fonts.google.com/specimen/Inter) & [Outfit](https://fonts.google.com/specimen/Outfit) typography |

---

## 🐛 Troubleshooting

### "Connection refused" or "Failed to fetch"
- Make sure the backend is running (`py -m uvicorn App:app --reload --port 8000` from `backend/`).
- Check that Ollama is running (`ollama serve`).
- Verify the frontend is using the correct API URL (`http://localhost:8000`).

### "Model not found" error
- Pull the required models: `ollama pull codellama` and `ollama pull llama3`.
- Check `backend/routes/config/settings.py` to see which models are configured.

### Monaco Editor not loading
- Serve the frontend via a local HTTP server instead of opening the file directly.
- Check your browser console for errors (usually CORS-related with `file://` protocol).

### Code execution not working
- Ensure Python is available in your system PATH.
- The execution service runs code as a subprocess — check the backend terminal for error logs.

---

## ⚠️ Security Notice

The code execution service (`execution_service.py`) runs **arbitrary Python code** on your local machine via subprocess. This is designed for **local development use only**.

**Do NOT expose the backend to the public internet.** The execution endpoint has no sandboxing beyond basic timeout controls.

---

## 📝 License

This project is open-source. Feel free to use and modify it for your own needs.
