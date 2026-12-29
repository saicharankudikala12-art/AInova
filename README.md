# AI Nova (₹0-Budget MVP Foundation)

AI Nova is an AI-powered task-to-tool discovery and guided execution platform built under a **strict ₹0 development budget**.

No paid subscriptions, API credits, cloud databases, or credit cards are required.

## What's Included in v0.1

- **Frontend (`frontend/`)**: React + Vite + TypeScript + Tailwind CSS v4 with a modern, accessible light/dark homepage, live backend health indicator, interactive Task Finder MVP, and searchable curated AI tool catalog.
- **Backend (`backend/`)**: Python + FastAPI with CORS configured for local dev, a health-check endpoint (`/api/health`), curated catalog endpoints (`/api/tools`, `/api/categories`), and a deterministic zero-cost recommendation endpoint (`/api/recommend`).
- **Storage**: Local SQLite database (`backend/data/ainova.db`) automatically created and idempotently seeded on startup from `backend/data/tools.json`. Recommendation runs are persisted in SQLite (`recommendation_logs`).
- **AI Provider Abstraction**: Runs in `local-rules` mode by default (`AI_PROVIDER=none`) using zero-cost deterministic matching. `backend/app/services/ai_provider.py` documents where optional free local models (e.g., Ollama) or a user's own free-tier key can be plugged in later without making paid APIs mandatory.

## Project Structure

```text
Ainova/
├── .env.example                 # Safe configuration template (zero API keys needed)
├── .gitignore
├── README.md
├── backend/
│   ├── requirements.txt         # Free, open-source Python dependencies
│   ├── data/
│   │   ├── tools.json           # Curated static AI tool catalog (seed source)
│   │   └── ainova.db            # Created automatically on first server start (gitignored)
│   └── app/
│       ├── main.py              # FastAPI routes and startup lifecycle
│       ├── config.py            # Environment settings with ₹0 defaults
│       ├── database.py          # SQLite schema, JSON seeding, and queries
│       ├── schemas.py           # Pydantic request/response models
│       └── services/
│           ├── ai_provider.py   # Configurable provider status helper
│           └── recommender.py   # Deterministic task-to-tool matching engine
└── frontend/
    ├── index.html
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts           # Proxies `/api` to http://127.0.0.1:8000
    └── src/
        ├── App.tsx
        ├── api.ts
        ├── types.ts
        ├── index.css            # Tailwind v4 + light/dark accessible tokens
        └── components/
            ├── Navbar.tsx
            ├── HeroSection.tsx
            ├── TaskFinder.tsx
            ├── ToolCatalog.tsx
            ├── ToolCard.tsx
            ├── HowItWorks.tsx
            ├── SystemStatus.tsx
            └── Footer.tsx
```

## How to Run Locally on Windows (PowerShell)

### Prerequisites

- Python 3.11+ (tested with Python 3.12)
- Node.js 18+ and npm (tested with Node 22)
- Git

### 1. Start the FastAPI Backend (Terminal 1)

```powershell
cd E:\Projects\Ainova\backend

# Create virtual environment (only once)
python -m venv .venv

# Install dependencies (only once)
.\.venv\Scripts\pip.exe install -r requirements.txt

# Run the backend server (auto-creates and seeds SQLite DB on startup)
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Verify the backend:
- Health check: `http://127.0.0.1:8000/api/health`
- Interactive API docs (Swagger UI): `http://127.0.0.1:8000/docs`

### 2. Start the React Frontend (Terminal 2)

```powershell
cd E:\Projects\Ainova\frontend

# Install dependencies (only once)
npm install

# Run Vite dev server (proxies /api requests to port 8000)
npm run dev
```

Open the app at: `http://127.0.0.1:5173`

> **Note:** Both terminals should stay open while developing locally. If the backend is stopped, the homepage displays **API Offline** instead of crashing.

### 3. Production Build Check (Frontend)

```powershell
cd E:\Projects\Ainova\frontend
npm run build
```

## API Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check, DB stats, active AI provider, and budget mode |
| `GET` | `/api/categories` | Tool category list with counts |
| `GET` | `/api/tools` | Curated tools (supports `?category=`, `?local_only=true`, `?q=`) |
| `GET` | `/api/tools/{slug}` | Single curated tool detail |
| `POST` | `/api/recommend` | Match a task to 2–3 tools, prompt templates, steps, and workflow; logs run to SQLite |
| `GET` | `/api/recommendations/recent` | Recent saved runs from SQLite (`?limit=5`) |

## Curated Data Accuracy & ₹0 Policy

- All curated tools live in `backend/data/tools.json`.
- Entries intentionally avoid hardcoded dollar prices or volatile quota numbers. Free-tier availability notes advise verifying current limits directly on each tool's official website.
- Never commit `.env` files or API keys to GitHub.
- Future optional features that require external APIs (such as cloud LLM calls) will stay strictly optional and disabled by default.

## Roadmap (Next Steps — Not Yet Built)

1. Expand `backend/data/tools.json` with more verified free/open-source AI tools across writing, video, research, coding, and automation.
2. Add an optional **Ollama** local LLM adapter (`AI_PROVIDER=ollama`) for users whose hardware can run small models locally.
3. Add an optional **free-tier API adapter** (user-supplied key only, never mandatory).
4. Add saved workflow export (Markdown/JSON) and side-by-side tool comparison.
5. Evaluate credit-card-free hosting options only once local features are complete, documenting all free-tier limitations first.
