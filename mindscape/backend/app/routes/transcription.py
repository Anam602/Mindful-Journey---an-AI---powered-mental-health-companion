"""POST /api/transcribe — accepts an audio/video file, returns the transcript."""
import logging
from fastapi import APIRouter, UploadFile, File, HTTPException

from app.services.transcription_service import transcribe_file

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/transcribe")
async def transcribe(file: UploadFile = File(...)):
    """Body: multipart/form-data with field 'file' (audio or video blob)."""
    if file.size and file.size > 50 * 1024 * 1024:  # 50 MB cap
        raise HTTPException(status_code=413, detail="File too large (>50 MB)")

    # Preserve extension hint so ffmpeg can demux correctly
    suffix = ".webm"
    if file.filename and "." in file.filename:
        suffix = "." + file.filename.rsplit(".", 1)[-1].lower()

    try:
        blob = await file.read()
        text = transcribe_file(blob, suffix=suffix)
        return {"transcript": text}
    except Exception as e:
        logger.exception("Transcription failed")
        raise HTTPException(status_code=500, detail=f"Transcription failed: {e}")
