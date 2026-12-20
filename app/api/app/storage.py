from dataclasses import dataclass
from pathlib import Path
from typing import Annotated

from fastapi import Depends, Request


@dataclass(frozen=True)
class Files:
    folder: Path

    def image_path(self, asset_id: str) -> Path:
        return self.folder / f"{asset_id}.png"

    def save(self, asset_id: str, original: bytes, png: bytes) -> None:
        (self.folder / f"{asset_id}.original").write_bytes(original)
        self.image_path(asset_id).write_bytes(png)

    def image(self, asset_id: str) -> bytes:
        return self.image_path(asset_id).read_bytes()


def stored_files(request: Request) -> Files:
    return Files(request.app.state.settings.files_dir)


StoredFiles = Annotated[Files, Depends(stored_files)]
