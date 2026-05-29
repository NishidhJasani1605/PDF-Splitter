from __future__ import annotations

import shutil
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from app.core.config import Settings
from app.core.exceptions import AppException
from app.schemas.document import ConversionEngine, ConversionStrategy
from app.services.docx_validation import DocxValidationService
from app.services.libreoffice import LibreOfficeService, LibreOfficeStatus
from app.services.pdf2docx_engine import PDF2DOCXService, PDF2DOCXStatus
from app.services.pdf_splitter import PDFSplitterService
from app.services.temp_artifacts import TemporaryArtifactManager


@dataclass(slots=True)
class ConversionAttempt:
    engine: str
    available: bool
    success: bool
    message: str
    details: Any | None = None


@dataclass(slots=True)
class DocxConversionExecution:
    output_path: Path
    conversion_strategy: ConversionStrategy
    conversion_engine: ConversionEngine
    fallback_used: bool


class DocxConversionService:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.pdf_splitter = PDFSplitterService()
        self.temp_artifacts = TemporaryArtifactManager(settings)
        self.pdf2docx = PDF2DOCXService(settings)
        self.libreoffice = LibreOfficeService(settings)
        self.validator = DocxValidationService()

    def initialize(self) -> None:
        self.temp_artifacts.ensure_storage()
        self.temp_artifacts.cleanup_stale_workspaces()

    def get_engine_statuses(self) -> tuple[PDF2DOCXStatus, LibreOfficeStatus]:
        return self.pdf2docx.probe(), self.libreoffice.probe()

    def is_export_available(self, pdf2docx_status: PDF2DOCXStatus | None = None) -> bool:
        primary_status = pdf2docx_status or self.pdf2docx.probe()
        if primary_status.available:
            return True

        if not self.settings.libreoffice_fallback_enabled:
            return False

        return self.libreoffice.probe().available

    def convert(
        self,
        source_pdf: Path,
        output_path: Path,
        start_page: int,
        end_page: int,
    ) -> DocxConversionExecution:
        self.temp_artifacts.cleanup_stale_workspaces()

        with self.temp_artifacts.workspace("docx-conversion") as workspace:
            split_pdf = workspace / "split-range.pdf"
            self.pdf_splitter.split_lossless(source_pdf, split_pdf, start_page, end_page)
            page_count = end_page - start_page + 1
            attempts: list[ConversionAttempt] = []

            pdf2docx_status = self.pdf2docx.probe()
            if pdf2docx_status.available:
                try:
                    return self._convert_with_pdf2docx(split_pdf, output_path, workspace, page_count)
                except Exception as exc:
                    attempts.append(self._build_failure_attempt(ConversionEngine.PDF2DOCX.value, exc))
            else:
                attempts.append(
                    ConversionAttempt(
                        engine=ConversionEngine.PDF2DOCX.value,
                        available=False,
                        success=False,
                        message="pdf2docx is not available in the backend environment.",
                        details=pdf2docx_status.details,
                    )
                )

            libreoffice_status = self.libreoffice.probe()
            if not self.settings.libreoffice_fallback_enabled:
                attempts.append(
                    ConversionAttempt(
                        engine=ConversionEngine.LIBREOFFICE.value,
                        available=False,
                        success=False,
                        message="LibreOffice fallback is disabled by configuration.",
                    )
                )
            elif libreoffice_status.available:
                try:
                    return self._convert_with_libreoffice(split_pdf, output_path, workspace)
                except Exception as exc:
                    attempts.append(self._build_failure_attempt(ConversionEngine.LIBREOFFICE.value, exc))
            else:
                attempts.append(
                    ConversionAttempt(
                        engine=ConversionEngine.LIBREOFFICE.value,
                        available=False,
                        success=False,
                        message="LibreOffice fallback is not available on this machine.",
                        details={"checked_locations": libreoffice_status.checked_locations},
                    )
                )

        if not self.is_export_available(pdf2docx_status):
            raise AppException(
                503,
                "DOCX High Fidelity Editable export is unavailable because no conversion engine is ready.",
                details={"attempts": [self._attempt_to_payload(attempt) for attempt in attempts]},
            )

        raise AppException(
            502,
            "The selected PDF pages could not be converted into a high-fidelity editable DOCX.",
            details={"attempts": [self._attempt_to_payload(attempt) for attempt in attempts]},
        )

    def _convert_with_pdf2docx(
        self,
        split_pdf: Path,
        output_path: Path,
        workspace: Path,
        page_count: int,
    ) -> DocxConversionExecution:
        candidate_output = workspace / "pdf2docx-output.docx"
        self.pdf2docx.convert_pdf_to_docx(split_pdf, candidate_output, page_count)
        self.validator.ensure_valid_docx(candidate_output)
        self._publish_output(candidate_output, output_path)
        return DocxConversionExecution(
            output_path=output_path,
            conversion_strategy=ConversionStrategy.HIGH_FIDELITY_EDITABLE_DOCX_PDF2DOCX,
            conversion_engine=ConversionEngine.PDF2DOCX,
            fallback_used=False,
        )

    def _convert_with_libreoffice(
        self,
        split_pdf: Path,
        output_path: Path,
        workspace: Path,
    ) -> DocxConversionExecution:
        candidate_output = workspace / "libreoffice-output.docx"
        self.libreoffice.convert_pdf_to_docx(split_pdf, candidate_output, workspace)
        self.validator.ensure_valid_docx(candidate_output)
        self._publish_output(candidate_output, output_path)
        return DocxConversionExecution(
            output_path=output_path,
            conversion_strategy=ConversionStrategy.HIGH_FIDELITY_EDITABLE_DOCX_LIBREOFFICE_FALLBACK,
            conversion_engine=ConversionEngine.LIBREOFFICE,
            fallback_used=True,
        )

    @staticmethod
    def _publish_output(candidate_output: Path, output_path: Path) -> None:
        output_path.parent.mkdir(parents=True, exist_ok=True)
        output_path.unlink(missing_ok=True)
        shutil.move(str(candidate_output), str(output_path))

    @staticmethod
    def _build_failure_attempt(engine: str, exc: Exception) -> ConversionAttempt:
        if isinstance(exc, AppException):
            return ConversionAttempt(
                engine=engine,
                available=True,
                success=False,
                message=exc.message,
                details=exc.details,
            )

        return ConversionAttempt(
            engine=engine,
            available=True,
            success=False,
            message="Unexpected conversion failure.",
            details={"error": str(exc)},
        )

    @staticmethod
    def _attempt_to_payload(attempt: ConversionAttempt) -> dict[str, Any]:
        return {
            "engine": attempt.engine,
            "available": attempt.available,
            "success": attempt.success,
            "message": attempt.message,
            "details": attempt.details,
        }
