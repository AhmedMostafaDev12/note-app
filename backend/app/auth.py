"""Minimal admin auth: password login -> HMAC-signed bearer token with expiry."""
import base64
import hashlib
import hmac
import time

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from .config import Settings, get_settings

bearer = HTTPBearer(auto_error=False)


def _sign(payload: str, secret: str) -> str:
    return hmac.new(secret.encode(), payload.encode(), hashlib.sha256).hexdigest()


def create_token(settings: Settings) -> tuple[str, int]:
    expires = int(time.time()) + settings.admin_token_hours * 3600
    payload = f"admin:{expires}"
    raw = f"{payload}:{_sign(payload, settings.secret_key)}"
    return base64.urlsafe_b64encode(raw.encode()).decode(), expires


def check_password(password: str, settings: Settings) -> bool:
    return hmac.compare_digest(password.encode(), settings.admin_password.encode())


def require_admin(
    creds: HTTPAuthorizationCredentials | None = Depends(bearer),
    settings: Settings = Depends(get_settings),
) -> None:
    if creds is None:
        raise HTTPException(401, "Admin login required")
    try:
        role, expires, sig = base64.urlsafe_b64decode(creds.credentials).decode().split(":")
        payload = f"{role}:{expires}"
        valid = hmac.compare_digest(sig, _sign(payload, settings.secret_key))
        if not valid or role != "admin" or int(expires) < time.time():
            raise ValueError
    except Exception:
        raise HTTPException(401, "Invalid or expired admin token")
