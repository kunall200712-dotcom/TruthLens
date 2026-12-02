"""Train a lightweight TF-IDF + LogisticRegression fake-news classifier from CSV files."""
import argparse
import csv
import hashlib
import os
import sys
from datetime import datetime, timezone

import joblib
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

from pipeline.ml_classifier import MODEL_PATH, clean_text_for_ml

_TRAINING_DIR = os.path.join(os.path.dirname(__file__), "data", "training")

# Safely raise CSV field size limit for long news articles
_max_int = sys.maxsize
while True:
    try:
        csv.field_size_limit(_max_int)
        break
    except OverflowError:
        _max_int = int(_max_int / 10)


def _normalize_label(raw_label: str) -> int | None:
    if raw_label is None:
        return None
    val = str(raw_label).strip().lower()
    if val in {"0", "0.0", "fake", "false", "unreliable", "misinformation"}:
        return 0
    if val in {"1", "1.0", "real", "true", "reliable"}:
        return 1
    return None


def _extract_row_text(row: dict, text_col: str | None = None, title_col: str | None = None) -> str:
    lowered = {k.strip().lower(): v for k, v in row.items() if k is not None}

    if text_col and text_col.lower() in lowered:
        body = lowered.get(text_col.lower()) or ""
    else:
        body = (
            lowered.get("text")
            or lowered.get("content")
            or lowered.get("article")
            or lowered.get("statement")
            or lowered.get("claim")
            or ""
        )

    if title_col and title_col.lower() in lowered:
        title = lowered.get(title_col.lower()) or ""
    else:
        title = lowered.get("title") or lowered.get("headline") or ""

    combined = f"{title.strip()} {body.strip()}".strip() if title.strip() else body.strip()
    return combined


def _infer_label_from_filename(filename: str) -> int | None:
    lower = filename.lower()
    if "fake" in lower:
        return 0
    if "true" in lower or "real" in lower:
        return 1
    return None


def load_csv_records(
    csv_paths: list[str],
    text_col: str | None = None,
    label_col: str | None = None,
    title_col: str | None = None,
) -> tuple[list[str], list[int], dict]:
    texts: list[str] = []
    labels: list[int] = []
    seen_hashes: set[str] = set()
    per_file_stats: dict[str, int] = {}
    duplicates_skipped = 0

    for path in csv_paths:
        filename = os.path.basename(path)
        inferred_label = _infer_label_from_filename(filename)
        added_here = 0

        with open(path, "r", encoding="utf-8", errors="replace", newline="") as f:
            reader = csv.DictReader(f)
            if not reader.fieldnames:
                continue

            lower_fields = {name.strip().lower(): name for name in reader.fieldnames if name}
            resolved_label_col = (
                lower_fields.get(label_col.lower())
                if label_col
                else lower_fields.get("label")
                or lower_fields.get("target")
                or lower_fields.get("class")
            )

            for row in reader:
                if resolved_label_col:
                    y = _normalize_label(row.get(resolved_label_col))
                else:
                    y = inferred_label

                if y is None:
                    continue

                raw_text = _extract_row_text(row, text_col=text_col, title_col=title_col)
                cleaned = clean_text_for_ml(raw_text)
                if len(cleaned) < 20:
                    continue

                digest = hashlib.sha256(cleaned.lower().encode("utf-8")).hexdigest()
                if digest in seen_hashes:
                    duplicates_skipped += 1
                    continue

                seen_hashes.add(digest)
                texts.append(cleaned)
                labels.append(y)
                added_here += 1

        per_file_stats[filename] = added_here

    return texts, labels, {
        "per_file_unique_added": per_file_stats,
        "duplicates_skipped": duplicates_skipped,
    }


