"""MindScape backend — FastAPI app.

Run with:
    uvicorn app.main:app --reload --port 8000
"""
import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import ALLOWED_ORIGINS
from app.routes import transcription, sentiment, chatbot

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)

app = FastAPI(
    title="MindScape API",
    version="1.0.0",
    description="AI processing layer for MindScape: transcription, sentiment, chat.",
)

# CORS: let the React dev server (localhost:5173) talk to us
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {
        "service": "MindScape API",
        "status": "ok",
        "endpoints": ["/api/transcribe", "/api/sentiment", "/api/chat", "/health"],
    }


@app.get("/health")
def health():
    return {"status": "healthy"}


# Mount routers under /api
app.include_router(transcription.router, prefix="/api", tags=["transcription"])
app.include_router(sentiment.router, prefix="/api", tags=["sentiment"])
app.include_router(chatbot.router, prefix="/api", tags=["chatbot"])
