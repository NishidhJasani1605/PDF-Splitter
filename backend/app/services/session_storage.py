from __future__ import annotations

import json
import shutil
from dataclasses import dataclass
from pathlib import Path
from uuid import uuid4

from fastapi import UploadFile, status

from app.core.config import Settings
from app.core.exceptions import AppException
from app.schemas.document import GeneratedFileRecord, SessionMetadata
from app.utils.file_utils import copy_stream_to_path
from app.utils.time_utils import utc_now


@dataclass(slots=True)
class PersistedUpload:
    session_id: str
    source_path: Path
    original_filename: str


class SessionStorage:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.root = settings.storage_root

    def ensure_storage(self) -> None:
        self.root.mkdir(parents=True, exist_ok=True)

    def persist_upload(self, upload_file: UploadFile) -> PersistedUpload:
        session_id = str(uuid4())
        session_dir = self.root / session_id
        generated_dir = session_dir / "generated"
        session_dir.mkdir(parents=True, exist_ok=True)
        generated_dir.mkdir(parents=True, exist_ok=True)

        source_path = session_dir / "source.pdf"
        size_bytes = copy_stream_to_path(
            upload_file.file,
            source_path,
            self.settings.max_upload_size_bytes,
        )
        if size_bytes <= 0:
            self.delete_session(session_id, missing_ok=True)
            raise AppException(status.HTTP_400_BAD_REQUEST, "The uploaded PDF was empty.")

        return PersistedUpload(
            session_id=session_id,
            source_path=source_path,
            original_filename=upload_file.filename or "document.pdf",
        )

    def save_session(self, metadata: SessionMetadata) -> None:
        metadata_path = self._metadata_path(metadata.session_id)
        metadata_path.parent.mkdir(parents=True, exist_ok=True)
        metadata_path.write_text(metadata.model_dump_json(indent=2), encoding="utf-8")

    def load_session(self, session_id: str, *, touch: bool = False) -> SessionMetadata:
        metadata_path = self._metadata_path(session_id)
        if not metadata_path.exists():
            raise AppException(status.HTTP_404_NOT_FOUND, "Session not found.")

        try:
            metadata = SessionMetadata.model_validate_json(metadata_path.read_text(encoding="utf-8"))
        except Exception as exc:
            raise AppException(status.HTTP_500_INTERNAL_SERVER_ERROR, "Session metadata is corrupted.") from exc

        if metadata.expires_at <= utc_now():
            self.delete_session(session_id, missing_ok=True)
            raise AppException(
                status.HTTP_410_GONE,
                "This session expired. Please upload the PDF again.",
            )

        if touch:
            metadata.touch(self.settings.session_ttl_minutes)
            self.save_session(metadata)

        return metadata

    def resolve_generated_file(self, session_id: str, file_id: str) -> tuple[SessionMetadata, GeneratedFileRecord, Path]:
        metadata = self.load_session(session_id, touch=True)
        for generated_file in metadata.generated_files:
            if generated_file.id == file_id:
                file_path = self.generated_dir(session_id) / generated_file.stored_name
                if not file_path.exists():
                    raise AppException(status.HTTP_404_NOT_FOUND, "Generated file no longer exists.")
                return metadata, generated_file, file_path

        raise AppException(status.HTTP_404_NOT_FOUND, "Requested generated file was not found.")

    def generated_dir(self, session_id: str) -> Path:
        return self._session_dir(session_id) / "generated"

    def source_path(self, session_id: str) -> Path:
        return self._session_dir(session_id) / "source.pdf"

    def delete_session(self, session_id: str, *, missing_ok: bool = False) -> None:
        session_dir = self._session_dir(session_id)
        if session_dir.exists():
            shutil.rmtree(session_dir, ignore_errors=True)
            return

        if not missing_ok:
            raise AppException(status.HTTP_404_NOT_FOUND, "Session not found.")

    def cleanup_expired_sessions(self) -> None:
        self.ensure_storage()
        now = utc_now()

        for session_dir in self.root.iterdir():
            if not session_dir.is_dir():
                continue

            metadata_path = session_dir / "metadata.json"
            if not metadata_path.exists():
                shutil.rmtree(session_dir, ignore_errors=True)
                continue

            try:
                metadata = SessionMetadata.model_validate_json(metadata_path.read_text(encoding="utf-8"))
            except Exception:
                shutil.rmtree(session_dir, ignore_errors=True)
                continue

            if metadata.expires_at <= now:
                shutil.rmtree(session_dir, ignore_errors=True)

    def _session_dir(self, session_id: str) -> Path:
        return self.root / session_id

    def _metadata_path(self, session_id: str) -> Path:
        return self._session_dir(session_id) / "metadata.json"
