"""Upload validation: extension whitelist, size limit and magic-byte sniffing."""
import re
from pathlib import Path

from fastapi import HTTPException

# extension -> (content type, magic-byte prefixes or None for text)
ALLOWED_TYPES: dict[str, tuple[str, tuple[bytes, ...] | None]] = {
    ".pdf": ("application/pdf", (b"%PDF",)),
    ".docx": ("application/vnd.openxmlformats-officedocument.wordprocessingml.document", (b"PK\x03\x04",)),
    ".pptx": ("application/vnd.openxmlformats-officedocument.presentationml.presentation", (b"PK\x03\x04",)),
    ".png": ("image/png", (b"\x89PNG\r\n\x1a\n",)),
    ".jpg": ("image/jpeg", (b"\xff\xd8\xff",)),
    ".jpeg": ("image/jpeg", (b"\xff\xd8\xff",)),
    ".txt": ("text/plain; charset=utf-8", None),
    ".md": ("text/markdown; charset=utf-8", None),
}


def safe_filename(name: str) -> str:
    stem = Path(name).stem
    ext = Path(name).suffix.lower()
    stem = re.sub(r"[^A-Za-z0-9._-]+", "_", stem).strip("._") or "note"
    return f"{stem[:80]}{ext}"


def validate_file(filename: str, data: bytes, max_bytes: int) -> tuple[str, str]:
    """Return (extension, content_type) or raise 400/413."""
    ext = Path(filename or "").suffix.lower()
    if ext not in ALLOWED_TYPES:
        allowed = ", ".join(sorted(ALLOWED_TYPES))
        raise HTTPException(400, f"File type not allowed. Allowed: {allowed}")
    if not data:
        raise HTTPException(400, "File is empty")
    if len(data) > max_bytes:
        raise HTTPException(413, f"File too large. Max {max_bytes // (1024 * 1024)} MB")

    content_type, magic = ALLOWED_TYPES[ext]
    if magic is None:
        try:
            data.decode("utf-8")
        except UnicodeDecodeError:
            raise HTTPException(400, "Text files must be UTF-8 encoded")
    elif not any(data.startswith(m) for m in magic):
        raise HTTPException(400, f"File content does not match the {ext} format")
    return ext, content_type
