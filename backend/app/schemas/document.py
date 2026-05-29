from __future__ import annotations

from datetime import datetime, timedelta
from enum import Enum

from pydantic import AliasChoices, BaseModel, Field, field_validator, model_validator

from app.utils.time_utils import utc_now


class ExportMode(str, Enum):
    PDF = "pdf"
    DOCX_HIGH_FIDELITY_EDITABLE = "docx_high_fidelity_editable"


class OutputFamily(str, Enum):
    PDF = "pdf"
    DOCX = "docx"


class ConversionStrategy(str, Enum):
    LOSSLESS_PDF = "lossless_pdf"
    HIGH_FIDELITY_EDITABLE_DOCX_PDF2DOCX = "high_fidelity_editable_docx_pdf2docx"
    HIGH_FIDELITY_EDITABLE_DOCX_LIBREOFFICE_FALLBACK = (
        "high_fidelity_editable_docx_libreoffice_fallback"
    )


class ConversionEngine(str, Enum):
    PDF2DOCX = "pdf2docx"
    LIBREOFFICE = "libreoffice"


class ConversionEngineRole(str, Enum):
    PRIMARY = "primary"
    FALLBACK = "fallback"


class SplitRequest(BaseModel):
    start_page: int = Field(..., ge=1)
    end_page: int = Field(..., ge=1)
    export_mode: ExportMode = Field(
        validation_alias=AliasChoices("export_mode", "export_format")
    )

    @field_validator("export_mode", mode="before")
    @classmethod
    def normalize_legacy_export_mode(cls, value: str | ExportMode) -> str | ExportMode:
        legacy_map = {
            "docx_editable": ExportMode.DOCX_HIGH_FIDELITY_EDITABLE,
        }
        return legacy_map.get(value, value)

    @model_validator(mode="after")
    def validate_page_range(self) -> "SplitRequest":
        if self.end_page < self.start_page:
            raise ValueError("End page must be greater than or equal to start page.")
        return self


class GeneratedFileRecord(BaseModel):
    id: str
    stored_name: str
    filename: str
    export_mode: ExportMode
    output_family: OutputFamily
    conversion_strategy: ConversionStrategy
    conversion_engine: ConversionEngine | None = None
    fallback_used: bool = False
    start_page: int
    end_page: int
    size_bytes: int
    created_at: datetime


class GeneratedFileResponse(BaseModel):
    id: str
    filename: str
    export_mode: ExportMode
    output_family: OutputFamily
    conversion_strategy: ConversionStrategy
    conversion_engine: ConversionEngine | None = None
    fallback_used: bool = False
    start_page: int
    end_page: int
    size_bytes: int
    created_at: datetime
    download_path: str


class ExportCapability(BaseModel):
    export_mode: ExportMode
    label: str
    description: str
    available: bool
    requirement: str | None = None


class ConversionEngineStatus(BaseModel):
    engine: ConversionEngine
    label: str
    role: ConversionEngineRole
    available: bool
    version: str | None = None
    executable: str | None = None
    details: list[str] = Field(default_factory=list)


class CapabilitiesResponse(BaseModel):
    docx_export_available: bool
    conversion_engines: list[ConversionEngineStatus]
    export_modes: list[ExportCapability]
    notes: list[str] = Field(default_factory=list)


class SessionMetadata(BaseModel):
    session_id: str
    original_filename: str
    total_pages: int
    created_at: datetime
    last_accessed_at: datetime
    expires_at: datetime
    generated_files: list[GeneratedFileRecord] = Field(default_factory=list)

    def touch(self, ttl_minutes: int) -> None:
        now = utc_now()
        self.last_accessed_at = now
        self.expires_at = now + timedelta(minutes=ttl_minutes)


class SessionResponse(BaseModel):
    session_id: str
    original_filename: str
    total_pages: int
    created_at: datetime
    expires_at: datetime
    generated_files: list[GeneratedFileResponse]


class SplitResponse(BaseModel):
    session_id: str
    expires_at: datetime
    generated_file: GeneratedFileResponse
    generated_files: list[GeneratedFileResponse]


class HealthResponse(BaseModel):
    status: str
    timestamp: datetime