def train(csv_paths: list[str], output_path: str, text_col: str | None, label_col: str | None):
    print(f"Loading CSV datasets: {[os.path.basename(p) for p in csv_paths]}")
    texts, labels, load_stats = load_csv_records(
        csv_paths, text_col=text_col, label_col=label_col
    )

    if len(texts) < 50:
        raise RuntimeError(f"Not enough valid samples found ({len(texts)}).")

    y_arr = np.array(labels, dtype=np.int32)
    fake_count = int(np.sum(y_arr == 0))
    real_count = int(np.sum(y_arr == 1))
    print(
        f"Loaded {len(texts)} unique samples (Fake={fake_count}, Real={real_count}, "
        f"duplicates skipped={load_stats['duplicates_skipped']})"
    )
    print(f"Per-file unique rows contributed: {load_stats['per_file_unique_added']}")

    x_train, x_test, y_train, y_test = train_test_split(
        texts,
        y_arr,
        test_size=0.2,
        random_state=42,
        stratify=y_arr,
    )

    pipeline = Pipeline(
        [
            (
                "tfidf",
                TfidfVectorizer(
                    ngram_range=(1, 2),
                    max_features=40000,
                    min_df=3,
                    max_df=0.9,
                    sublinear_tf=True,
                    stop_words="english",
                    dtype=np.float32,
                ),
            ),
            (
                "clf",
                LogisticRegression(
                    max_iter=1000,
                    C=2.0,
                    class_weight="balanced",
                    solver="lbfgs",
                ),
            ),
        ]
    )

    print("Training TF-IDF + LogisticRegression classifier...")
    pipeline.fit(x_train, y_train)

    y_pred = pipeline.predict(x_test)
    y_prob = pipeline.predict_proba(x_test)[:, 1]

    acc = float(accuracy_score(y_test, y_pred))
    prec = float(precision_score(y_test, y_pred, zero_division=0))
    rec = float(recall_score(y_test, y_pred, zero_division=0))
    f1 = float(f1_score(y_test, y_pred, zero_division=0))
    auc = float(roc_auc_score(y_test, y_prob))
    cm = confusion_matrix(y_test, y_pred).tolist()

    print("\nHoldout Evaluation (20% stratified split):")
    print(f"  Accuracy : {acc:.4f}")
    print(f"  Precision: {prec:.4f}")
    print(f"  Recall   : {rec:.4f}")
    print(f"  F1 Score : {f1:.4f}")
    print(f"  ROC AUC  : {auc:.4f}")
    print(f"  Confusion Matrix [[TN, FP], [FN, TP]]: {cm}\n")
    print(classification_report(y_test, y_pred, target_names=["Fake (0)", "Real (1)"]))

    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    bundle = {
        "pipeline": pipeline,
        "metadata": {
            "model_type": "TfidfVectorizer(1,2) + LogisticRegression",
            "trained_at": datetime.now(timezone.utc).isoformat(),
            "total_unique_samples": len(texts),
            "train_samples": len(x_train),
            "test_samples": len(x_test),
            "fake_samples": fake_count,
            "real_samples": real_count,
            "accuracy": round(acc, 4),
            "precision": round(prec, 4),
            "recall": round(rec, 4),
            "f1": round(f1, 4),
            "roc_auc": round(auc, 4),
            "confusion_matrix": cm,
            "sources": [os.path.basename(p) for p in csv_paths],
        },
    }
    joblib.dump(bundle, output_path, compress=3)
    size_mb = os.path.getsize(output_path) / (1024 * 1024)
    print(f"Saved trained model to {output_path} ({size_mb:.2f} MB)")


def main():
    parser = argparse.ArgumentParser(description="Train TruthLens fake news classifier from CSVs")
    parser.add_argument("--data-dir", default=_TRAINING_DIR, help="Directory containing CSV files")
    parser.add_argument("--csv", nargs="+", help="Explicit CSV file path(s)")
    parser.add_argument("--text-col", default=None, help="Explicit text column name")
    parser.add_argument("--label-col", default=None, help="Explicit label column name")
    parser.add_argument("--out", default=MODEL_PATH, help="Output .joblib model path")
    args = parser.parse_args()

    if args.csv:
        csv_paths = [os.path.abspath(p) for p in args.csv]
    else:
        if not os.path.isdir(args.data_dir):
            raise FileNotFoundError(f"Training directory not found: {args.data_dir}")
        csv_paths = sorted(
            os.path.join(args.data_dir, f)
            for f in os.listdir(args.data_dir)
            if f.lower().endswith(".csv")
        )

    if not csv_paths:
        raise FileNotFoundError("No CSV files found to train on.")

    train(csv_paths, args.out, args.text_col, args.label_col)


if __name__ == "__main__":
    main()
