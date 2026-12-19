from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, File, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse

from app.database import DbSession
from app.domain.images import UnreadableImage, to_png
from app.models import Asset
from app.routes.access import owned_asset
from app.schemas import AssetRead
from app.workspace import WorkspaceId

router = APIRouter(prefix="/assets", tags=["images"])


def _path(request: Request, asset_id: str, suffix: str) -> Path:
    return request.app.state.settings.files_dir / f"{asset_id}{suffix}"


@router.post("", status_code=201, response_model=AssetRead)
def upload(
    request: Request,
    session: DbSession,
    workspace_id: WorkspaceId,
    file: Annotated[UploadFile, File()],
):
    settings = request.app.state.settings
    data = file.file.read(settings.max_upload_bytes + 1)
    if len(data) > settings.max_upload_bytes:
        raise HTTPException(413, "The file is too large.")
    try:
        png, (width, height) = to_png(data, settings.max_pixels)
    except UnreadableImage as error:
        raise HTTPException(422, str(error)) from error
    asset = Asset(
        workspace_id=workspace_id,
        original_name=(file.filename or "image")[:200],
        width=width,
        height=height,
    )
    _path(request, asset.id, ".original").write_bytes(data)
    _path(request, asset.id, ".png").write_bytes(png)
    session.add(asset)
    session.commit()
    return asset


@router.get("/{asset_id}/image", response_class=FileResponse)
def image(request: Request, asset_id: str, session: DbSession, workspace_id: WorkspaceId):
    asset = owned_asset(session, asset_id, workspace_id)
    return FileResponse(
        _path(request, asset.id, ".png"),
        media_type="image/png",
        headers={"Cache-Control": "private, max-age=31536000, immutable"},
    )
