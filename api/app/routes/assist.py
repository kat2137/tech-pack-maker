from fastapi import APIRouter

from app.database import DbSession
from app.models import (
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
