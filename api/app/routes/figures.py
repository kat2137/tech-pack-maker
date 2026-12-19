import hashlib
import json
from collections.abc import Sequence
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, Response
from sqlmodel import select

from app.database import DbSession
from app.domain.fill import (
    Fabric,
    Patch,
    close_up,
    cropped,
    decode,
    encode,
    filled,
    outline_closed,
    outlined,
    squared,
)
from app.models import Detail, Figure, FigureFields, Material, MaterialRole, View, now
from app.routes.access import owned_asset, owned_style
from app.routes.assets import FOREVER
from app.schemas import DetailRead, FigureRead
from app.storage import Files, StoredFiles
from app.workspace import WorkspaceId

INSIDE = {View.INNER_FRONT, View.INNER_BACK}

WHOLE = {"x": 0, "y": 0, "width": 1, "height": 1}

router = APIRouter(prefix="/styles/{style_id}/figures/{view}", tags=["figures"])
detail_images = APIRouter(prefix="/styles/{style_id}/details", tags=["details"])


def _materials(session: DbSession, style_id: str) -> Sequence[Material]:
    return session.exec(
        select(Material).where(Material.style_id == style_id).order_by(Material.position)
    ).all()


def find_figure(session: DbSession, style_id: str, view: View) -> Figure | None:
    return session.exec(
        select(Figure).where(Figure.style_id == style_id, Figure.view == view)
    ).first()


def _base(view: View, materials: Sequence[Material]) -> Material | None:
    role = MaterialRole.LINING if view in INSIDE else MaterialRole.MAIN
    return next((material for material in materials if material.role == role), None)


def read_figure(figure: Figure, materials: Sequence[Material]) -> FigureRead:
    base = _base(figure.view, materials)
    used = {base.id if base else None, *(fill["material_id"] for fill in figure.fills)}
    looks = [
        (material.id, material.color_hex, material.swatch_asset_id, material.swatch_scale)
        for material in materials
        if material.id in used
    ]
    key = _key(
        figure.asset_id,
        figure.crop,
        figure.fills,
        figure.outline_only,
        base.id if base else None,
        looks,
    )
    return FigureRead.model_validate({**figure.model_dump(warnings=False), "image_key": key})


def _key(*ingredients: object) -> str:
    return hashlib.sha256(json.dumps(ingredients).encode()).hexdigest()[:16]


def read_detail(detail: Detail, figures: Sequence[Figure]) -> DetailRead:
    source = next((figure for figure in figures if figure.view == detail.view), None)
    place = (detail.view, detail.x, detail.y, detail.radius, detail.asset_id, detail.round)
    key = _key(*place, source and source.asset_id, source and source.crop)
    return DetailRead.model_validate({**detail.model_dump(warnings=False), "image_key": key})


def _fabric(material: Material | None, files: Files) -> Fabric | None:
    if material is None:
        return None
    swatch = files.image(material.swatch_asset_id) if material.swatch_asset_id else None
    return Fabric(material.color_hex, swatch, material.swatch_scale)


@router.put("", response_model=FigureRead)
def place_figure(
    style_id: str,
    view: View,
    fields: FigureFields,
    session: DbSession,
    files: StoredFiles,
    workspace_id: WorkspaceId,
):
    style = owned_style(session, style_id, workspace_id)
    asset = owned_asset(session, fields.asset_id, workspace_id)
    materials = _materials(session, style_id)
    unknown = {fill.material_id for fill in fields.fills} - {None, *(m.id for m in materials)}
    if unknown:
        raise HTTPException(404, "Material not found")
    figure = find_figure(session, style_id, view) or Figure(
        style_id=style_id, view=view, asset_id=asset.id
    )
    figure.sqlmodel_update(fields.model_dump())
    figure.outline_closed = outline_closed(cropped(decode(files.image(asset.id)), figure.crop))
    style.updated_at = now()
    session.add(figure)
    session.commit()
    return read_figure(figure, materials)


@router.delete("", status_code=204)
def remove_figure(style_id: str, view: View, session: DbSession, workspace_id: WorkspaceId):
    owned_style(session, style_id, workspace_id)
    figure = find_figure(session, style_id, view)
    if figure:
        session.delete(figure)
        session.commit()


@router.get("/image", response_class=Response)
def figure_image(
    style_id: str,
    view: View,
    session: DbSession,
    files: StoredFiles,
    workspace_id: WorkspaceId,
    show_fabric: Annotated[bool, Query(alias="filled")] = True,
    outline: bool = False,
):
    owned_style(session, style_id, workspace_id)
    figure = find_figure(session, style_id, view)
    if figure is None:
        raise HTTPException(404, "Figure not found")
    picture = cropped(decode(files.image(figure.asset_id)), figure.crop)
    if figure.outline_only or outline:
        picture = outlined(picture)
    if show_fabric:
        materials = _materials(session, style_id)
        by_id = {material.id: material for material in materials}
        patches = [
            Patch(fill["x"], fill["y"], _fabric(by_id.get(fill["material_id"]), files))
            for fill in figure.fills
        ]
        picture = filled(picture, _fabric(_base(view, materials), files), patches)
    return Response(encode(picture), media_type="image/png", headers=FOREVER)


def detail_picture(detail: Detail, figure: Figure | None, files: Files) -> bytes:
    if detail.asset_id:
        picture = decode(files.image(detail.asset_id))
        return encode(picture if detail.round else squared(picture))
    if figure is None:
        raise HTTPException(404, "Close-up not found")
    picture = decode(files.image(figure.asset_id))
    height, width = picture.shape[:2]
    crop = figure.crop or WHOLE
    center = (
        (crop["x"] + detail.x * crop["width"]) * width,
        (crop["y"] + detail.y * crop["height"]) * height,
    )
    return encode(close_up(picture, center, detail.radius * crop["width"] * width))


def find_detail(session: DbSession, style_id: str, detail_id: str) -> Detail:
    detail = session.exec(
        select(Detail).where(Detail.id == detail_id, Detail.style_id == style_id)
    ).first()
    if detail is None:
        raise HTTPException(404, "Close-up not found")
    return detail


@detail_images.get("/{detail_id}/image", response_class=Response)
def detail_image(
    style_id: str,
    detail_id: str,
    session: DbSession,
    files: StoredFiles,
    workspace_id: WorkspaceId,
):
    owned_style(session, style_id, workspace_id)
    detail = find_detail(session, style_id, detail_id)
    picture = detail_picture(detail, find_figure(session, style_id, detail.view), files)
    return Response(picture, media_type="image/png", headers=FOREVER)
