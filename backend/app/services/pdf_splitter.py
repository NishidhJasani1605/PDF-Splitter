from __future__ import annotations

from pathlib import Path

import fitz

from app.core.exceptions import AppException


class PDFSplitterService:
    @staticmethod
    def count_pages(source_path: Path) -> int:
        try:
            with fitz.open(source_path) as source_document:
                return source_document.page_count
        except Exception as exc:  # pragma: no cover - PyMuPDF error shapes vary
            raise AppException(400, "The uploaded file is not a readable PDF.") from exc

    @staticmethod
    def split_lossless(source_path: Path, output_path: Path, start_page: int, end_page: int) -> None:
        try:
            with fitz.open(source_path) as source_document, fitz.open() as target_document:
                target_document.insert_pdf(
                    source_document,
                    from_page=start_page - 1,
                    to_page=end_page - 1,
                )
                target_document.save(output_path)
        except Exception as exc:  # pragma: no cover - PyMuPDF error shapes vary
            raise AppException(500, "Unable to generate the requested PDF split.") from exc
