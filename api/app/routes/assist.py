from fastapi import APIRouter, HTTPException
from sqlmodel import select

from app.database import DbSession
from app.domain.measuring import Drawn, estimates
from app.models import (
    Asset,
    Figure,
    KnowledgeKind,
    Material,
    MaterialRole,
    Measurement,
    Source,
    now,
)
from app.routes.access import owned_style
from app.routes.knowledge import suggest
from app.routes.styles import rows_of
from app.schemas import MaterialRead, MeasurementRead
from app.workspace import WorkspaceId

router = APIRouter(prefix="/styles/{style_id}", tags=["assistance"])


def _drawn(session: DbSession, style_id: str) -> dict[str, Drawn]:
    placed = session.exec(
        select(Figure, Asset)
        .join(Asset, Figure.asset_id == Asset.id)
        .where(Figure.style_id == style_id)
    )
    return {
        figure.view: Drawn(
            asset.id,
            asset.width * (figure.crop["width"] if figure.crop else 1),
            asset.height * (figure.crop["height"] if figure.crop else 1),
        )
        for figure, asset in placed
    }


@router.post("/measurements/estimate", response_model=list[MeasurementRead])
def estimate_measurements(style_id: str, session: DbSession, workspace_id: WorkspaceId):
    style = owned_style(session, style_id, workspace_id)
    rows = rows_of(session, Measurement, style_id)
    found = estimates(rows, _drawn(session, style_id))
    if not found:
        raise HTTPException(409, "Enter the cm of one measurement that has a line first.")
    changed = [row for row in rows if row.id in found]
    for row in changed:
        row.value_cm, row.source, row.confirmed = found[row.id], Source.INFERRED, False
    style.updated_at = now()
    session.commit()
    return changed


@router.post("/materials/assume", status_code=201, response_model=list[MaterialRead])
def assume_materials(
    style_id: str, session: DbSession, workspace_id: WorkspaceId, role: MaterialRole | None = None
):
    style = owned_style(session, style_id, workspace_id)
    listed = rows_of(session, Material, style_id)
    names = {row.name.casefold() for row in listed}
    usual = suggest(style_id, KnowledgeKind.BOM, session, workspace_id)
    fresh = {
        entry.text.casefold(): entry
        for entry in reversed(usual)
        if entry.text.casefold() not in names and role in (None, entry.role)
    }
    last = max((row.position for row in listed), default=0)
    added = [
        Material(
            style_id=style_id,
            role=entry.role or MaterialRole.TRIM,
            name=entry.text[:200],
            placement=entry.placement,
            source=Source.INFERRED,
            position=last + step,
        )
        for step, entry in enumerate(reversed(fresh.values()), 1)
    ]
    session.add_all(added)
    style.updated_at = now()
    session.commit()
    return added
