import os
import time
from fastapi import APIRouter, HTTPException, status
from fastapi.responses import JSONResponse

from models.request_models import AnalyzeRequest
from models.response_models import AnalysisResult, ErrorResponse
from pipeline.ml_classifier import is_ml_model_loaded
from pipeline.orchestrator import run_pipeline
from utils.logger import logger
from utils.cache import cache

router = APIRouter()
app_start_time = time.time()


@router.post("/analyze", response_model=AnalysisResult, responses={400: {"model": ErrorResponse}, 503: {"model": ErrorResponse}})
async def analyze_endpoint(request: AnalyzeRequest):
    try:
        result = await run_pipeline(request.input)
        logger.info(
            f"Analysis complete | verdict={result.get('verdict')} | "
            f"score={result.get('credibility_score')} | "
            f"type={result.get('input_type')} | "
            f"time={result.get('processing_time_ms')}ms"
        )
        return result
    except ValueError as ve:
        err = ErrorResponse(error="Invalid Input", detail=str(ve), analysis_id="")
        return JSONResponse(status_code=400, content=err.model_dump())
    except Exception as e:
        logger.error(f"Analysis failed: {str(e)}")
        err = ErrorResponse(error="Service Unavailable", detail=str(e), analysis_id="")
        return JSONResponse(status_code=503, content=err.model_dump())


def _is_key_configured(env_name: str) -> bool:
    val = os.getenv(env_name, "").strip()
    return len(val) > 5 and not val.startswith("your_")


@router.get("/health")
def health_endpoint():
    uptime = int(time.time() - app_start_time)
    groq_ok = _is_key_configured("GROQ_API_KEY")
    cohere_ok = _is_key_configured("COHERE_API_KEY")
    serper_ok = _is_key_configured("SERPER_API_KEY")
    return {
        "status": "ok",
        "version": "1.0.0",
        "uptime_seconds": uptime,
        "history_count": len(cache.get_all()),
        "providers": {
            "groq": groq_ok,
            "cohere": cohere_ok,
            "serper": serper_ok,
            "duckduckgo_fallback": True,
            "image_analysis": groq_ok,
            "ml_model": is_ml_model_loaded(),
        },
    }


@router.get("/history")
def history_endpoint():
    return {"analyses": cache.get_all()}


@router.get("/history/{analysis_id}", response_model=AnalysisResult)
def history_item_endpoint(analysis_id: str):
    item = cache.get_by_id(analysis_id)
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis not found in session history.",
        )
    return item


@router.delete("/history/{analysis_id}")
def delete_history_item_endpoint(analysis_id: str):
    deleted = cache.delete_by_id(analysis_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis not found in session history.",
        )
    logger.info(f"Deleted history item: {analysis_id}")
    return {"status": "ok", "deleted_id": analysis_id}


@router.delete("/history")
def clear_history_endpoint():
    cache.clear()
    logger.info("History cache cleared.")
    return {"status": "ok"}
