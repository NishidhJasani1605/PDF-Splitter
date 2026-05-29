from __future__ import annotations

import shutil
import tempfile
from contextlib import contextmanager
from datetime import timedelta
from pathlib import Path
from typing import Iterator

from app.core.config import Settings
from app.utils.time_utils import utc_now


class TemporaryArtifactManager:
    def __init__(self, settings: Settings) -> None:
        self.root = settings.workspace_root
        self.ttl_minutes = settings.workspace_ttl_minutes

    def ensure_storage(self) -> None:
        self.root.mkdir(parents=True, exist_ok=True)

    def cleanup_stale_workspaces(self) -> None:
        self.ensure_storage()
        cutoff = utc_now() - timedelta(minutes=self.ttl_minutes)

        for workspace in self.root.iterdir():
            if not workspace.is_dir():
                continue

            modified_at = workspace.stat().st_mtime
            if modified_at < cutoff.timestamp():
                shutil.rmtree(workspace, ignore_errors=True)

    @contextmanager
    def workspace(self, prefix: str) -> Iterator[Path]:
        self.ensure_storage()
        workspace_path = Path(tempfile.mkdtemp(prefix=f"{prefix}_", dir=self.root))
        try:
            yield workspace_path
        finally:
            shutil.rmtree(workspace_path, ignore_errors=True)
