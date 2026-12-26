"""Search, rating, download and moderation logic on top of Supabase (Postgres + Storage)."""
import re
import uuid
from functools import lru_cache

from fastapi import HTTPException
from supabase import Client, create_client

from .config import get_settings

SORTS = {
    "newest": ("created_at", True),
    "popular": ("downloads", True),
    "top_rated": ("avg_rating", True),
    "title": ("title", False),
}


@lru_cache
def db() -> Client:
    s = get_settings()
    return create_client(s.supabase_url, s.supabase_service_key)


def _bucket():
    return db().storage.from_(get_settings().supabase_bucket)


def _clean_term(term: str) -> str:
    # strip characters that have meaning in PostgREST filter syntax
    return re.sub(r"[,()*%\\:\"']", " ", term).strip()[:80]


# ---------- reads ----------
def list_notes(q: str = "", course: str = "", sort: str = "newest", limit: int = 20, offset: int = 0) -> dict:
    column, desc = SORTS.get(sort, SORTS["newest"])
    query = db().table("notes_with_stats").select("*", count="exact")

    term = _clean_term(q)
    if term:
        query = query.or_(f"title.ilike.*{term}*,topic.ilike.*{term}*")
    if course:
        query = query.ilike("course", _clean_term(course))

    query = query.order(column, desc=desc)
    if column != "created_at":
        query = query.order("created_at", desc=True)
    res = query.range(offset, offset + limit - 1).execute()
    return {"items": res.data, "total": res.count or 0}


def get_note(note_id: uuid.UUID) -> dict:
    res = db().table("notes_with_stats").select("*").eq("note_id", str(note_id)).limit(1).execute()
    if not res.data:
        raise HTTPException(404, "Note not found")
    return res.data[0]


def list_courses() -> list[dict]:
    return db().table("course_stats").select("*").execute().data


def platform_stats() -> dict:
    data = db().table("platform_stats").select("*").execute().data
    return data[0] if data else {"notes": 0, "courses": 0, "downloads": 0, "ratings": 0}


# ---------- writes ----------
def create_note(meta: dict, file_name: str, ext: str, content_type: str, data: bytes) -> dict:
    note_id = uuid.uuid4()
    storage_path = f"{note_id}{ext}"

    _bucket().upload(storage_path, data, {"content-type": content_type, "upsert": "false"})
    try:
        db().table("notes").insert({
            **meta,
            "note_id": str(note_id),
            "file_name": file_name,
            "storage_path": storage_path,
            "file_type": ext.lstrip("."),
            "file_size": len(data),
        }).execute()
    except Exception:
        _bucket().remove([storage_path])  # keep storage and metadata consistent
        raise
    return get_note(note_id)


def download_url(note_id: uuid.UUID) -> str:
    note = get_note(note_id)
    db().rpc("increment_downloads", {"p_note_id": str(note_id)}).execute()
    signed = _bucket().create_signed_url(
        note["storage_path"],
        get_settings().signed_url_seconds,
        {"download": note["file_name"]},
    )
    url = signed.get("signedURL") or signed.get("signedUrl")
    if not url:
        raise HTTPException(502, "Could not create download link")
    return url


def rate_note(note_id: uuid.UUID, score: int, rater_id: str) -> dict:
    get_note(note_id)  # 404 if missing
    db().table("ratings").upsert(
        {"note_id": str(note_id), "score": score, "rater_id": rater_id},
        on_conflict="note_id,rater_id",
    ).execute()
    return get_note(note_id)


def delete_note(note_id: uuid.UUID) -> None:
    note = get_note(note_id)
    db().table("notes").delete().eq("note_id", str(note_id)).execute()  # ratings cascade
    _bucket().remove([note["storage_path"]])
