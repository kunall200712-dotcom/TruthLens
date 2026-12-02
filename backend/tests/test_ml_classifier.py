import unittest
from unittest.mock import AsyncMock, patch

from pipeline import ml_classifier, orchestrator


MOCK_ML_FAKE = {
    "label": "Likely Fake",
    "fake_probability": 0.92,
    "real_probability": 0.08,
    "confidence_score": 8,
    "model_accuracy": 0.96,
    "training_samples": 40000,
    "top_signals": [
        {"term": "shocking truth", "direction": "fake", "weight": 1.25},
    ],
}


class MlClassifierPipelineTests(unittest.IsolatedAsyncioTestCase):
    def test_clean_text_strips_reuters_dateline_prefix(self):
        cleaned = ml_classifier.clean_text_for_ml(
            "WASHINGTON (Reuters) - Lawmakers passed the budget bill on Tuesday."
        )
        self.assertFalse(cleaned.startswith("WASHINGTON"))
        self.assertNotIn("(Reuters)", cleaned)
        self.assertIn("Lawmakers passed the budget bill on Tuesday.", cleaned)

    async def test_orchestrator_uses_ml_fallback_when_llms_fail(self):
        llm_error_payload = {
            "verdict": "Unverifiable",
            "credibility_score": 0,
            "confidence": "Low",
            "summary": "Analysis could not be completed due to a service error.",
            "red_flags": [],
            "credible_signals": [],
            "manipulation_tactics": [],
            "key_claims": ["Claim could not be extracted from this content"],
            "reasoning": "Both AI analysis providers returned errors. This is a temporary service issue.",
            "advice": "Please try again in a few minutes.",
        }

        with patch.object(orchestrator, "classify_with_ml", return_value=MOCK_ML_FAKE.copy()):
            with patch.object(orchestrator, "analyze_content", return_value=llm_error_payload):
                with patch.object(
                    orchestrator,
                    "search_claims",
                    AsyncMock(return_value={"corroboration_results": []}),
                ):
                    with patch.object(
                        orchestrator,
                        "check_source_credibility",
                        return_value={"cited_sources": []},
                    ):
                        with patch.object(orchestrator.cache, "store"):
                            result = await orchestrator.run_pipeline(
                                "BREAKING SHOCKING TRUTH: Secret documents reveal giant conspiracy everywhere!"
                            )

        self.assertEqual(result["verdict"], "Likely Fake")
        self.assertEqual(result["credibility_score"], 8)
        self.assertEqual(result["ml_prediction"]["label"], "Likely Fake")
