# AI Code Editor - Project Context

## Project Overview
A web-based AI-powered code editor that allows users to write, run, and interact with an AI assistant for code generation, explanation, and fixing.

### Architecture
- **Backend**: Python (FastAPI) acting as a bridge to a local Ollama instance and providing a secure (local) environment for Python code execution.
- **Frontend**: A modern web interface built with vanilla JavaScript, HTML, and CSS, featuring the Monaco Editor and an interactive AI chat panel.

### Core Technologies
- **AI Engine**: [Ollama](https://ollama.com/) (defaults to `codellama` and `llama3`).
- **Backend Framework**: [FastAPI](https://fastapi.tiangolo.com/) with `uvicorn`.
- **Code Editor**: [Monaco Editor](https://microsoft.github.io/monaco-editor/) (via CDN).
- **Styling**: Vanilla CSS with modern typography (Inter, Outfit).
- **Utilities**: [Highlight.js](https://highlightjs.org/) (syntax highlighting), [Marked.js](https://marked.js.org/) (markdown parsing).

---

## Building and Running

### Prerequisites
1.  **Python 3.8+** installed.
2.  **Ollama** installed and running locally.
    - Pull required models: `ollama pull codellama` and `ollama pull llama3`.
3.  **Dependencies**: Install Python packages from `backend/Requirements.txt`.

### Running the Backend
Navigate to the `backend/` directory and run:
```bash
pip install -r Requirements.txt
uvicorn App:app --reload
```
The API will be available at `http://localhost:8000`.

### Running the Frontend
Open `Frontend/index.html` directly in a browser or serve it using a simple HTTP server:
```bash
# Using Python
python -m http.server 8080 --directory Frontend/
```

---

## Directory Structure
- `backend/`: FastAPI application.
    - `App.py`: Application entry point and CORS configuration.
    - `routes/`: API endpoint definitions (`ai_routes.py`, `run_routes.py`).
    - `services/`: Business logic for AI interaction (`ai_service.py`) and Python code execution (`execution_service.py`).
- `Frontend/`: Client-side code.
    - `index.html`: Main application shell.
    - `main.js`: Main entry point for JavaScript modules.
    - `components/`: Modularized UI logic for the editor and chat assistant.
    - `css/`: Organized stylesheets for layout, variables, and components.

---

## Development Conventions

### Backend
- **Type Hinting**: Use Python type hints for all function signatures and Pydantic models.
- **Service Pattern**: Keep logic out of routes and inside `services/`.
- **Error Handling**: Use `HTTPException` for API errors and return clear error messages.
- **Security**: Be aware that `execution_service.py` runs arbitrary code locally; do not expose this to the public internet.

### Frontend
- **Modular JS**: Use ES6 modules for component logic.
- **API Communication**: All backend calls should go through `Frontend/components/services/api.js`.
- **Styling**: Follow the design system defined in `Frontend/css/variables.css`.
- **Editor**: Monaco Editor is used for the main code area; configuration for it should reside in `Frontend/components/editor.js`.

---

## TODO / Future Improvements
- [ ] Add support for more programming languages in the execution service.
- [ ] Implement a persistent file system for saving/loading user projects.
- [ ] Add unit tests for the backend services.
- [ ] Implement a more robust terminal emulator for the frontend.
