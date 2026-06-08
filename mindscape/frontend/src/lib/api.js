// Thin wrapper around fetch for calls to our Python FastAPI backend.
const API_BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000';

async function handle(res) {
  if (!res.ok) {
    let detail = `${res.status} ${res.statusText}`;
    try {
      const body = await res.json();
      if (body?.detail) detail = body.detail;
    } catch (_) {}
    throw new Error(detail);
  }
  return res.json();
}

/** Send an audio/video blob to the backend for transcription. */
export async function transcribeMedia(blob, filename = 'recording.webm') {
  const form = new FormData();
  form.append('file', blob, filename);
  const res = await fetch(`${API_BASE}/api/transcribe`, {
    method: 'POST',
    body: form,
  });
  return handle(res); // -> { transcript }
}

/** Run sentiment analysis on plain text. */
export async function analyseSentiment(text) {
  const res = await fetch(`${API_BASE}/api/sentiment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  return handle(res); // -> { label, score, scores }
}

/** Send a list of {role, content} messages and get a CBT-style reply. */
export async function sendChat(messages) {
  const res = await fetch(`${API_BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages }),
  });
  return handle(res); // -> { reply }
}
