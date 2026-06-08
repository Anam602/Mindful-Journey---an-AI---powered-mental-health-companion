"""Emotion / sentiment analysis on plain text.

Uses j-hartmann/emotion-english-distilroberta-base which classifies text into
7 emotions: anger, disgust, fear, joy, neutral, sadness, surprise. The model
is ~250 MB, runs on CPU, and is cached after first download.

For audio/video journal entries, we transcribe first and then run this same
model on the transcript — keeps the architecture simple and the hardware
footprint small.
"""
import logging
from typing import Optional, Dict

from transformers import pipeline

logger = logging.getLogger(__name__)

_pipe = None

MODEL_NAME = "j-hartmann/emotion-english-distilroberta-base"


def _get_pipeline():
    global _pipe
    if _pipe is None:
        logger.info(f"Loading sentiment model '{MODEL_NAME}' (first run downloads ~250 MB)...")
        _pipe = pipeline(
            "text-classification",
            model=MODEL_NAME,
            top_k=None,        # return scores for ALL labels, not just the top
            device=-1,         # CPU
        )
        logger.info("Sentiment model ready.")
    return _pipe


def analyse_text(text: str) -> Dict:
    """Return {label, score, scores: {label -> score}}.

    Empty/very-short text falls back to 'neutral' so the UI charts remain stable.
    """
    text = (text or "").strip()
    if len(text) < 3:
        return {
            "label": "neutral",
            "score": 1.0,
            "scores": {"neutral": 1.0},
        }

    pipe = _get_pipeline()
    # The pipeline returns [[{label, score}, ...]] when top_k=None
    results = pipe(text[:2000])[0]  # truncate very long entries to keep latency bounded

    scores: Dict[str, float] = {r["label"].lower(): float(r["score"]) for r in results}
    top = max(scores.items(), key=lambda kv: kv[1])

    return {
        "label": top[0],
        "score": top[1],
        "scores": scores,
    }
