# 🔬 MindScape — Code & Data Pipeline

This document explains **every file**, **how data flows**, and **why each design choice was made**. Read it once before you change anything — it'll save you hours.

---

## 1. Architecture in one diagram

```
┌────────────────────────────────────────────────────────────────────────────┐
│                              BROWSER                                       │
│  ┌────────────────────────────────────────────────────────────────────┐    │
│  │                  React app (Vite on port 5173)                     │    │
│  │                                                                    │    │
│  │  Login / Signup  ←─ Supabase Auth ─────────────────────────────┐  │    │
│  │       │                                                         │  │    │
│  │       ▼                                                         │  │    │
│  │  Home → Journal → Mood Tracker → Chatbot → Profile             │  │    │
│  │                                                                 │  │    │
│  │  ┌─── lib/supabase.js  ◄──── all user data CRUD ─────────┐     │  │    │
│  │  └─── lib/api.js       ◄──── only AI calls ────────┐     │     │  │    │
│  └──────────────────────────────────────────────────┐ │     │     │  │    │
└──────────────────────────────────────────────────────┘ │     │     │  │    │
                                                         │     │     │  │    │
                ┌────────────────────────────────────────┘     │     │  │    │
                ▼                                              ▼     │  │    │
┌──────────────────────────────────────┐         ┌────────────────────┴────┐ │
│         FastAPI (port 8000)          │         │       Supabase           │ │
│   /api/transcribe                    │         │   - Auth (email/pass)    │ │
│   /api/sentiment                     │         │   - PostgreSQL + RLS     │ │
│   /api/chat                          │         │   - Storage bucket       │ │
│                                      │         │      'journal-media'     │ │
│   - faster-whisper  (local CPU)      │         └──────────────────────────┘ │
│   - HF transformers (local CPU)      │                                      │
│   - Groq SDK ──► Groq Cloud LLM      │                                      │
└──────────────────────────────────────┘                                      │
                                                                              │
                                                                              ┘
```

**Key insight:** the FastAPI backend is **stateless**. It doesn't talk to Supabase. It doesn't know who you are. It just receives a blob/text and returns a result. All user-specific data — entries, chat history, files — flows directly from the React app to Supabase, protected by Row-Level Security policies that scope every row to its owner.

That gives us **two security guarantees for free**:
1. The Python backend can't accidentally leak user data — it never sees any.
2. A user can't read another user's entries even if they bypass the frontend — RLS enforces it at the database level.

---

## 2. Frontend file-by-file

### `frontend/index.html`
The single HTML page. Loads Fraunces + Inter fonts from Google Fonts and mounts the React tree at `<div id="root">`.

### `frontend/src/main.jsx`
React entry point. Wraps the app in `<BrowserRouter>` (client-side routing) and `<AuthProvider>` (auth context).

### `frontend/src/App.jsx`
Defines all routes:
- `/login`, `/signup` — public.
- Everything else is wrapped in `<ProtectedRoute>` which redirects to `/login` if not signed in, and in `<Layout>` which adds the navbar.

### `frontend/src/lib/supabase.js`
Creates the Supabase client using your env vars. The client transparently stores the auth session in `localStorage` and refreshes the token every hour — that's what `persistSession` and `autoRefreshToken` do.

### `frontend/src/lib/api.js`
Thin wrapper around `fetch()` for the three backend endpoints. The only place where the React app talks to FastAPI.

| Function | Calls | Used by |
|---|---|---|
| `transcribeMedia(blob)` | POST `/api/transcribe` | Journal page (audio/video upload) |
| `analyseSentiment(text)` | POST `/api/sentiment` | Journal page (after writing/transcribing) |
| `sendChat(messages)` | POST `/api/chat` | Chatbot page |

### `frontend/src/context/AuthContext.jsx`
Subscribes to Supabase's auth state and exposes `{ session, user, loading, signOut }` to the whole app via React Context. No prop drilling.

### `frontend/src/components/`
- `ProtectedRoute.jsx` — gate for authenticated routes.
- `Layout.jsx` — navbar + page slot + footer.
- `Navbar.jsx` — top bar with tab links + user avatar (initial of display name).

