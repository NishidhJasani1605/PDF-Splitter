from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    app_name: str = "Local PDF Splitter"
    api_v1_prefix: str = "/api/v1"
    cors_origins: list[str] = Field(
        default_factory=lambda: [
            "http://127.0.0.1:5173",
            "http://localhost:5173",
            "http://127.0.0.1:4173",
            "http://localhost:4173",
        ]
    )
    cors_origin_regex: str = r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$"
    storage_root: Path = BASE_DIR / "storage" / "sessions"
    workspace_root: Path = BASE_DIR / "storage" / "workspaces"
    session_ttl_minutes: int = 120
    workspace_ttl_minutes: int = 240
    max_upload_size_mb: int | None = None
    log_level: str = "INFO"
    pdf2docx_multi_processing: bool = True
    pdf2docx_multi_processing_min_pages: int = 8
    pdf2docx_cpu_count: int | None = None
    libreoffice_fallback_enabled: bool = True
    libreoffice_executable: str | None = None
    libreoffice_timeout_seconds: int = 300
    libreoffice_pdf_import_filters: list[str] = Field(
        default_factory=lambda: ["writer_pdf_import", "draw_pdf_import"]
    )

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: str | list[str]) -> list[str]:
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return value

    @field_validator("libreoffice_pdf_import_filters", mode="before")
    @classmethod
    def parse_libreoffice_filters(cls, value: str | list[str]) -> list[str]:
        if isinstance(value, str):
            return [item.strip() for item in value.split(",") if item.strip()]
        return value

    @field_validator("pdf2docx_cpu_count", mode="before")
    @classmethod
    def parse_optional_int(cls, value: str | int | None) -> int | None:
        if value in ("", None):
            return None
        return int(value)

    @property
    def max_upload_size_bytes(self) -> int | None:
        if self.max_upload_size_mb in (None, 0):
            return None
        return self.max_upload_size_mb * 1024 * 1024


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
