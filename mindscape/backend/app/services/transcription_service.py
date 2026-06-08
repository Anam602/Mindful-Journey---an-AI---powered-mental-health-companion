"""Speech-to-text using faster-whisper. CPU-friendly.

The model is downloaded once on first use (~75 MB for 'tiny') and cached in
~/.cache/huggingface. Subsequent runs reuse the cached weights.
"""
import logging
import tempfile
import os
from typing import Optional

from faster_whisper import WhisperModel

from app.config import WHISPER_MODEL

logger = logging.getLogger(__name__)

# Module-level cache so we don't reload the model on every request
_model: Optional[WhisperModel] = None


def _get_model() -> WhisperModel:
    """Lazily instantiate Whisper. compute_type='int8' keeps RAM low on CPU."""
    global _model
    if _model is None:
        logger.info(f"Loading Whisper model '{WHISPER_MODEL}' (first run downloads ~75-150 MB)...")
        _model = WhisperModel(WHISPER_MODEL, device="cpu", compute_type="int8")
        logger.info("Whisper model ready.")
    return _model


def transcribe_file(file_bytes: bytes, suffix: str = ".webm") -> str:
    """Write the uploaded blob to a temp file and run Whisper on it.

    faster-whisper handles both audio and video containers (it pulls audio
    via the bundled ffmpeg), so the same code path serves both /transcribe
    requests from the journal page (audio recordings and video recordings).
    """
    model = _get_model()

    # Whisper needs a real filesystem path, so dump the upload to a temp file
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
        tmp.write(file_bytes)
        tmp_path = tmp.name

    try:
        segments, info = model.transcribe(
            tmp_path,
            beam_size=1,             # greedy decoding -> fastest on CPU
            vad_filter=True,         # skip silence segments
            language=None,           # auto-detect
        )
        text = " ".join(seg.text.strip() for seg in segments).strip()
        logger.info(f"Transcribed: lang={info.language} chars={len(text)}")
        return text
    finally:
        try:
            os.remove(tmp_path)
        except OSError:
            pass
