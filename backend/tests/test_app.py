"""Exercise the same application import and lifespan used by Render."""
from fastapi.testclient import TestClient

from main import app
from utils.cache import cache


def test_application_starts_and_exposes_health():
    with TestClient(app) as client:
        response = client.get("/api/health")
        assert response.status_code == 200
        payload = response.json()
        assert payload["status"] == "ok"
        assert "providers" in payload
        assert client.get("/").json()["message"] == "TruthLens API is running"


def test_history_item_lookup_and_deletion():
    cache.clear()
    sample = {
        "analysis_id": "test-history-id-1",
        "timestamp": "2026-12-02T10:00:00+00:00",
        "input_type": "HEADLINE",
        "source_url": None,
        "processing_time_ms": 120,
        "verdict": "Likely Real",
        "credibility_score": 85,
        "confidence": "High",
        "summary": "Test summary.",
        "red_flags": [],
        "credible_signals": ["Test signal"],
        "manipulation_tactics": [],
        "key_claims": ["Test claim"],
        "reasoning": "Test reasoning.",
        "advice": "Test advice.",
        "domain_info": None,
        "cited_sources": [],
        "corroboration_results": [],
        "article_metadata": None,
        "image_analysis": [],
    }
    cache.store(sample)

    with TestClient(app) as client:
        res_get = client.get("/api/history/test-history-id-1")
        assert res_get.status_code == 200
        assert res_get.json()["analysis_id"] == "test-history-id-1"

        res_del = client.delete("/api/history/test-history-id-1")
        assert res_del.status_code == 200
        assert client.get("/api/history/test-history-id-1").status_code == 404

    cache.clear()
