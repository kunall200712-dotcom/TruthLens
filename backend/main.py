import os
from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from routers.analyze import router as analyze_router
from pipeline.ml_classifier import load_ml_model
from utils.logger import logger

load_dotenv()

REQUIRED_API_KEYS = {
    "GROQ_API_KEY": "Groq/Llama AI (primary analysis)",
    "COHERE_API_KEY": "Cohere Command R AI (fallback analysis)",
    "SERPER_API_KEY": "Serper web search (corroboration)",
}


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("=" * 50)
    logger.info("TruthLens API starting up...")
    logger.info("=" * 50)

    all_keys_present = True
    for key, description in REQUIRED_API_KEYS.items():
        value = os.getenv(key)
        if value and len(value) > 5:
            logger.info(f"  [OK]      {key} - {description}")
        else:
            logger.warning(f"  [MISSING] {key} - {description}")
            all_keys_present = False

    if all_keys_present:
        logger.info("All API keys present. Full pipeline is active.")
    else:
        logger.warning("One or more API keys missing. Some features will be degraded.")

    logger.info("=" * 50)
    logger.info("API documentation available at: /docs")
    logger.info("=" * 50)

    load_ml_model()

    yield

    logger.info("TruthLens API shutting down.")


app = FastAPI(
    title="TruthLens API",
    description="AI-powered fake news and misinformation detection",
    version="1.0.0",
    lifespan=lifespan,
    telemetry={"tracing": False, "metrics": False, "logs": False},
)

allowed_origins_str = os.getenv("ALLOWED_ORIGINS", "")
if allowed_origins_str:
    allowed_origins = [origin.strip() for origin in allowed_origins_str.split(",")]
else:
    allowed_origins = ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analyze_router, prefix="/api")

FRONTEND_DIST_DIR = (Path(__file__).resolve().parent.parent / "frontend" / "dist").resolve()
FRONTEND_INDEX_FILE = FRONTEND_DIST_DIR / "index.html"
FRONTEND_ASSETS_DIR = FRONTEND_DIST_DIR / "assets"

if FRONTEND_ASSETS_DIR.is_dir():
    app.mount("/assets", StaticFiles(directory=str(FRONTEND_ASSETS_DIR)), name="frontend-assets")


@app.get("/")
def read_root(request: Request):
    accept = request.headers.get("accept", "").lower()
    if "text/html" in accept and FRONTEND_INDEX_FILE.is_file():
        return FileResponse(FRONTEND_INDEX_FILE)
    return {"message": "TruthLens API is running", "docs": "/docs"}


@app.get("/{full_path:path}", include_in_schema=False)
def serve_frontend(full_path: str):
    if full_path.startswith("api/") or full_path == "api":
        raise HTTPException(status_code=404, detail="Not Found")

    if FRONTEND_DIST_DIR.is_dir():
        candidate = (FRONTEND_DIST_DIR / full_path).resolve()
        try:
            candidate.relative_to(FRONTEND_DIST_DIR)
        except ValueError:
            raise HTTPException(status_code=404, detail="Not Found")

        if candidate.is_file():
            return FileResponse(candidate)

        if FRONTEND_INDEX_FILE.is_file():
            return FileResponse(FRONTEND_INDEX_FILE)

    raise HTTPException(status_code=404, detail="Not Found")
