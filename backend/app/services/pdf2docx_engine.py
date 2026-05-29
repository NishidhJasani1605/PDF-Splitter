from __future__ import annotations

from dataclasses import dataclass, field
from importlib import import_module
from importlib.metadata import PackageNotFoundError, version
from pathlib import Path

from app.core.config import Settings
from app.core.exceptions import AppException


@dataclass(slots=True)
class PDF2DOCXStatus:
    available: bool
    version: str | None = None
    details: list[str] = field(default_factory=list)


class PDF2DOCXService:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    def probe(self) -> PDF2DOCXStatus:
        try:
            package_version = version("pdf2docx")
        except PackageNotFoundError:
            return PDF2DOCXStatus(
                available=False,
                details=["Install the pdf2docx package in the backend Python environment."],
            )

        try:
            module = import_module("pdf2docx")
            if not hasattr(module, "Converter"):
                return PDF2DOCXStatus(
                    available=False,
                    version=package_version,
                    details=["The installed pdf2docx package does not expose Converter."],
                )
        except Exception as exc:  # pragma: no cover - import errors vary by environment
            return PDF2DOCXStatus(
                available=False,
                version=package_version,
                details=[f"pdf2docx import failed: {exc}"],
            )

        return PDF2DOCXStatus(available=True, version=package_version)

    def convert_pdf_to_docx(self, source_pdf: Path, output_path: Path, page_count: int) -> None:
        if page_count < 1:
            raise AppException(400, "At least one PDF page is required for DOCX conversion.")

        try:
            module = import_module("pdf2docx")
            converter_class = getattr(module, "Converter")
        except Exception as exc:  # pragma: no cover - import errors vary by environment
            raise AppException(
                503,
                "The pdf2docx conversion engine is not available in this Python environment.",
                details={"error": str(exc)},
            ) from exc

        output_path.parent.mkdir(parents=True, exist_ok=True)
        output_path.unlink(missing_ok=True)

        converter = None
        try:
            converter = converter_class(str(source_pdf))
            kwargs: dict[str, int | bool] = {}
            if self._should_enable_multiprocessing(page_count):
                kwargs["multi_processing"] = True
                if self.settings.pdf2docx_cpu_count:
                    kwargs["cpu_count"] = self.settings.pdf2docx_cpu_count

            converter.convert(
                str(output_path),
                start=0,
                end=page_count,
                **kwargs,
            )
        except AppException:
            raise
        except Exception as exc:  # pragma: no cover - pdf2docx exception shapes vary
            raise AppException(
                502,
                "pdf2docx could not convert the selected PDF pages into an editable DOCX.",
                details={"error": str(exc)},
            ) from exc
        finally:
            if converter is not None:
                try:
                    converter.close()
                except Exception:
                    pass

    def _should_enable_multiprocessing(self, page_count: int) -> bool:
        return (
            self.settings.pdf2docx_multi_processing
            and page_count >= self.settings.pdf2docx_multi_processing_min_pages
        )
