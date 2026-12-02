# TruthLens

TruthLens is an AI-powered fake news and misinformation detection platform. It combines a FastAPI backend (with a trained TF-IDF + Logistic Regression classifier, Groq primary analysis, Cohere fallback, and Serper/DuckDuckGo web-search corroboration) and a React + Vite frontend.

## Project Structure

- **[backend/](backend)** — FastAPI API, analysis pipeline, trained ML classifier (`backend/models/trained/fake_news_model.joblib`), training script (`train_model.py`), and pytest test suite.
- **[frontend/](frontend)** — React 18 + Vite + Tailwind CSS single-page application.
- **[docs/](docs)** — Architecture, API contract, design blueprints, and project reports.
- **[.github/workflows/ci.yml](.github/workflows/ci.yml)** — GitHub Actions CI for backend tests and frontend build.
- **[render.yaml](render.yaml)** — Render deployment blueprint for the backend API.

## Getting Started

### Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create and activate a virtual environment, then install dependencies:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```
3. Copy `.env.example` to `.env` and configure `GROQ_API_KEY`, `COHERE_API_KEY`, `SERPER_API_KEY`, and `ALLOWED_ORIGINS`.
4. Run the server:
   ```bash
   uvicorn main:app --reload
   ```

### Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env.local` and point `VITE_API_URL` to your backend URL (default `http://localhost:8000`).
4. Run the development server:
   ```bash
   npm run dev
   ```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/analyze` | Submit text or URL to analyze with body `{"input": "..."}` |
| `GET`  | `/api/health` | Check API status and uptime |
| `GET`  | `/api/history` | Retrieve cached analyses |

## Deployment

- **Render (Backend)**: Use `backend` as the root directory, `pip install -r requirements.txt` as the build command, and `uvicorn main:app --host 0.0.0.0 --port $PORT` as the start command (health check path: `/api/health`). See [render.yaml](render.yaml).
- **Vercel / Netlify (Frontend)**: Configured via [frontend/vercel.json](frontend/vercel.json) and [frontend/public/_redirects](frontend/public/_redirects).

## Repository
- [kunall200712-dotcom/TruthLens](https://github.com/kunall200712-dotcom/TruthLens)
