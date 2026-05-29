from __future__ import annotations

import re
from pathlib import Path
from typing import BinaryIO

from fastapi import status

from app.core.exceptions import AppException
from app.schemas.document import ExportMode


def sanitize_filename_stem(filename: str) -> str:
    stem = Path(filename).stem
    normalized = re.sub(r"[^A-Za-z0-9._-]+", "-", stem).strip("-_.")
    return normalized or "document"


def build_output_filename(
    original_filename: str,
    start_page: int,
    end_page: int,
    export_mode: ExportMode,
) -> str:
    safe_stem = sanitize_filename_stem(original_filename)
    suffix = {
        ExportMode.PDF: "",
        ExportMode.DOCX_HIGH_FIDELITY_EDITABLE: "_high-fidelity-editable",
    }[export_mode]
    extension = {
        ExportMode.PDF: "pdf",
        ExportMode.DOCX_HIGH_FIDELITY_EDITABLE: "docx",
    }[export_mode]
    return f"{safe_stem}_pages_{start_page}-{end_page}{suffix}.{extension}"


def copy_stream_to_path(
    source_stream: BinaryIO,
    destination: Path,
    max_bytes: int | None,
    *,
    chunk_size: int = 1024 * 1024,
) -> int:
    if hasattr(source_stream, "seek"):
        source_stream.seek(0)

    bytes_written = 0
    with destination.open("wb") as target_stream:
        while True:
            chunk = source_stream.read(chunk_size)
            if not chunk:
                break

            bytes_written += len(chunk)
            if max_bytes is not None and bytes_written > max_bytes:
                target_stream.close()
                destination.unlink(missing_ok=True)
                raise AppException(
                    status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                    f"Upload exceeds the {max_bytes // (1024 * 1024)} MB limit.",
                )

            target_stream.write(chunk)

    return bytes_written


def guess_media_type(extension: str) -> str:
    lowered = Path(extension).suffix.lower().strip(".") or extension.lower().strip(".")
    if lowered == "pdf":
        return "application/pdf"
    if lowered == "docx":
        return "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    return "application/octet-stream"
