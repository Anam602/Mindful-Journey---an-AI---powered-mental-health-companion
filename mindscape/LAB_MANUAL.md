# 🧪 MindScape — Lab Manual

A complete, no-step-skipped guide to running the project on your HP Pavilion i5 laptop.
Total expected time: **~60–75 minutes** (most of which is waiting for installs).

> If something fails, scroll to the [Troubleshooting](#troubleshooting) section at the bottom — every common error is listed there with the fix.

---

## Table of Contents

1. [Prerequisites & Software Installation](#1-prerequisites--software-installation)
2. [Get the project files](#2-get-the-project-files)
3. [Create a Supabase project (free)](#3-create-a-supabase-project-free)
4. [Run the database schema](#4-run-the-database-schema)
5. [Create the storage bucket](#5-create-the-storage-bucket)
6. [Get the Supabase API keys](#6-get-the-supabase-api-keys)
7. [Get a Groq API key (free)](#7-get-a-groq-api-key-free)
8. [Set up the backend (Python/FastAPI)](#8-set-up-the-backend-pythonfastapi)
9. [Set up the frontend (React/Vite)](#9-set-up-the-frontend-reactvite)
10. [First run & end-to-end test](#10-first-run--end-to-end-test)
11. [Troubleshooting](#troubleshooting)

---

## 1. Prerequisites & Software Installation

You need **three** tools on your laptop. Install them in this order.

### 1a. Python 3.10 or newer

Check if you already have it:
```powershell
python --version
```
If you see `Python 3.10.x` or higher, skip to 1b.

Otherwise, download from **https://www.python.org/downloads/windows/** — pick the latest "Windows installer (64-bit)".

> ⚠️ **CRITICAL:** On the installer's first screen, **tick the box "Add python.exe to PATH"** before clicking "Install Now". If you forget, you'll have to reinstall.

After install, **close and reopen PowerShell**, then verify:
```powershell
python --version
pip --version
```

### 1b. Node.js 18 or newer

Check:
```powershell
node --version
```
If you see `v18.x` or higher, skip to 1c.

Otherwise, download the **LTS version** from **https://nodejs.org/en/download** and install with default options.

Verify:
```powershell
node --version
npm --version
```

### 1c. Git (optional but useful)

Download from **https://git-scm.com/download/win**. Default install options are fine.

### 1d. A good code editor

If you don't have one, install **VS Code** from **https://code.visualstudio.com/Download** — free, lightweight, perfect for this.

---

## 2. Get the project files

Unzip `mindscape.zip` somewhere reasonable. We'll assume:
```
C:\Users\YourName\Projects\mindscape\
```

Open this folder in VS Code: `File → Open Folder…`

The structure should look like:
```
mindscape/
├── frontend/
├── backend/
├── database/
│   └── schema.sql
├── LAB_MANUAL.md       (this file)
├── CODE_PIPELINE.md
└── README.md
```

---

## 3. Create a Supabase project (free)

1. Go to **https://supabase.com/dashboard/sign-in** and sign in (use GitHub or email — both free).
2. Click **"New Project"**.
3. Fill in:
   - **Name:** `mindscape` (anything you like)
   - **Database password:** click "Generate a password" and **save it in a password manager / note file**. You won't need it day-to-day, but you cannot recover it later.
   - **Region:** pick the one closest to you (e.g. `South Asia (Mumbai)` if you're in Delhi).
   - **Plan:** Free.
4. Click **"Create new project"**. It takes ~2 minutes to provision. Wait until the dashboard turns green / interactive.

---

## 4. Run the database schema

1. In the left sidebar of your Supabase project, click **SQL Editor** (the icon looks like `</>`).
2. Click **"+ New query"**.
3. Open the file `database/schema.sql` from this project in VS Code.
4. **Copy the entire file** and paste it into the SQL editor in Supabase.
5. Click the green **"Run"** button at the bottom right (or press `Ctrl + Enter`).
6. You should see "Success. No rows returned" — perfect.

> If you see a permissions error on the storage policies, ignore it for now — we'll create the bucket next, then re-run just the storage section.

To verify the tables were created:
- Left sidebar → **Table Editor** → you should see `journal_entries`, `chat_messages`, and `profiles`.

---

## 5. Create the storage bucket

1. Left sidebar → **Storage**.
2. Click **"New bucket"**.
3. Bucket name: **`journal-media`** (exactly this name — case-sensitive).
4. **Public bucket: OFF** (keep it private — we'll use signed URLs).
5. Click **Create bucket**.

If you saw a policy error in step 4, go back to **SQL Editor**, paste **only the storage policies section** from `schema.sql` (the last `~30 lines`, starting at `-- STORAGE BUCKET`), and run it.

---

## 6. Get the Supabase API keys

1. Left sidebar → **Project Settings** (gear icon at the bottom) → **API**.
2. Note these two values (you'll paste them into the frontend `.env`):
   - **Project URL** — something like `https://abcdefgh.supabase.co`
   - **`anon` `public` key** — a long JWT string starting with `eyJ…`

> The `service_role` key is also on this page. **Do NOT use it on the frontend.** We never need it for the basic setup.

### 6b. (Important) Disable email confirmation for local dev

1. Left sidebar → **Authentication** → **Sign In / Up** tab → **Email** provider.
2. Scroll to **"Confirm email"** and toggle it **OFF**.
3. Click **Save**.

This lets you sign up and log in instantly without going through email. You can turn it back on for production later.

---

## 7. Get a Groq API key (free)

Groq gives you Llama 3.3 70B for free with very generous rate limits.

1. Go to **https://console.groq.com/login** and sign in (Google login is fastest).
2. Once in, go to **https://console.groq.com/keys**.
3. Click **"Create API Key"**.
4. Name it `mindscape`.
5. Copy the key (starts with `gsk_…`) and **save it in your notes** — you won't be able to see it again, only delete and recreate.

---

## 8. Set up the backend (Python/FastAPI)

Open a **new PowerShell window** and navigate to the project:
```powershell
cd C:\Users\YourName\Projects\mindscape\backend
```

### 8a. Create a Python virtual environment

```powershell
python -m venv venv
```

Activate it (you'll need to do this every time you open a new terminal):
```powershell
.\venv\Scripts\Activate.ps1
```

> If PowerShell yells **"running scripts is disabled on this system"**, run this once as **Administrator** then close that admin window:
> ```powershell
> Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
> ```
> Then re-run the Activate command.

You should now see `(venv)` at the start of your prompt.

### 8b. Install PyTorch (CPU-only) first

Because you have Intel Iris (no NVIDIA GPU), install the small CPU-only build of PyTorch. This avoids downloading ~2 GB of unused CUDA libraries.

```powershell
pip install --upgrade pip
pip install torch==2.4.1 --index-url https://download.pytorch.org/whl/cpu
```

This downloads ~190 MB and takes 2–5 minutes.

### 8c. Install the rest of the dependencies

```powershell
pip install -r requirements.txt
```

This installs FastAPI, faster-whisper, transformers, groq, etc. Total ~600 MB, takes 5–10 minutes on a typical home connection.

### 8d. Create the backend .env file

In the `backend` folder, copy `.env.example` to `.env`:
```powershell
copy .env.example .env
```

Open `backend/.env` in VS Code and replace the placeholder:
```env
GROQ_API_KEY=gsk_paste_your_real_key_here
```

Save. **Never commit this file to git.**

### 8e. Run the backend

```powershell
python run.py
```

You should see:
```
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
```

Open **http://127.0.0.1:8000** in your browser — you should see:
```json
{"service":"MindScape API","status":"ok", ...}
```

Also try **http://127.0.0.1:8000/docs** — FastAPI's auto-generated API explorer.

> 📥 **First-time model downloads:** the first time you hit `/api/transcribe` and `/api/sentiment` the models will download (~75 MB Whisper, ~250 MB sentiment). Watch the terminal — it logs each download. These are cached forever after.

Leave this terminal window running.

---

## 9. Set up the frontend (React/Vite)

Open a **second PowerShell window** (keep the backend running in the first one).

```powershell
cd C:\Users\YourName\Projects\mindscape\frontend
```

### 9a. Install npm dependencies

```powershell
npm install
```

Takes 1–3 minutes.

### 9b. Create the frontend .env file

```powershell
copy .env.example .env
```

Open `frontend/.env` in VS Code and fill in your Supabase values from step 6:
```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...your_long_anon_key
VITE_API_BASE=http://127.0.0.1:8000
```

Save.

### 9c. Run the frontend

```powershell
npm run dev
```

You'll see:
```
  VITE v5.x.x  ready in 800 ms
  ➜  Local:   http://127.0.0.1:5173/
```

Open **http://127.0.0.1:5173/** in your browser.

---

## 10. First run & end-to-end test

You should land on the **Login page**.

### 10a. Create your first account
1. Click **"Create an account"**.
2. Fill in display name, email, password.
3. Click **"Create account"**. You should be redirected to the Home page instantly (because you disabled email confirmation in step 6b).

### 10b. Test text journaling
1. Click the **Journal** card.
2. Keep "Text" tab selected, type a sentence ("Today I felt overwhelmed but managed to walk for 20 minutes."), click **Save entry**.
3. Status should show "Saved." Open the **Mood Tracker** tab — you'll see a chart with one entry. 🎉

### 10c. Test audio journaling
1. Back to Journal, click the **Audio** tab.
2. Click **● Start recording**. The browser will ask for mic permission — **Allow**.
3. Speak for ~10 seconds.
4. Click **■ Stop**, then **⬆ Upload & transcribe**.
5. Status will go through "Uploading… → Transcribing… → Saving…". The first transcription takes 30–60 seconds (Whisper model downloads then loads). Subsequent ones take 5–15 seconds.
6. The transcript will appear, and a new entry shows in the calendar.

### 10d. Test video journaling
Same as audio but with the **Video** tab. The browser will ask for camera permission — **Allow**.

### 10e. Test the chatbot
1. Click the **Chatbot** tab.
2. Type: *"I've been feeling really down about a presentation I gave today. I think everyone thought I was incompetent."*
3. Press Enter. Within a second or two, the CBT-trained companion will respond — it should challenge the cognitive distortion ("mind reading") rather than just say "I'm sorry, that sounds hard."

### 10f. Test the profile / data deletion
1. Click the **Profile** tab.
2. You'll see your stats. Click **Sign out** to confirm logout works.
3. Sign back in. To test deletion, click **Delete account & data** and type `DELETE`. Everything will be erased.

---

## Troubleshooting

### "ModuleNotFoundError: No module named 'app'"
You're not in the backend folder, or the venv isn't activated. Fix:
```powershell
cd C:\Users\YourName\Projects\mindscape\backend
.\venv\Scripts\Activate.ps1
python run.py
```

### "Address already in use" on port 8000
Another process is on port 8000. Find and kill it:
```powershell
Get-NetTCPConnection -LocalPort 8000 | Select-Object OwningProcess
Stop-Process -Id <that-process-id> -Force
```

### "Missing VITE_SUPABASE_URL" in browser console
Your `frontend/.env` is missing or empty. Recheck step 9b. **You must restart `npm run dev`** after editing `.env`.

### Whisper download fails
First-time downloads pull from HuggingFace. If you're on a corporate / restricted network, the download might be blocked. Solution: switch network, or pre-set the env var `HF_HUB_OFFLINE=0` and try again.

### "RuntimeError: GROQ_API_KEY is not set"
Your `backend/.env` doesn't have a real key. Recheck step 8d. **You must restart `python run.py`** after editing `.env`.

### Sentiment model download is very slow
The HuggingFace mirror in your region may be slow. It downloads only once. Be patient (~5 minutes on a 5 Mbps connection).

### Microphone / camera not detected
- Click the lock icon next to the URL in Chrome → ensure "Camera" and "Microphone" are set to "Allow".
- Make sure you're on `http://127.0.0.1:5173`, not over the network — some browsers block media access on non-secure origins for non-localhost addresses.
- Close other apps that might be holding the device (Zoom, Teams, OBS).

### Transcription returns an empty string
Whisper didn't detect speech. Either the audio is silent (check your mic) or it's in a language the `tiny` model handles poorly. Try the `base` model: edit `backend/.env`, set `WHISPER_MODEL=base`, restart the backend. The `base` model is more accurate but ~3× slower.

### Groq returns 401 / "Invalid API Key"
Recopy your key from https://console.groq.com/keys — the previous one may have been truncated or has a stray space.

### Charts are empty
You need at least one journal entry within the selected range (week / month). Add a text entry and refresh.

### CORS errors in browser console
The backend isn't running, or `ALLOWED_ORIGINS` in `backend/.env` doesn't include `http://localhost:5173`. The default works for the standard setup; only change if you customised ports.

### "permission denied" creating files inside Supabase storage
You skipped the storage policies in step 4 / 5. Re-run them in the SQL editor. Make sure the bucket is named **exactly** `journal-media`.

### How do I fully delete the auth user row (not just the data)?
By default, Supabase doesn't let the client delete its own auth row (security feature). The "Delete account" button erases all your data and signs you out — perfect for most uses. To also remove the auth row, deploy this 8-line edge function: https://supabase.com/docs/guides/auth/managing-user-data — paste the example and call it from the Profile page in place of the comment in `Profile.jsx`. Optional for local development.

---

## Quick-Reference: Useful Links

| Purpose | URL |
|---|---|
| Supabase Dashboard | https://supabase.com/dashboard |
| Groq Console | https://console.groq.com |
| Groq API Keys | https://console.groq.com/keys |
| Python download | https://www.python.org/downloads/ |
| Node.js download | https://nodejs.org/en/download |
| VS Code | https://code.visualstudio.com/Download |
| Supabase docs | https://supabase.com/docs |
| FastAPI docs | https://fastapi.tiangolo.com |
| faster-whisper repo | https://github.com/SYSTRAN/faster-whisper |
| Emotion model card | https://huggingface.co/j-hartmann/emotion-english-distilroberta-base |
| Tailwind docs | https://tailwindcss.com/docs |

---

## Daily start-up reminder

Once everything is installed, your daily routine is just **two terminals**:

**Terminal 1 (backend):**
```powershell
cd C:\Users\YourName\Projects\mindscape\backend
.\venv\Scripts\Activate.ps1
python run.py
```

**Terminal 2 (frontend):**
```powershell
cd C:\Users\YourName\Projects\mindscape\frontend
npm run dev
```

Then open http://127.0.0.1:5173/.

That's it. Enjoy MindScape. 🌿
