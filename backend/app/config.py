from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    supabase_url: str
    supabase_service_key: str
    supabase_bucket: str = "notes"

    admin_password: str
    secret_key: str  # used to sign admin tokens
    admin_token_hours: int = 8

    # comma-separated list, e.g. "http://localhost:5173,https://notes.vercel.app"
    allowed_origins: str = "http://localhost:5173,http://localhost:8080"
    # also accept the Vercel production URL and its preview deployments
    allowed_origin_regex: str = r"https://note-app[a-z0-9-]*\.vercel\.app"

    max_file_mb: int = 10
    signed_url_seconds: int = 60

    @property
    def origins(self) -> list[str]:
        return [o.strip().rstrip("/") for o in self.allowed_origins.split(",") if o.strip()]

    @property
    def max_file_bytes(self) -> int:
        return self.max_file_mb * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    return Settings()
