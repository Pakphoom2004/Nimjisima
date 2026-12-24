# Nimjisima — Personal Space Dashboard

A clean, modular personal web dashboard inspired by a minimalist monochrome aesthetic (warm off-white `#EFEEEB` canvas, pure white `rounded-3xl` cards, high-contrast `#0F0F0F` accent cards, and pill-shaped navigation).

## Repository Structure

```text
.
├── frontend/                   # Vue 3 + Vite + Tailwind CSS + Pinia + ApexCharts
│   ├── src/
│   │   ├── core/               # App shell, layout, config-driven router, theme store, clients
│   │   │   ├── config/         # modules.config.js (single source of truth for tabs & routes)
│   │   │   ├── lib/            # supabase.js, apiClient.js (FastAPI)
│   │   │   ├── layouts/        # MainLayout.vue, TopNavBar.vue
│   │   │   ├── router/         # Dynamic route generator from modules.config.js
│   │   │   ├── stores/         # theme.store.js (Dark/Light mode & quick search)
│   │   │   └── styles/         # main.css (centralized CSS color & typography tokens)
│   │   ├── shared/             # Reusable UI (BaseCard, StatCard, BaseInput, BaseButton, LineChart, EmptyState)
│   │   ├── modules/            # Feature-based modules
│   │   │   ├── dashboard/      # Phase 1: Main hub overview aggregating KPI bento grid & widgets
│   │   │   ├── finance/        # Phase 1: Active module (views, components, composables, services, stores)
│   │   │   ├── trip/           # Phase 2 stub (trip planner & travel log)
│   │   │   ├── notes/          # Phase 3 stub (notes / second brain)
│   │   │   ├── stocks/         # Phase 4 stub (stock portfolio & AI analysis)
│   │   │   └── ai/             # Phase 5 stub (personal AI assistant)
│   │   ├── App.vue
│   │   └── main.js
│   ├── package.json
├── backend/                    # Python FastAPI (CORS enabled, ready for Stocks & AI services)
│   ├── app/
│   │   ├── api/v1/             # health.py, finance.py, stocks.py, ai.py, router.py
│   │   ├── core/               # config.py, security.py, supabase_client.py
│   │   ├── schemas/            # Pydantic models
│   │   └── services/           # Business logic layer
│   ├── main.py
│   └── requirements.txt
├── supabase/
│   └── schema.sql              # PostgreSQL tables & Row-Level Security (RLS) policies
├── .env                        # Shared root environment file for frontend & backend (gitignored)
└── README.md
```

## Quick Start

### 1. Environment Setup (Shared Root `.env`)

Both `frontend/` (via `envDir: '..'` in Vite) and `backend/` (via `python-dotenv`) read from a single `.env` at the repository root. Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` inside `.env`.

### 2. Frontend (Vue 3 + Vite)

Starts cleanly with empty state (`0` values, no pre-seeded mock data) and connects directly to Supabase once `.env` keys and user auth are configured.

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### 3. Backend (Python FastAPI)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Verify the health endpoint:
- Health check: `GET http://localhost:8000/api/v1/health`
- Interactive Swagger docs: `http://localhost:8000/docs`

### 4. Database (Supabase)

1. Open your Supabase project's **SQL Editor**.
2. Paste and run the contents of `supabase/schema.sql`.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to root `.env`.

## Architecture Notes

- **Config-Driven Navigation:** Add, reorder, or toggle modules in `frontend/src/core/config/modules.config.js` and add the corresponding folder under `frontend/src/modules/`.
- **Service Layer Isolation:** All finance data calls live in `frontend/src/modules/finance/services/finance.service.js`. Set `VITE_DATA_PROVIDER=api` in `frontend/.env` to switch from direct Supabase calls to FastAPI without modifying Vue components.
- **Live Weather Widget:** Uses the free [Open-Meteo API](https://open-meteo.com/) with browser geolocation and automatic fallback coordinates (Chiang Mai / Bangkok).
