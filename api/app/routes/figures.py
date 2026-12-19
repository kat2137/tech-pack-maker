import hashlib
import json
from collections.abc import Sequence
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, Response
from sqlmodel import select

from app.database import DbSession
from app.domain.fill import Fabric, Patch, cropped, decode, encode, filled, outline_closed
from app.models import Figure, FigureFields, Material, MaterialRole, View, now
from app.routes.access import owned_asset, owned_style
from app.routes.assets import FOREVER
from app.schemas import FigureRead
from app.storage import Files, StoredFiles
from app.workspace import WorkspaceId

INSIDE = {View.INNER_FRONT, View.INNER_BACK}

router = APIRouter(prefix="/styles/{style_id}/figures/{view}", tags=["figures"])


def _materials(session: DbSession, style_id: str) -> Sequence[Material]:
    return session.exec(
        select(Material).where(Material.style_id == style_id).order_by(Material.position)
    ).all()


def _find(session: DbSession, style_id: str, view: View) -> Figure | None:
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
    ingredients = [figure.asset_id, figure.crop, figure.fills, base.id if base else None, looks]
    key = hashlib.sha256(json.dumps(ingredients).encode()).hexdigest()[:16]
    return FigureRead.model_validate({**figure.model_dump(warnings=False), "image_key": key})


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
    figure = _find(session, style_id, view) or Figure(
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
    figure = _find(session, style_id, view)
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
):
    owned_style(session, style_id, workspace_id)
    figure = _find(session, style_id, view)
    if figure is None:
        raise HTTPException(404, "Figure not found")
    picture = cropped(decode(files.image(figure.asset_id)), figure.crop)
    if show_fabric:
        materials = _materials(session, style_id)
        by_id = {material.id: material for material in materials}
        patches = [
            Patch(fill["x"], fill["y"], _fabric(by_id.get(fill["material_id"]), files))
            for fill in figure.fills
        ]
        picture = filled(picture, _fabric(_base(view, materials), files), patches)
    return Response(encode(picture), media_type="image/png", headers=FOREVER)
