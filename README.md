# DriftAssist

DriftAssist is an ML observability dashboard for monitoring model accuracy, detecting feature drift, and explaining incidents with a grounded LLM summary. It is built as a React frontend plus a FastAPI API backed by Supabase.

## What It Does

- Accepts telemetry payloads containing `model_name`, `model_version`, `accuracy`, and feature distribution stats.
- Compares new telemetry against recent history to flag regressions and drift.
- Uses a statistical gate plus `IsolationForest` validation for anomaly detection.
- Stores incidents as events and lets operators request an AI explanation for each one.
- Visualizes metrics, events, and correlation timelines in the dashboard.

## Production Hardening Included

- Startup config validation for required secrets.
- Environment-driven CORS instead of wildcard origins.
- Optional API key protection in development and required API key protection in production.
- In-memory request rate limiting for read/write endpoints.
- Bounded query limits and improved API error handling.
- Safer ingestion flow that cleans up partial writes if feature-stat persistence fails.
- Synchronous detection so anomaly creation is not lost on process restarts.
- Environment-based frontend API configuration.

## Environment

Copy `.env.example` to `.env` and fill in your values.

```env
APP_ENV=development
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_service_role_key
GOOGLE_API_KEY=your_gemini_api_key
DRIFTASSIST_API_KEY=change-me-for-production
CORS_ALLOW_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173,http://localhost
VITE_API_BASE_URL=/api
VITE_API_KEY=
```

Notes:
- `GOOGLE_API_KEY` is optional. Without it, the dashboard still works but AI explanations return a `503`.
- `DRIFTASSIST_API_KEY` is required when `APP_ENV=production`.
- In local development, authentication is optional by default.

## Local Development

Backend:

```bash
pip install -r requirements.txt
uvicorn server.main:app --reload
```

Frontend:

```bash
npm install
npm run dev
```

Simulator:

```bash
python pipeline/simulator.py
```

The Vite dev server proxies `/api` requests to `http://localhost:8000`.

## Docker

```bash
cp .env.example .env
docker compose up --build
```

- Frontend: `http://localhost:4173`
- API: `http://localhost:8000`

## API Notes

- `POST /api/log-metrics`
- `GET /api/metrics?model_name=...&limit=...`
- `GET /api/events?limit=...`
- `POST /api/events/{event_id}/explain`
- `GET /api/models`

When auth is enabled, send `x-api-key: <DRIFTASSIST_API_KEY>`.

## Architecture

`Simulator or client -> POST /api/log-metrics -> Supabase -> Detection Engine -> Events -> AI Explanation Endpoint -> Dashboard`
