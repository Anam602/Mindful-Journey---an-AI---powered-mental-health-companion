# 🌿 MindScape

An AI-powered mental wellness companion: multimodal journaling (text/audio/video) with sentiment analysis and a CBT-informed chatbot.

## 📑 Where to start

- **First time?** → Open **[LAB_MANUAL.md](./LAB_MANUAL.md)** and follow it step by step.
- **Want to understand the code?** → **[CODE_PIPELINE.md](./CODE_PIPELINE.md)** explains every file and the full data flow.
- **Just want it running?** → See "Quick start" below (assumes you've already done a full setup once).

## ✨ Features

| Tab | What it does |
|---|---|
| **Home** | Greets you, surfaces the 4 main tabs |
| **Journal** | Capture entries via text, audio, or video. Audio/video are transcribed locally with Whisper. Past entries indexed by calendar. |
| **Mood Tracker** | Sentiment analysis (7 emotions) on every entry. Stacked bar / line trend / pie distribution charts for last 7 or 30 days. |
| **Chatbot** | CBT-trained companion that uses Socratic questioning instead of empty validation. |
| **Profile** | Avatar = initial of display name. Sign out, or permanently erase your account and all data. |

## 🧱 Stack

- **Frontend:** React 18 + Vite + Tailwind CSS + Recharts + react-calendar
- **Auth + DB + Storage:** Supabase (free tier)
- **Backend:** FastAPI (Python 3.10+)
- **Transcription:** [`faster-whisper`](https://github.com/SYSTRAN/faster-whisper) (local, CPU)
- **Sentiment:** [`j-hartmann/emotion-english-distilroberta-base`](https://huggingface.co/j-hartmann/emotion-english-distilroberta-base) (local, CPU)
- **LLM chat:** [Groq](https://console.groq.com) Llama 3.3 (free)

Designed and tested for: HP Pavilion i5 + Intel Iris graphics. **No GPU required.**

## 🚀 Quick start (after first-time setup)

```powershell
# Terminal 1: backend
cd backend
.\venv\Scripts\Activate.ps1
python run.py
```

```powershell
# Terminal 2: frontend
cd frontend
npm run dev
```

Then open **http://127.0.0.1:5173**.

## 🔒 Security

- Supabase Row-Level Security ensures users can only read/write their own data.
- Storage files are scoped to `journal-media/<user_id>/…` with matching RLS.
- The FastAPI backend is **stateless** and never touches user data — it only performs AI inference.
- The "Delete account" button erases every entry, every chat message, and every recorded file.

## 📜 License

This project is provided as educational reference material. Hosted models are subject to their own licenses (Whisper: MIT, emotion model: see model card, Groq: free tier ToS).

## ⚠️ Disclaimer

MindScape is a tool for self-reflection, not a substitute for professional mental health care. The chatbot is informed by CBT techniques but is not a licensed therapist. If you are in crisis, contact local emergency services or visit https://findahelpline.com.

For users in India: iCall **9152987821** (Mon–Sat 8am–10pm), Vandrevala Foundation **1860-2662-345** (24/7).