### `frontend/src/pages/`
| File | What it does |
|---|---|
| `Login.jsx` | Email/password sign-in via `supabase.auth.signInWithPassword`. |
| `Signup.jsx` | Account creation via `supabase.auth.signUp`. Passes `display_name` in user metadata so the trigger in `schema.sql` can save it to the `profiles` table. |
| `Home.jsx` | Greeting + 4 feature cards. Reads `user.user_metadata.display_name`. |
| `Journal.jsx` | The big one. See §3 below for its data flow. |
| `MoodTracker.jsx` | Queries `journal_entries` with `sentiment_scores`, aggregates by day, renders three Recharts visualisations (stacked bar, line trend, pie). |
| `Chatbot.jsx` | Loads `chat_messages`, lets user send new turns, calls `sendChat`, persists both user and assistant messages. |
| `Profile.jsx` | Shows display name (first letter avatar), counts of entries & messages, sign-out button, and the data-wipe flow. |

---

## 3. The Journal data pipeline (most complex flow)

When a user records an audio/video journal entry, this happens in order:

```
┌─────────────────────────────────────────────────────────────────────┐
│ 1. Browser MediaRecorder API captures stream from mic/camera        │
│    → Blob (audio/webm or video/webm)                                │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 2. Frontend uploads blob to Supabase Storage                        │
│    path: journal-media/<user_id>/<type>-<timestamp>.webm            │
│    RLS policy allows insert only if folder name == auth.uid()       │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 3. Frontend POSTs the same blob to FastAPI /api/transcribe          │
│    Backend writes it to /tmp and runs faster-whisper                │
│    Returns: { transcript: "..." }                                   │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 4. Frontend POSTs the transcript to FastAPI /api/sentiment          │
│    Backend runs HuggingFace emotion classifier                      │
│    Returns: { label, score, scores: {joy:..., sadness:..., ...} }   │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 5. Frontend INSERTs a row into journal_entries with:                │
│    - entry_type, user_id, content (transcript), media_url,          │
│      sentiment_label, sentiment_score, sentiment_scores             │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 6. UI refreshes the entries list; the new row dots the calendar     │
└─────────────────────────────────────────────────────────────────────┘
```

For **text** entries: skip steps 1–3 and start at step 4. The text itself is `content`.

**Why this two-step (transcribe then sentiment) instead of one combined endpoint?** Because the sentiment model also runs on plain typed text, so reusing it via a separate route keeps the architecture orthogonal. We pay one extra HTTP call, but the latency difference is invisible (everything is on localhost).

---

## 4. Backend file-by-file

### `backend/app/main.py`
Creates the FastAPI app, configures CORS for the frontend dev server, and mounts the three route modules under `/api`.

### `backend/app/config.py`
Loads env vars via `python-dotenv`. Single source of truth so every other module imports from here.

### `backend/app/routes/transcription.py`
Endpoint: `POST /api/transcribe` accepts `multipart/form-data` with a `file` field. Reads the bytes and hands them to `transcription_service.transcribe_file`.

### `backend/app/routes/sentiment.py`
Endpoint: `POST /api/sentiment` accepts JSON `{text}`. Calls `sentiment_service.analyse_text`.

### `backend/app/routes/chatbot.py`
Endpoint: `POST /api/chat` accepts JSON `{messages: [{role, content}, ...]}`. Pydantic validates the shape (only "user" and "assistant" roles allowed; max 40 messages to avoid runaway prompts).

