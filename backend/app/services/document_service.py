from __future__ import annotations

from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from uuid import uuid4

from fastapi import UploadFile, status

from app.core.config import Settings, get_settings
from app.core.exceptions import AppException
from app.schemas.document import (
    CapabilitiesResponse,
    GeneratedFileRecord,
    GeneratedFileResponse,
    OutputFamily,
    SessionMetadata,
    SessionResponse,
    SplitRequest,
    SplitResponse,
)
from app.schemas.document import ExportMode
from app.services.exporters import DocumentExportService
from app.services.session_storage import PersistedUpload, SessionStorage
from app.utils.file_utils import build_output_filename, guess_media_type
from app.utils.time_utils import utc_now
from app.validators.document_validators import validate_page_bounds, validate_pdf_upload


@dataclass(slots=True)
class DownloadResult:
    path: Path
    filename: str
    media_type: str


class DocumentService:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.storage = SessionStorage(settings)
        self.export_service = DocumentExportService(settings)

    def initialize(self) -> None:
        self.storage.ensure_storage()
        self.storage.cleanup_expired_sessions()
        self.export_service.initialize()

    def get_capabilities(self) -> CapabilitiesResponse:
        return self.export_service.get_capabilities()

    def upload_document(self, upload_file: UploadFile) -> SessionResponse:
        self.storage.cleanup_expired_sessions()
        validate_pdf_upload(upload_file.filename, upload_file.content_type)

        persisted_upload = self.storage.persist_upload(upload_file)
        total_pages = self._count_pages_or_cleanup(persisted_upload)
        if total_pages < 1:
            self.storage.delete_session(persisted_upload.session_id, missing_ok=True)
            raise AppException(status.HTTP_400_BAD_REQUEST, "The uploaded PDF did not contain any pages.")

        now = utc_now()
        metadata = SessionMetadata(
            session_id=persisted_upload.session_id,
            original_filename=persisted_upload.original_filename,
            total_pages=total_pages,
            created_at=now,
            last_accessed_at=now,
            expires_at=now,
        )
        metadata.touch(self.settings.session_ttl_minutes)
        self.storage.save_session(metadata)
        return self._build_session_response(metadata)

    def get_session(self, session_id: str) -> SessionResponse:
        self.storage.cleanup_expired_sessions()
        metadata = self.storage.load_session(session_id, touch=True)
        return self._build_session_response(metadata)

    def split_document(self, session_id: str, payload: SplitRequest) -> SplitResponse:
        self.storage.cleanup_expired_sessions()
        metadata = self.storage.load_session(session_id, touch=True)
        validate_page_bounds(payload.start_page, payload.end_page, metadata.total_pages)

        output_filename = build_output_filename(
            metadata.original_filename,
            payload.start_page,
            payload.end_page,
            payload.export_mode,
        )
        stored_name = f"{uuid4()}_{output_filename}"
        output_path = self.storage.generated_dir(session_id) / stored_name
        source_path = self.storage.source_path(session_id)

        export_execution = self.export_service.export(
            source_pdf=source_path,
            output_path=output_path,
            start_page=payload.start_page,
            end_page=payload.end_page,
            export_mode=payload.export_mode,
            document_title=output_filename.rsplit(".", 1)[0].replace("_", " "),
        )

        generated_file = GeneratedFileRecord(
            id=str(uuid4()),
            stored_name=stored_name,
            filename=output_filename,
            export_mode=payload.export_mode,
            output_family=self._resolve_output_family(payload.export_mode),
            conversion_strategy=export_execution.conversion_strategy,
            conversion_engine=export_execution.conversion_engine,
            fallback_used=export_execution.fallback_used,
            start_page=payload.start_page,
            end_page=payload.end_page,
            size_bytes=output_path.stat().st_size,
            created_at=utc_now(),
        )
        metadata.generated_files.insert(0, generated_file)
        metadata.touch(self.settings.session_ttl_minutes)
        self.storage.save_session(metadata)

        generated_response = self._build_generated_file_response(session_id, generated_file)
        return SplitResponse(
            session_id=session_id,
            expires_at=metadata.expires_at,
            generated_file=generated_response,
            generated_files=[
                self._build_generated_file_response(session_id, item)
                for item in metadata.generated_files
            ],
        )

    def resolve_download(self, session_id: str, file_id: str) -> DownloadResult:
        _, generated_file, file_path = self.storage.resolve_generated_file(session_id, file_id)
        return DownloadResult(
            path=file_path,
            filename=generated_file.filename,
            media_type=guess_media_type(generated_file.filename),
        )

    def delete_session(self, session_id: str) -> None:
        self.storage.delete_session(session_id)

    def _build_session_response(self, metadata: SessionMetadata) -> SessionResponse:
        return SessionResponse(
            session_id=metadata.session_id,
            original_filename=metadata.original_filename,
            total_pages=metadata.total_pages,
            created_at=metadata.created_at,
            expires_at=metadata.expires_at,
            generated_files=[
                self._build_generated_file_response(metadata.session_id, item)
                for item in metadata.generated_files
            ],
        )

    def _build_generated_file_response(
        self,
        session_id: str,
        generated_file: GeneratedFileRecord,
    ) -> GeneratedFileResponse:
        return GeneratedFileResponse(
            id=generated_file.id,
            filename=generated_file.filename,
            export_mode=generated_file.export_mode,
            output_family=generated_file.output_family,
            conversion_strategy=generated_file.conversion_strategy,
            conversion_engine=generated_file.conversion_engine,
            fallback_used=generated_file.fallback_used,
            start_page=generated_file.start_page,
            end_page=generated_file.end_page,
            size_bytes=generated_file.size_bytes,
            created_at=generated_file.created_at,
            download_path=f"downloads/{session_id}/{generated_file.id}",
        )

    def _count_pages_or_cleanup(self, persisted_upload: PersistedUpload) -> int:
        try:
            return self.export_service.count_pages(persisted_upload.source_path)
        except AppException:
            self.storage.delete_session(persisted_upload.session_id, missing_ok=True)
            raise

    @staticmethod
    def _resolve_output_family(export_mode: ExportMode) -> OutputFamily:
        if export_mode == ExportMode.PDF:
            return OutputFamily.PDF
        return OutputFamily.DOCX


@lru_cache(maxsize=1)
def get_document_service() -> DocumentService:
    return DocumentService(get_settings())
