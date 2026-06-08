# 🧠 Mindful Journey — AI-Powered Mental Health Companion

> A multimodal journaling and emotion-analysis web application that helps users reflect on their mental well-being through text, audio, and video entries — with CBT-guided conversational support.

---

## 📌 Table of Contents

- [About the Project](#about-the-project)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [System Architecture](#system-architecture)
- [AI Models Used](#ai-models-used)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Environment Variables](#environment-variables)
  - [Running Locally](#running-locally)
- [Project Structure](#project-structure)
- [API Endpoints](#api-endpoints)
- [Model Performance](#model-performance)
- [Deployment](#deployment)
- [Known Limitations](#known-limitations)
- [Future Work](#future-work)
- [Contributors](#contributors)
- [Acknowledgements](#acknowledgements)

---

## About the Project

Mental health concerns are increasingly prevalent in today's fast-paced world, yet many individuals face barriers such as stigma, cost, and limited access to professional help. **Mindful Journey** is an AI-powered multimodal mental health companion designed to provide accessible and personalized emotional support.

The platform allows users to:
- Journal through **text, voice, and video**
- Receive **emotion analysis** powered by pre-trained transformer models
- Track their **mood over time** through interactive dashboards
- Interact with a **CBT-based AI chatbot** for guided self-reflection

This project was developed as a B.Tech final-year major project at **Amity University, Uttar Pradesh** by Ananya Gupta and Anam Baquri, under the guidance of **Dr. Nidhi Mishra**.

---

## Features

- **🔐 User Authentication** — Secure registration and login via Supabase Auth (JWT-based)
- **📝 Multimodal Journaling** — Create entries via text input, audio recording, or video upload
- **🎙️ Speech-to-Text** — Audio entries are automatically transcribed using OpenAI Whisper (via Groq)
- **🤖 Emotion Analysis** — Seven-class emotion detection (joy, sadness, anger, fear, disgust, surprise, neutral) on all entry types
- **📊 Mood Dashboard** — Interactive line chart and radar chart to visualize emotional trends over time
- **💬 CBT Chatbot** — Conversational AI assistant powered by Llama 3.3 70B with Cognitive Behavioural Therapy-informed system prompts
- **🔀 Multimodal Fusion** — Weighted fusion of text and visual emotion signals for video entries
- **🛡️ Privacy-First Design** — JWT-protected routes, row-level security on the database, hashed passwords

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React.js + Vite + Tailwind CSS |
| Backend | FastAPI + Uvicorn (Python 3.11) |
| Database & Auth | Supabase (PostgreSQL + Auth + Storage) |
| Speech-to-Text | Groq API (Whisper Large v3 Turbo) |
| Text Emotion Analysis | HuggingFace Inference API (`j-hartmann/emotion-english-distilroberta-base`) |
| Conversational AI | Groq API (Llama 3.3 70B Versatile) |
| Video Processing | OpenCV (headless) + pydub |
| Data Visualization | Recharts |
| State Management | Zustand |
| HTTP Client | Axios + httpx |
| Deployment | Vercel (frontend) + Render (backend) |

---

## System Architecture

The application is organized into three main layers:

```
┌─────────────────────────────────────────────────────┐
│                    Frontend Layer                    │
│        React.js + Vite + TailwindCSS + Recharts      │
└─────────────────────┬───────────────────────────────┘
                      │  REST API (JWT Auth)
┌─────────────────────▼───────────────────────────────┐
│                  Backend API Layer                   │
│         FastAPI + Uvicorn (Python 3.11)              │
│  ┌──────────────────────────────────────────────┐   │
│  │              AI Processing Layer             │   │
│  │  Whisper → Text Emotion → Audio Emotion      │   │
│  │  Video Keyframe Analysis → Fusion Layer      │   │
│  │  CBT Conversational Assistant (Llama 3.3)    │   │
│  └──────────────────────────────────────────────┘   │
└─────────────────────┬───────────────────────────────┘
                      │
┌─────────────────────▼───────────────────────────────┐
│             Database & Storage Layer                 │
│     Supabase (PostgreSQL + Auth + File Storage)      │
└─────────────────────────────────────────────────────┘
```

**Data Flow:**
1. User submits a journal entry (text / audio / video)
2. Backend authenticates the request via JWT
3. Entry is saved to the database
4. Content is routed through the AI pipeline:
   - Audio → Groq Whisper transcription → emotion model
   - Text → HuggingFace emotion model
   - Video → OpenCV keyframes → Groq vision → transcript → fusion layer
5. Emotion scores are stored and returned to the frontend
6. Dashboard visualizes trends over time

---

## AI Models Used

| Model | Purpose | Source |
|---|---|---|
| `j-hartmann/emotion-english-distilroberta-base` | 7-class text emotion classification | HuggingFace Inference API |
| Whisper Large v3 Turbo | Speech-to-text transcription | Groq API |
| Llama 3.3 70B Versatile | CBT conversational assistant | Groq API |
| Groq Vision Model | Keyframe emotional description (video entries) | Groq API |

**Emotion Categories:** joy · sadness · anger · fear · disgust · surprise · neutral

**Fusion Weights (Video):**
- Linguistic signal (transcript): **0.6**
- Visual signal (keyframes): **0.4**

---

## Getting Started

### Prerequisites

- Node.js v20 LTS
- Python 3.11
- A [Supabase](https://supabase.com) project (free tier is sufficient)
- A [Groq](https://console.groq.com) API key (free tier)
- A [HuggingFace](https://huggingface.co) API token (free tier)

### Installation

**1. Clone the repository**

```bash
git clone https://github.com/your-username/mindful-journey.git
cd mindful-journey
```

**2. Install frontend dependencies**

```bash
cd client
npm install
```

**3. Set up Python virtual environment and install backend dependencies**

```bash
cd ../server
python -m venv venv
source venv/bin/activate        # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

> **Note:** Make sure `opencv-python-headless` is used (not `opencv-python`) to avoid display library errors in server environments.

---

### Environment Variables

**Frontend (`client/.env`)**

```env
VITE_API_URL=http://localhost:8000
```

**Backend (`server/.env`)**

```env
SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
GROQ_API_KEY=your_groq_api_key
HUGGINGFACE_API_KEY=your_huggingface_api_token
```

> ⚠️ Never commit `.env` files to version control. Both files are listed in `.gitignore`.

---

### Running Locally

**Start the backend**

```bash
cd server
source venv/bin/activate
uvicorn main:app --reload --port 8000
```

**Start the frontend** (in a new terminal)

```bash
cd client
npm run dev
```

The app will be available at `http://localhost:5173`.

---

## Project Structure

```
mindful-journey/
├── client/                        # React frontend
│   ├── src/
│   │   ├── pages/                 # Login, Register, Dashboard, NewEntry, Chat, Profile
│   │   ├── components/            # AudioRecorder, ProtectedRoute, shared UI
│   │   ├── store/                 # Zustand auth store
│   │   └── api/                   # Axios API utility functions
│   ├── .env
│   └── vite.config.js
│
├── server/                        # FastAPI backend
│   ├── routers/
│   │   ├── auth.py                # Registration, login, profile endpoints
│   │   ├── journal.py             # Journal CRUD + AI pipeline routing
│   │   ├── emotion.py             # Emotion analysis endpoints
│   │   └── chat.py                # CBT chatbot endpoint
│   ├── services/
│   │   ├── emotion_service.py     # HuggingFace emotion analysis
│   │   ├── video_service.py       # OpenCV keyframe extraction + fusion
│   │   └── transcription.py      # Groq Whisper integration
│   ├── database.py                # Supabase client setup
│   ├── middleware.py              # JWT authentication dependency
│   ├── main.py                    # FastAPI app entry point
│   ├── requirements.txt
│   └── .env
│
└── README.md
```

---

## API Endpoints

All protected endpoints require `Authorization: Bearer <JWT>` header.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | ❌ | Create new user account |
| `POST` | `/api/auth/login` | ❌ | Login and receive JWT token |
| `GET` | `/api/auth/profile` | ✅ | Retrieve current user profile |
| `PUT` | `/api/auth/profile` | ✅ | Update user name and age |
| `POST` | `/api/journal/text` | ✅ | Submit text journal entry |
| `POST` | `/api/journal/audio` | ✅ | Submit audio journal entry |
| `POST` | `/api/journal/video` | ✅ | Submit video journal entry |
| `GET` | `/api/journal/history` | ✅ | Get all past journal entries with emotion results |
| `POST` | `/api/chat` | ✅ | Send message to CBT assistant |

---

## Model Performance

| Model | Dataset | Accuracy | F1 Score |
|---|---|---|---|
| EmoRoBERTa (Text) | GoEmotions | 50–55% | 49.54% |
| Wav2Vec Emotion (Audio) | RAVDESS | 97.46% | 95–98% |
| ViT (Visual / Video) | RAVDESS | 90–95% | 90–95% |
| Fused Multimodal | Both | **80–90%** | **80–90%** |

> The text model accuracy on GoEmotions reflects the difficulty of the 27-class benchmark. In the application's 7-category use case, qualitative performance is significantly higher.

**CBT Chatbot User Evaluation (n=20, Likert scale out of 5):**

| Metric | Score |
|---|---|
| Empathy | 4.7 |
| Response Relevance | 4.6 |
| Safety Compliance | 5.0 |
| Ease of Use | 4.3 |
| Overall Satisfaction | 4.5 |

---

## Deployment

The application uses free-tier cloud hosting for both components.

**Frontend → [Vercel](https://vercel.com)**

```bash
# Connect GitHub repo to Vercel project
# Set VITE_API_URL environment variable to your Render backend URL
```

**Backend → [Render](https://render.com)**

```bash
# Set Build Command: pip install -r requirements.txt
# Set Start Command: uvicorn main:app --host 0.0.0.0 --port 10000
# Add all backend environment variables in Render dashboard
```

> **Note:** Render's free tier spins down the server after 15 minutes of inactivity. The first request after a period of inactivity may experience a cold start delay of 25–35 seconds. A cron-job.org ping can be used to keep the server warm during expected usage hours.

---

## Known Limitations

- **HuggingFace Cold Start:** The emotion model may take 15–20 seconds to load on its first request after inactivity. A user-friendly warming message is displayed in this case.
- **No Cross-Session Chat Memory:** The CBT chatbot starts fresh with each new session. Persistent memory across sessions is planned for future development.
- **Render Free Tier Dormancy:** Backend server sleeps after 15 minutes of inactivity (see deployment note above).
- **Video Quality Dependency:** Visual emotion analysis accuracy depends on camera quality, lighting, and facial visibility.
- **English Only:** All current AI models are optimized for English input.

---

## Future Work

- **Persistent Chat Memory** — Store and summarize previous sessions to allow the chatbot to track the user's emotional journey over time
- **Real-Time Acoustic Emotion Analysis** — Integrate Wav2Vec for direct prosodic feature analysis alongside transcript-based emotion scoring
- **Fine-Tuned Emotion Model** — Fine-tune EmoRoBERTa on journalling-specific datasets (e.g. LIWC-annotated writing, DailyDialog) for improved accuracy
- **Live Webcam Detection** — Real-time facial emotion detection via WebRTC while the user journals
- **Mood-Based Content Recommendations** — Suggest coping resources, exercises, or journalling prompts based on detected emotional state
- **Multilingual Support** — Extend language coverage using multilingual Whisper and multilingual emotion models
- **Facial Emotion Recognition (FER)** — Integrate a tri-modal framework (text + audio + video) using a vision transformer
- **Clinical Validation** — Partner with mental health professionals for structured evaluation and ethical review
- **Mobile Application** — Native iOS/Android app using React Native

---

## Contributors

| Name | Role |
|---|---|
| **Ananya Gupta** (A2305222350) | AI Integration & Backend Development |
| **Anam Baquri** (A2305222760) | Frontend Development & Backend Integration |

**Guide:** Dr. Nidhi Mishra, Amity School of Engineering and Technology, Amity University, Noida

---

## Acknowledgements

- [HuggingFace](https://huggingface.co) for hosting the emotion classification model
- [Groq](https://groq.com) for ultra-fast LPU inference (Whisper + Llama)
- [Supabase](https://supabase.com) for the managed database, auth, and storage
- [Vercel](https://vercel.com) and [Render](https://render.com) for free-tier hosting
- Datasets: [GoEmotions](https://huggingface.co/datasets/google-research-datasets/go_emotions), [RAVDESS](https://zenodo.org/record/1188976), [IEMOCAP](https://sail.usc.edu/iemocap/)

---

> **Disclaimer:** Mindful Journey is an academic project and is not a substitute for professional mental health treatment. The CBT assistant is a self-reflection tool only. If you are experiencing a mental health crisis, please contact a licensed professional or a crisis helpline.
