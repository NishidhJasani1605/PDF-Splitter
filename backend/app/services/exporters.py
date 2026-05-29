from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

from app.core.config import Settings
from app.schemas.document import (
    CapabilitiesResponse,
    ConversionEngine,
    ConversionEngineRole,
    ConversionEngineStatus,
    ConversionStrategy,
    ExportCapability,
    ExportMode,
)
from app.services.docx_conversion import DocxConversionService
from app.services.pdf_splitter import PDFSplitterService


@dataclass(slots=True)
class ExportExecution:
    output_path: Path
    conversion_strategy: ConversionStrategy
    conversion_engine: ConversionEngine | None = None
    fallback_used: bool = False


class DocumentExportService:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.pdf_splitter = PDFSplitterService()
        self.docx_conversion = DocxConversionService(settings)

    def initialize(self) -> None:
        self.docx_conversion.initialize()

    def get_capabilities(self) -> CapabilitiesResponse:
        pdf2docx_status, libreoffice_status = self.docx_conversion.get_engine_statuses()
        docx_export_available = self.docx_conversion.is_export_available(pdf2docx_status)

        notes = [
            "Perfect editable fidelity is not possible for every PDF because PDF and DOCX store layout very differently.",
            "This platform maximizes editable layout preservation with pdf2docx first and retries with LibreOffice when a fallback engine is available.",
            "Text-based PDFs usually convert best. Scanned pages, heavy vector art, rotated text, and rare fonts may still need cleanup in Microsoft Word.",
        ]
        if not pdf2docx_status.available:
            notes.append(
                "pdf2docx is not ready in the backend environment, so DOCX export will rely on LibreOffice fallback if that engine is available."
            )
        if self.settings.libreoffice_fallback_enabled and not libreoffice_status.available:
            notes.append(
                "LibreOffice fallback is not available, so unsupported PDFs may fail instead of being retried with a secondary engine."
            )

        return CapabilitiesResponse(
            docx_export_available=docx_export_available,
            conversion_engines=[
                ConversionEngineStatus(
                    engine=ConversionEngine.PDF2DOCX,
                    label="pdf2docx",
                    role=ConversionEngineRole.PRIMARY,
                    available=pdf2docx_status.available,
                    version=pdf2docx_status.version,
                    details=pdf2docx_status.details,
                ),
                ConversionEngineStatus(
                    engine=ConversionEngine.LIBREOFFICE,
                    label="LibreOffice headless",
                    role=ConversionEngineRole.FALLBACK,
                    available=self.settings.libreoffice_fallback_enabled and libreoffice_status.available,
                    executable=str(libreoffice_status.executable) if libreoffice_status.executable else None,
                    version=libreoffice_status.version,
                    details=(
                        libreoffice_status.checked_locations
                        if self.settings.libreoffice_fallback_enabled and not libreoffice_status.available
                        else (
                            []
                            if self.settings.libreoffice_fallback_enabled
                            else ["LibreOffice fallback is disabled by configuration."]
                        )
                    ),
                ),
            ],
            export_modes=[
                ExportCapability(
                    export_mode=ExportMode.PDF,
                    label="PDF",
                    description="Lossless page-range PDF generated with PyMuPDF insert_pdf.",
                    available=True,
                ),
                ExportCapability(
                    export_mode=ExportMode.DOCX_HIGH_FIDELITY_EDITABLE,
                    label="DOCX High Fidelity Editable",
                    description="Editable Word output with pdf2docx as the primary engine and automatic LibreOffice fallback for difficult files.",
                    available=docx_export_available,
                    requirement="Install pdf2docx and optionally LibreOffice headless for fallback resilience.",
                ),
            ],
            notes=notes,
        )

    def export(
        self,
        source_pdf: Path,
        output_path: Path,
        start_page: int,
        end_page: int,
        export_mode: ExportMode,
        document_title: str,
    ) -> ExportExecution:
        del document_title

        if export_mode == ExportMode.PDF:
            self.pdf_splitter.split_lossless(source_pdf, output_path, start_page, end_page)
            return ExportExecution(
                output_path=output_path,
                conversion_strategy=ConversionStrategy.LOSSLESS_PDF,
            )

        conversion = self.docx_conversion.convert(
            source_pdf=source_pdf,
            output_path=output_path,
            start_page=start_page,
            end_page=end_page,
        )
        return ExportExecution(
            output_path=conversion.output_path,
            conversion_strategy=conversion.conversion_strategy,
            conversion_engine=conversion.conversion_engine,
            fallback_used=conversion.fallback_used,
        )

    def count_pages(self, source_path: Path) -> int:
        return self.pdf_splitter.count_pages(source_path)