### `backend/app/services/transcription_service.py`
Wraps `faster-whisper`. Key choices:
- **`compute_type="int8"`** → quantised inference, ~4× faster on CPU with negligible quality loss for short clips.
- **`device="cpu"`** → forces CPU (your Intel Iris isn't recognised as a CUDA device anyway).
- **Lazy model load** → the model is created on the first request, not at import time. Means `uvicorn` starts in <1 second; the first transcription takes ~10 extra seconds while the model warms up.
- **`vad_filter=True`** → silence skipping, cuts processing time on quiet recordings.
- **`beam_size=1`** → greedy decoding. The "tiny" model is small enough that beam search doesn't meaningfully improve quality but slows it 2–3×.

### `backend/app/services/sentiment_service.py`
Wraps a HuggingFace `text-classification` pipeline pinned to `j-hartmann/emotion-english-distilroberta-base`. This model returns 7 emotions: anger, disgust, fear, joy, neutral, sadness, surprise. The pipeline is lazy-loaded for the same reason as Whisper.

We truncate inputs to 2000 chars — long enough for any reasonable journal entry, short enough to keep latency under 1s on CPU.

### `backend/app/services/chatbot_service.py`
Wraps the Groq SDK. The crucial piece is `CBT_SYSTEM_PROMPT` — it codifies the behaviour the user specified ("do not blindly validate, use CBT techniques, escalate self-harm to crisis lines, be concise"). Every call prepends this prompt.

Temperature is set to 0.6 — high enough for warmth, low enough that the model doesn't drift into improv.

---

## 5. Database schema (`database/schema.sql`)

### Tables

**`journal_entries`** — every saved entry (text/audio/video) lives here.
| Column | Type | Notes |
|---|---|---|
| `id` | uuid (PK) | auto-generated |
| `user_id` | uuid (FK→`auth.users`) | populated client-side from `auth.uid()` |
| `entry_type` | text | one of `text`, `audio`, `video` |
| `content` | text | the typed text OR the transcript |
| `media_url` | text | path in Supabase Storage; NULL for text entries |
| `sentiment_label` | text | dominant emotion |
| `sentiment_score` | real | confidence of dominant emotion |
| `sentiment_scores` | jsonb | full distribution `{joy: 0.4, sadness: 0.3, …}` |
| `created_at` | timestamptz | default `now()` |

**`chat_messages`** — every line of the conversation with the CBT bot.
| Column | Type | Notes |
|---|---|---|
| `id` | uuid (PK) | |
| `user_id` | uuid | scopes to owner |
| `role` | text | `user` or `assistant` |
| `content` | text | |
| `created_at` | timestamptz | ordered ascending for chat display |

**`profiles`** — extends `auth.users` with mutable metadata like `display_name`. A trigger on `auth.users INSERT` auto-creates the matching profile row using the `display_name` passed during signup.

### Row-Level Security (RLS) — the cornerstone of multi-user safety

Every table has RLS turned on and four policies:
```sql
USING (auth.uid() = user_id)              -- read
WITH CHECK (auth.uid() = user_id)         -- insert
USING (auth.uid() = user_id)              -- update
USING (auth.uid() = user_id)              -- delete
```

Meaning: even if a malicious user calls the Supabase REST API directly with their own JWT, they can only ever touch rows where `user_id = their own auth UID`. The database refuses anything else.

Storage policies do the same trick using `(storage.foldername(name))[1] = auth.uid()::text` — files under `journal-media/<my-uid>/...` are mine and mine alone.

---

## 6. Why each tech choice

| Decision | Why |
|---|---|
| **React + Vite** over Next.js | Pure SPA; you said "frontend in any language". Vite has the fastest hot-reload on modest hardware; no SSR complications. |
| **Tailwind** over plain CSS | A wellness app needs careful spacing/typography. Tailwind makes consistency cheap. |
| **Supabase** | You requested it. Auth + DB + Storage in one. RLS replaces JWT plumbing. |
| **FastAPI** over Flask | Async; automatic OpenAPI docs (visit `/docs`); cleaner Pydantic validation. |
| **`faster-whisper`** over `openai-whisper` | 3–4× faster on CPU thanks to CTranslate2; identical accuracy. |
| **Transcribe-then-classify** for audio/video sentiment | Avoids heavy audio-feature models (wav2vec2-based emotion classifiers are 1+ GB and slow on CPU). Linguistic content captures most emotion anyway. |
| **Groq** over OpenAI/Anthropic | The only fast LLM API with a generous free tier and no credit card. ~30 req/min free. |
| **Llama 3.3 70B Versatile** | Best free model on Groq; large enough to follow the CBT system prompt with nuance. |
| **`int8` quantisation for Whisper** | Halves RAM use, doubles speed, no perceptible accuracy hit on the tiny model. |

---

## 7. What to change if you want to scale

- **Production deployment:** the backend is stateless, so it'll happily run on Render / Railway / Fly.io free tiers. Frontend can go to Vercel/Netlify. Set up the same env vars and you're done.
- **Better transcription:** swap `WHISPER_MODEL=tiny` → `base` or `small` in `backend/.env`. The "small" model (~500 MB) is near-OpenAI-API quality.
- **Multilingual:** Whisper is already multilingual (auto-detect). For sentiment, swap the model to `cardiffnlp/twitter-xlm-roberta-base-sentiment` for 100+ languages.
- **Audio-tone sentiment:** if you ever want emotion from voice *acoustics* (pitch, tempo) not just words, look at `superb/hubert-large-superb-er` — but it's GPU-friendly and slow on CPU, so I excluded it deliberately.
- **Production chat:** Groq's free tier rate-limits at 30 req/min. For 10+ active users, sign up for the paid tier ($5 minimum) or swap to Google Gemini's free tier with the `google-generativeai` SDK.

---

## 8. Files you can safely ignore

- `node_modules/` — installed by `npm install`, not in the zip.
- `venv/` — created by `python -m venv venv`, not in the zip.
- Anything in `~/.cache/huggingface/` — model weights, cached after first download.
- `.env` files — **never commit these to a public repo**.

---

That's the whole pipeline. Skim this whenever you're about to modify something — odds are the comment about "why" is already here.
