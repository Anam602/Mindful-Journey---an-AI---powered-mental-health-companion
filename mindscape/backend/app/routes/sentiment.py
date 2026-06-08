"""POST /api/sentiment — accepts {text}, returns emotion classification."""
import logging
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.services.sentiment_service import analyse_text

logger = logging.getLogger(__name__)
router = APIRouter()


class SentimentRequest(BaseModel):
    text: str


@router.post("/sentiment")
async def sentiment(body: SentimentRequest):
    try:
        return analyse_text(body.text)
    except Exception as e:
        logger.exception("Sentiment analysis failed")
        raise HTTPException(status_code=500, detail=f"Sentiment failed: {e}")
