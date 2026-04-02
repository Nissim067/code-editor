# AI Code Editor

A modern, web-based AI-powered code editor that allows users to write, execute, and interact with an AI assistant for code generation, explanation, and debugging.

## 🚀 Features

- **Integrated Monaco Editor**: A high-performance code editor (the same one that powers VS Code).
- **AI Chat Assistant**: Interactive panel for code generation, refactoring, and explanations.
- **Local Code Execution**: Run Python code directly from the editor in a secure local environment.
- **Local AI Engine**: Leverages Ollama for privacy and speed, running models like `codellama` and `llama3` locally.
- **Modern UI**: Clean, responsive interface with syntax highlighting and markdown support.

## 🏗️ Architecture

- **Frontend**: Built with vanilla JavaScript (ES6 modules), HTML, and CSS.
- **Backend**: FastAPI (Python) serving as a bridge to Ollama and providing code execution services.
- **AI Engine**: [Ollama](https://ollama.com/) running locally.

## 🛠️ Prerequisites

Before you begin, ensure you have the following installed:

1.  **Python 3.8+**
2.  **Ollama**
    - [Download and install Ollama](https://ollama.com/download)
    - Pull the required models:
      ```bash
      ollama pull codellama
      ollama pull llama3
      ```

## 🚦 Getting Started

### 1. Backend Setup

Navigate to the `backend/` directory and install the dependencies:

```bash
cd backend
pip install -r Requirements.txt
```

Start the FastAPI server:

```bash
uvicorn App:app --reload
```

The API will be available at `http://localhost:8000`.

### 2. Frontend Setup

You can open `Frontend/index.html` directly in your browser, or serve it using a simple HTTP server:

```bash
# Using Python to serve the frontend
python -m http.server 8080 --directory Frontend/
```

Access the editor at `http://localhost:8080`.

## 📁 Project Structure

```text
├── backend/
│   ├── App.py                # FastAPI entry point
│   ├── routes/               # API endpoints (AI & Execution)
│   └── services/             # Business logic (Ollama integration, Python execution)
└── Frontend/
    ├── index.html            # Main application shell
    ├── main.js               # JS entry point
    ├── components/           # UI components (Editor, Chat)
    └── css/                  # Modular stylesheets
```

## 🛠️ Technologies Used

- **AI Engine**: Ollama (`codellama`, `llama3`)
- **Backend Framework**: FastAPI, Uvicorn
- **Code Editor**: Monaco Editor
- **Syntax Highlighting**: Highlight.js
- **Markdown Parsing**: Marked.js
- **Styling**: Vanilla CSS (Inter & Outfit typography)

## 📝 License

This project is open-source. Feel free to use and modify it for your own needs.
