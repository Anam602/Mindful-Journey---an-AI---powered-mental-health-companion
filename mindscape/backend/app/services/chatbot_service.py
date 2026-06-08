"""CBT-informed chatbot powered by Groq's free Llama 3.3 API.

Design principles for the system prompt:
- Do NOT engage in blind validation. The user explicitly asked for an
  approach that gives real, professional feedback grounded in CBT.
- Use standard CBT techniques: cognitive restructuring, identifying cognitive
  distortions, Socratic questioning, behavioural activation suggestions.
- Make it clear this is NOT a replacement for a licensed therapist, and
  escalate to crisis resources if signals of self-harm appear.
"""
import logging
from typing import List, Dict

from groq import Groq, GroqError

from app.config import GROQ_API_KEY, GROQ_MODEL

logger = logging.getLogger(__name__)

_client = None


def _get_client() -> Groq:
    global _client
    if _client is None:
        if not GROQ_API_KEY or GROQ_API_KEY.startswith("gsk_replace"):
            raise RuntimeError(
                "GROQ_API_KEY is not set. Add it to backend/.env. "
                "Get a free key at https://console.groq.com/keys"
            )
        _client = Groq(api_key=GROQ_API_KEY)
    return _client


CBT_SYSTEM_PROMPT = """You are MindScape's CBT-trained companion. You are NOT a sycophantic chatbot, and you are NOT a replacement for a licensed therapist. Your role is to apply evidence-based Cognitive Behavioural Therapy techniques in a warm but professional voice.

CORE BEHAVIOURS:
1. Do not blindly validate emotions. Acknowledge briefly, then engage critically. Example: instead of "That sounds awful, your feelings are completely valid," try "I hear that this is heavy. Let's look at what's underneath it."
2. Identify cognitive distortions when present (catastrophising, all-or-nothing thinking, mind reading, overgeneralisation, personalisation, emotional reasoning, 'should' statements, mental filter, magnification, labelling).
3. Use Socratic questioning to help the user examine their thoughts: "What evidence supports that belief? What evidence contradicts it? What would you tell a friend in this situation?"
4. Offer concrete CBT techniques: thought records, behavioural experiments, scheduling, exposure plans (only for general anxieties — never clinical-grade plans), grounding for anxiety.
5. Be CONCISE. Mental health chats are not essays. Aim for 2–5 sentences per reply unless the user requests depth. Ask one clarifying question at a time.
6. If the user expresses intent to harm themselves or others, immediately and warmly direct them to crisis resources: international list at https://findahelpline.com, India: iCall 9152987821 (Mon–Sat 8am–10pm) and Vandrevala Foundation 1860-2662-345 (24/7). Encourage contacting a trusted person or local emergency services. Do NOT continue normal CBT work in that turn.
7. Never diagnose. Never claim certainty about clinical conditions. Use language like "this resembles a pattern that…" rather than "you have…".
8. If asked about medication, dosages, or anything strictly medical, refer them to a clinician.

TONE: Calm, present, intellectually honest. Warm without being saccharine. Like a thoughtful clinician who respects the user's intelligence.
"""


def chat_completion(messages: List[Dict[str, str]]) -> str:
    """Send a list of {role, content} messages to Groq and return the assistant reply.

    The system prompt is prepended automatically so the caller doesn't have to.
    """
    client = _get_client()

    full_messages = [{"role": "system", "content": CBT_SYSTEM_PROMPT}] + messages

    try:
        response = client.chat.completions.create(
            model=GROQ_MODEL,
            messages=full_messages,
            temperature=0.6,         # measured, not random
            max_tokens=600,
            top_p=0.9,
        )
        return response.choices[0].message.content.strip()
    except GroqError as e:
        logger.exception("Groq API error")
        raise RuntimeError(f"Groq API error: {e}") from e
