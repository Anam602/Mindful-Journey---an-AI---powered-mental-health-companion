"""POST /api/chat — accepts {messages: [{role, content}, ...]} and returns the assistant reply."""
import logging
from typing import List, Literal
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.services.chatbot_service import chat_completion

logger = logging.getLogger(__name__)
router = APIRouter()


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    messages: List[ChatMessage] = Field(..., min_length=1, max_length=40)


@router.post("/chat")
async def chat(body: ChatRequest):
    try:
        reply = chat_completion([m.model_dump() for m in body.messages])
        return {"reply": reply}
    except Exception as e:
        logger.exception("Chat failed")
        raise HTTPException(status_code=500, detail=str(e))
