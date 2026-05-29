from __future__ import annotations

import logging
import shutil
import subprocess
from dataclasses import dataclass
from pathlib import Path
from zipfile import BadZipFile, ZipFile

from app.core.config import Settings
from app.core.exceptions import AppException

logger = logging.getLogger(__name__)


def _as_file_uri(path: Path) -> str:
    return path.resolve().as_uri()


@dataclass(slots=True)
class LibreOfficeStatus:
    available: bool
    executable: Path | None
    checked_locations: list[str]
    version: str | None = None


class LibreOfficeService:
    WINDOWS_CANDIDATES = (
        Path("C:/Program Files/LibreOffice/program/soffice.com"),
        Path("C:/Program Files/LibreOffice/program/soffice.exe"),
        Path("C:/Program Files (x86)/LibreOffice/program/soffice.com"),
        Path("C:/Program Files (x86)/LibreOffice/program/soffice.exe"),
    )

    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    def probe(self) -> LibreOfficeStatus:
        checked_locations: list[str] = []

        if self.settings.libreoffice_executable:
            configured_path = Path(self.settings.libreoffice_executable)
            checked_locations.append(str(configured_path))
            if configured_path.exists():
                return LibreOfficeStatus(True, configured_path, checked_locations)

        for executable_name in ("soffice.com", "soffice.exe"):
            discovered = shutil.which(executable_name)
            if discovered:
                checked_locations.append(discovered)
                return LibreOfficeStatus(True, Path(discovered), checked_locations)
            checked_locations.append(executable_name)

        for candidate in self.WINDOWS_CANDIDATES:
            checked_locations.append(str(candidate))
            if candidate.exists():
                return LibreOfficeStatus(True, candidate, checked_locations)

        return LibreOfficeStatus(False, None, checked_locations)

    def convert_pdf_to_docx(self, source_pdf: Path, output_path: Path, workspace: Path) -> None:
        status = self.probe()
        if not status.available or not status.executable:
            raise AppException(
                503,
                "LibreOffice fallback requires a working headless LibreOffice installation.",
                details={"checked_locations": status.checked_locations},
            )

        office_profile = workspace / "libreoffice-profile"
        office_profile.mkdir(parents=True, exist_ok=True)
        output_dir = workspace / "converted"
        output_dir.mkdir(parents=True, exist_ok=True)
        command_base = [
            str(status.executable),
            "--headless",
            "--nologo",
            "--nodefault",
            "--nolockcheck",
            f"-env:UserInstallation={_as_file_uri(office_profile)}",
            "--convert-to",
            "docx",
            "--outdir",
            str(output_dir),
        ]

        attempted_filters = [*self.settings.libreoffice_pdf_import_filters, ""]
        expected_output = output_dir / f"{source_pdf.stem}.docx"
        expected_output.unlink(missing_ok=True)

        last_error: dict[str, str] | None = None
        for import_filter in attempted_filters:
            command = [*command_base]
            if import_filter:
                command.extend([f"--infilter={import_filter}"])
            command.append(str(source_pdf))

            logger.info(
                "Running LibreOffice conversion",
                extra={"command": command, "source_pdf": str(source_pdf)},
            )
            result = subprocess.run(
                command,
                capture_output=True,
                text=True,
                timeout=self.settings.libreoffice_timeout_seconds,
                check=False,
            )

            if expected_output.exists() and self._is_valid_docx(expected_output):
                output_path.parent.mkdir(parents=True, exist_ok=True)
                output_path.unlink(missing_ok=True)
                expected_output.replace(output_path)
                return

            last_error = {
                "stdout": result.stdout.strip(),
                "stderr": result.stderr.strip(),
                "returncode": str(result.returncode),
                "filter": import_filter or "<auto>",
            }
            expected_output.unlink(missing_ok=True)

        raise AppException(
            502,
            "LibreOffice could not produce a fallback editable DOCX for the selected PDF pages.",
            details=last_error,
        )

    @staticmethod
    def _is_valid_docx(path: Path) -> bool:
        if not path.exists() or path.stat().st_size == 0:
            return False

        try:
            with ZipFile(path) as archive:
                return "[Content_Types].xml" in archive.namelist()
        except BadZipFile:
            return False
