# Student Notes Hub — Cloud Project 08

A cloud-hosted platform where students upload lecture notes with course info, and others browse, search, download and rate them.

**Stack:** React (Vite) → Vercel · FastAPI (Python, Docker) → Railway / Render / AWS · Supabase Postgres (metadata) · Supabase Storage (files)

```
Student browser ──▶ React (Vercel) ──▶ FastAPI (Docker) ──┬──▶ Supabase Storage  (bucket "notes", private)
                                                          └──▶ Supabase Postgres (notes, ratings)
```

## Features → spec

| Requirement | Where |
|---|---|
| Upload note (title, course, topic, uploader, file) | `POST /api/notes` · Upload page |
| Browse by course, search by title/topic | `GET /api/notes?course=&q=&sort=` · Browse + Courses pages |
| Download + count downloads | `GET /api/notes/{id}/download` (atomic counter, then redirect to 60s signed URL) |
| Rate 1–5, show average | `POST /api/notes/{id}/ratings` (one rating per visitor, re-rating updates it) |
| Admin removes a note | `POST /api/admin/login` → `DELETE /api/admin/notes/{id}` · Admin page |
| Popular notes | Popular page (most downloaded / top rated) |
| File type + size limit | `backend/app/validation.py` — whitelist + magic-byte check + 10 MB cap (also enforced on the bucket) |
| Files separate from metadata | Files in Supabase Storage, metadata in Postgres |
| Sharing rights | Upload requires the "I created this / have permission" checkbox (enforced server-side) |
| Data survives restart | All state lives in Supabase, containers are stateless |

## Project structure

```
backend/
  app/main.py        routes / request handling
  app/notes.py       search, rating, download, moderation logic (Supabase)
  app/validation.py  file type & size validation
  app/auth.py        admin password → signed token
  app/config.py      env settings
  Dockerfile
supabase/schema.sql  tables, views, download-counter function, bucket
frontend/
  src/pages/         Browse, Upload, Popular, Courses, NoteDetail, Admin
  src/components/    Layout (header, side tabs, rules), NoteCard, Stars, Icons
  Dockerfile, nginx.conf, vercel.json
docker-compose.yml
```

## 1. Supabase setup

1. Create a project at supabase.com.
2. **SQL Editor** → paste and run [`supabase/schema.sql`](supabase/schema.sql). This creates the tables, views, the `increment_downloads` function and the private `notes` bucket.
3. **Project Settings → API**: copy the Project URL and the `service_role` key (backend only — never put it in the frontend).

## 2. Run locally

### With Docker
```bash
cp backend/.env.example backend/.env   # fill in Supabase values, ADMIN_PASSWORD, SECRET_KEY
docker compose up --build
```
Frontend → http://localhost:8080 · API → http://localhost:8000/docs

### Without Docker
```bash
# backend (conda env "backend")
conda activate backend
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload            # http://localhost:8000

# frontend
cd frontend
cp .env.example .env                     # VITE_API_URL=http://localhost:8000
npm install
npm run dev                              # http://localhost:5173
```

## 3. Deploy

### Backend (Docker) — pick one
- **Railway:** New Project → Deploy from GitHub repo → set *Root Directory* to `backend` (Railway detects the Dockerfile). Add the env vars from `backend/.env.example`. Railway injects `PORT` automatically.
- **Render:** New → Blueprint and select this repo (uses `render.yaml`), or New → Web Service → Docker, root dir `backend`. Health check: `/api/health`.
- **AWS (EC2):** install Docker, then
  `docker build -t notes-api ./backend && docker run -d -p 80:8000 --env-file backend/.env --restart unless-stopped notes-api`

Set `ALLOWED_ORIGINS` to include your Vercel URL, e.g. `https://notes-hub.vercel.app`.

### Frontend — Vercel
New Project → import repo → *Root Directory* `frontend` → framework *Vite*.
Environment variable: `VITE_API_URL=https://<your-backend-url>` → Deploy.
`vercel.json` rewrites all routes to `index.html` so deep links work.

## Environment variables (backend)

| Name | Description |
|---|---|
| `SUPABASE_URL` | Project URL |
| `SUPABASE_SERVICE_KEY` | service_role key (server only) |
| `SUPABASE_BUCKET` | bucket name, default `notes` |
| `ADMIN_PASSWORD` | password for the Admin page |
| `SECRET_KEY` | long random string used to sign admin tokens |
| `ALLOWED_ORIGINS` | comma-separated frontend URLs for CORS |
| `MAX_FILE_MB` | upload limit, default 10 |

## API summary

| Method | Path | Notes |
|---|---|---|
| GET | `/api/health` | health check |
| GET | `/api/stats` | totals: notes, courses, downloads |
| GET | `/api/courses` | courses with note counts |
| GET | `/api/notes` | `q`, `course`, `sort=newest\|popular\|top_rated\|title`, `limit`, `offset` |
| GET | `/api/notes/{id}` | single note with avg rating |
| POST | `/api/notes` | multipart upload |
| GET | `/api/notes/{id}/download` | counts + redirects to signed URL |
| POST | `/api/notes/{id}/ratings` | `{score, rater_id}` |
| POST | `/api/admin/login` | `{password}` → token |
| DELETE | `/api/admin/notes/{id}` | Bearer token required |

Interactive docs: `<backend-url>/docs`

## Team responsibilities (suggested)

1. Upload & file validation — `validation.py`, Upload page
2. Database design — `schema.sql`
3. Browse & search — `list_notes`, Browse/Courses pages
4. Downloads & popularity — `download_url`, Popular page
5. Ratings — `rate_note`, `Stars.jsx`
6. Admin moderation — `auth.py`, Admin page
7. Interface & navigation — `Layout.jsx`, `styles.css`
8. Deployment & README — Dockerfiles, compose, Vercel/Railway/Render
