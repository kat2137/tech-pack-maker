from fastapi import APIRouter

from app.database import DbSession
from app.domain.labels import already_covered, attached
from app.models import (
    Knowledge,
    KnowledgeKind,
    Material,
    MaterialRole,
    Source,
    now,
)
from app.routes.access import owned_style
from app.routes.knowledge import suggest
from app.routes.styles import rows_of
from app.schemas import MaterialRead
from app.workspace import WorkspaceId

router = APIRouter(prefix="/styles/{style_id}", tags=["assistance"])


def _usual(entry: Knowledge) -> dict[str, str]:
    if entry.role != MaterialRole.LABEL:
        return {"name": entry.text[:200], "placement": entry.placement}
    name, placement, attachment = attached(entry.text[:200], entry.placement)
    return {"name": name, "placement": placement, "attachment": attachment}


@router.post("/materials/assume", status_code=201, response_model=list[MaterialRead])
def assume_materials(
    style_id: str, session: DbSession, workspace_id: WorkspaceId, role: MaterialRole | None = None
):
    style = owned_style(session, style_id, workspace_id)
    listed = rows_of(session, Material, style_id)
    names = {row.name.casefold() for row in listed}
    usual = suggest(style_id, KnowledgeKind.BOM, session, workspace_id)
    labels = [entry for entry in usual if entry.role == MaterialRole.LABEL]
    specific = [
        *(row.name for row in listed if row.role == MaterialRole.LABEL),
        *(entry.text for entry in labels if entry.garment_type),
    ]
    repeated = {
        entry.id
        for entry in labels
        if not entry.garment_type and already_covered(entry.text, specific)
    }
    wanted = [
        (entry, _usual(entry))
        for entry in reversed(usual)
        if role in (None, entry.role) and entry.id not in repeated
    ]
    fresh = {
        facts["name"].casefold(): (entry.role or MaterialRole.TRIM, facts)
        for entry, facts in wanted
        if facts["name"].casefold() not in names
    }
    last = max((row.position for row in listed), default=0)
    added = [
        Material(
            style_id=style_id,
            role=usual_role,
            **facts,
            source=Source.INFERRED,
            position=last + step,
        )
        for step, (usual_role, facts) in enumerate(reversed(fresh.values()), 1)
    ]
    session.add_all(added)
    style.updated_at = now()
    session.commit()
    return added
