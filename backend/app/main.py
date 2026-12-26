"""Student Notes Hub API — pages and request handling."""
import uuid
from typing import Literal

from fastapi import Depends, FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, Field

from . import notes
from .auth import check_password, create_token, require_admin
from .config import get_settings
from .validation import ALLOWED_TYPES, safe_filename, validate_file

settings = get_settings()
app = FastAPI(title="Student Notes Hub API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.origins,
    allow_origin_regex=settings.allowed_origin_regex or None,
    allow_methods=["*"],
    allow_headers=["*"],
)


class RatingIn(BaseModel):
    score: int = Field(ge=1, le=5)
    rater_id: str = Field(min_length=8, max_length=64)


class LoginIn(BaseModel):
    password: str


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/config")
def public_config():
    return {"allowed_types": sorted(ALLOWED_TYPES), "max_file_mb": settings.max_file_mb}


@app.get("/api/stats")
def stats():
    return notes.platform_stats()


@app.get("/api/courses")
def courses():
    return notes.list_courses()


@app.get("/api/notes")
def list_notes(
    q: str = "",
    course: str = "",
    sort: Literal["newest", "popular", "top_rated", "title"] = "newest",
    limit: int = Query(20, ge=1, le=50),
    offset: int = Query(0, ge=0),
):
    return notes.list_notes(q=q, course=course, sort=sort, limit=limit, offset=offset)


@app.get("/api/notes/{note_id}")
def get_note(note_id: uuid.UUID):
    return notes.get_note(note_id)


@app.post("/api/notes", status_code=201)
async def upload_note(
    title: str = Form(..., min_length=3, max_length=120),
    course: str = Form(..., min_length=2, max_length=80),
    topic: str = Form(..., min_length=2, max_length=80),
    uploader: str = Form(..., min_length=2, max_length=60),
    description: str = Form("", max_length=500),
    rights_confirmed: bool = Form(...),
    file: UploadFile = File(...),
):
    if not rights_confirmed:
        raise HTTPException(400, "You must confirm you created this material or have permission to share it")

    # read one byte past the limit so oversized files are rejected without buffering them fully
    data = await file.read(settings.max_file_bytes + 1)
    ext, content_type = validate_file(file.filename or "", data, settings.max_file_bytes)

    meta = {
        "title": title.strip(),
        "course": " ".join(course.split()),
        "topic": topic.strip(),
        "uploader": uploader.strip(),
        "description": description.strip(),
    }
    return notes.create_note(meta, safe_filename(file.filename), ext, content_type, data)


@app.get("/api/notes/{note_id}/download")
def download(note_id: uuid.UUID):
    """Counts the download, then redirects to a short-lived signed URL in Supabase Storage."""
    return RedirectResponse(notes.download_url(note_id), status_code=302)


@app.post("/api/notes/{note_id}/ratings")
def rate(note_id: uuid.UUID, body: RatingIn):
    return notes.rate_note(note_id, body.score, body.rater_id)


@app.post("/api/admin/login")
def admin_login(body: LoginIn):
    if not check_password(body.password, settings):
        raise HTTPException(401, "Wrong password")
    token, expires = create_token(settings)
    return {"token": token, "expires": expires}


@app.delete("/api/admin/notes/{note_id}", status_code=204, dependencies=[Depends(require_admin)])
def admin_delete(note_id: uuid.UUID):
    notes.delete_note(note_id)
