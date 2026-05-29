from __future__ import annotations

from pathlib import Path
from zipfile import BadZipFile, ZipFile

from app.core.exceptions import AppException


class DocxValidationService:
    @staticmethod
    def ensure_valid_docx(path: Path) -> None:
        if not path.exists():
            raise AppException(500, "The conversion did not produce a DOCX file.")

        if path.stat().st_size <= 0:
            raise AppException(500, "The conversion produced an empty DOCX file.")

        try:
            with ZipFile(path) as archive:
                entries = set(archive.namelist())
        except BadZipFile as exc:
            raise AppException(500, "The conversion produced an unreadable DOCX package.") from exc

        required_entries = {"[Content_Types].xml", "word/document.xml"}
        if not required_entries.issubset(entries):
            raise AppException(
                500,
                "The conversion output is not a complete editable DOCX document.",
            )
