import os
import re
from typing import Optional

from utils.logger import logger

MODEL_PATH = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "models", "trained", "fake_news_model.joblib")
)

_MODEL_BUNDLE = None
_MODEL_LOAD_ATTEMPTED = False

_DATELINE_RE = re.compile(
    r"^(?:[A-Z][A-Za-z.\s,/-]{0,40}\((?:Reuters|AP|AFP|UPI|Bloomberg|CNN)\)\s*[-–—:]\s*)",
    re.MULTILINE,
)
_AGENCY_TAG_RE = re.compile(r"\((?:Reuters|AP|AFP|UPI)\)\s*[-–—]?\s*", re.IGNORECASE)
_URL_RE = re.compile(r"https?://\S+")
_WHITESPACE_RE = re.compile(r"\s+")


def clean_text_for_ml(text: str) -> str:
    """Normalize article/claim text and strip wire-service dateline leakage."""
    if not text:
        return ""
    cleaned = _DATELINE_RE.sub("", text.strip())
    cleaned = _AGENCY_TAG_RE.sub("", cleaned)
    cleaned = _URL_RE.sub(" ", cleaned)
    cleaned = _WHITESPACE_RE.sub(" ", cleaned).strip()
    return cleaned


def load_ml_model(force_reload: bool = False) -> Optional[dict]:
    """Load the trained scikit-learn pipeline bundle from disk once."""
    global _MODEL_BUNDLE, _MODEL_LOAD_ATTEMPTED

    if _MODEL_LOAD_ATTEMPTED and not force_reload:
        return _MODEL_BUNDLE

    _MODEL_LOAD_ATTEMPTED = True
    if not os.path.exists(MODEL_PATH):
        logger.info(f"No trained ML model found at {MODEL_PATH}")
        _MODEL_BUNDLE = None
        return None

    try:
        import joblib

        bundle = joblib.load(MODEL_PATH)
        if isinstance(bundle, dict) and "pipeline" in bundle:
            _MODEL_BUNDLE = bundle
            meta = bundle.get("metadata", {})
            logger.info(
                f"Loaded trained ML classifier | accuracy={meta.get('accuracy', 'n/a')} | "
                f"samples={meta.get('total_unique_samples', 'n/a')}"
            )
        else:
            logger.warning("Trained ML model file has invalid structure; ignoring.")
            _MODEL_BUNDLE = None
    except Exception as exc:
        logger.warning(f"Failed to load trained ML model: {exc}")
        _MODEL_BUNDLE = None

    return _MODEL_BUNDLE


def is_ml_model_loaded() -> bool:
    return load_ml_model() is not None


def _extract_top_signals(pipeline, cleaned_text: str, limit: int = 6) -> list[dict]:
    """Identify the strongest weighted n-grams present in this input text."""
    try:
        vectorizer = pipeline.named_steps.get("tfidf")
        clf = pipeline.named_steps.get("clf")
        if vectorizer is None or clf is None or not hasattr(clf, "coef_"):
            return []

        vec = vectorizer.transform([cleaned_text])
        if vec.nnz == 0:
            return []

        feature_names = vectorizer.get_feature_names_out()
        coefs = clf.coef_[0]
        indices = vec.indices
        values = vec.data

        contributions = []
        for idx, tfidf_val in zip(indices, values):
            score = float(tfidf_val * coefs[idx])
            contributions.append((feature_names[idx], score))

        contributions.sort(key=lambda item: abs(item[1]), reverse=True)
        return [
            {
                "term": term,
                "direction": "real" if score > 0 else "fake",
                "weight": round(abs(score), 4),
            }
            for term, score in contributions[:limit]
        ]
    except Exception:
        return []


def classify_with_ml(text: str) -> Optional[dict]:
    """Run the locally trained fake-news classifier on input text."""
    bundle = load_ml_model()
    if bundle is None:
        return None

    cleaned = clean_text_for_ml(text)
    if len(cleaned) < 5:
        return None

    try:
        pipeline = bundle["pipeline"]
        metadata = bundle.get("metadata", {})
        probs = pipeline.predict_proba([cleaned])[0]
        classes = list(pipeline.classes_)
        fake_idx = classes.index(0) if 0 in classes else 0
        real_idx = classes.index(1) if 1 in classes else 1

        fake_prob = float(probs[fake_idx])
        real_prob = float(probs[real_idx])

        if real_prob >= 0.65:
            label = "Likely Real"
        elif real_prob <= 0.35:
            label = "Likely Fake"
        else:
            label = "Uncertain"

        return {
            "label": label,
            "fake_probability": round(fake_prob, 4),
            "real_probability": round(real_prob, 4),
            "confidence_score": int(round(real_prob * 100)),
            "model_accuracy": round(float(metadata.get("accuracy", 0.0)), 4),
            "training_samples": int(metadata.get("total_unique_samples", 0)),
            "top_signals": _extract_top_signals(pipeline, cleaned),
        }
    except Exception as exc:
        logger.warning(f"ML classification failed: {exc}")
        return None
