# EduProof AI — Deployment Guide

## Option 1: Docker Compose (PostgreSQL + pgvector)

1. Set a strong `SECRET_KEY` in your root `.env` file.
2. Start PostgreSQL (`pgvector/pgvector:pg16`), the Flask API, and the frontend build:

```bash
docker compose up --build -d
```

3. Apply the PostgreSQL + pgvector schema migration:

```bash
psql "$DATABASE_URL" -f backend/migrations/001_initial_postgres_pgvector.sql
```

## Option 2: Managed Cloud Deployment

- **Database**: Neon, Supabase, or AWS RDS with the `vector` (`pgvector`) extension enabled. Set `DATABASE_URL=postgresql+psycopg2://...` in the backend environment.
- **Backend (Render / Railway / Cloud Run)**:
  - Root directory: `backend`
  - Install: `pip install -r requirements.txt psycopg2-binary pgvector`
  - Start command: `python run.py` (uses Waitress WSGI server automatically)
  - Required env vars: `SECRET_KEY`, `DATABASE_URL`, `CORS_ORIGINS`, `AI_MODE`
- **Frontend (Vercel / Netlify)**:
  - Root directory: `frontend`
  - Build command: `npm run build`
  - Output directory: `dist`
  - Env var: `VITE_API_BASE_URL=https://your-backend-domain/api`

## Enabling Live AI / OCR Providers

By default, `AI_MODE=demo` runs transparent local TF-IDF semantic evaluation. To integrate live models:

1. Install optional packages: `pip install pypdf openai transformers torch sentence-transformers opencv-python-headless`
2. Set in `backend/.env`:
   ```env
   AI_MODE=openai
   OPENAI_API_KEY=sk-...
   OCR_PROVIDER=trocr
   HUGGINGFACE_API_TOKEN=hf_...
   ```
3. Restart the backend. The UI header badge automatically switches from `DEMO · LOCAL AI` to `LIVE · OPENAI`.
