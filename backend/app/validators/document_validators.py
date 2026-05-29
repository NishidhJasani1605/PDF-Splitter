from __future__ import annotations

from pathlib import Path

from fastapi import status

from app.core.exceptions import AppException


ALLOWED_PDF_CONTENT_TYPES = {"application/pdf", "application/x-pdf", "application/octet-stream"}


def validate_pdf_upload(filename: str | None, content_type: str | None) -> None:
    if not filename:
        raise AppException(status.HTTP_400_BAD_REQUEST, "A PDF file is required.")

    if Path(filename).suffix.lower() != ".pdf":
        raise AppException(status.HTTP_400_BAD_REQUEST, "Only PDF uploads are supported.")

    if content_type and content_type.lower() not in ALLOWED_PDF_CONTENT_TYPES:
        raise AppException(status.HTTP_400_BAD_REQUEST, "The uploaded file must be a PDF.")


def validate_page_bounds(start_page: int, end_page: int, total_pages: int) -> None:
    if start_page < 1 or end_page < 1:
        raise AppException(status.HTTP_400_BAD_REQUEST, "Page numbers must start at 1.")

    if end_page < start_page:
        raise AppException(
            status.HTTP_400_BAD_REQUEST,
            "End page must be greater than or equal to the start page.",
        )

    if start_page > total_pages or end_page > total_pages:
        raise AppException(
            status.HTTP_400_BAD_REQUEST,
            f"Selected page range must stay within 1 and {total_pages}.",
        )
