from fastapi import APIRouter, HTTPException
from sqlmodel import select

from app.database import DbSession
from app.domain.knowledge import learn_from, main_material, rank
from app.models import Callout, Knowledge, KnowledgeFields, KnowledgeKind, Material
from app.routes.access import owned_style
from app.routes.styles import rows_of
from app.schemas import KnowledgeRead
from app.workspace import WorkspaceId

router = APIRouter(tags=["knowledge"])


def _entries(session: DbSession, workspace_id: str, kind: KnowledgeKind | None = None):
    query = select(Knowledge).where(Knowledge.workspace_id == workspace_id)
    return session.exec(query.where(Knowledge.kind == kind) if kind else query).all()


def _find(session: DbSession, entry_id: str, workspace_id: str) -> Knowledge:
    entry = session.get(Knowledge, entry_id)
    if entry is None or entry.workspace_id != workspace_id:
        raise HTTPException(404, "Knowledge not found")
    return entry


def _fabric(session: DbSession, style_id: str) -> str:
    main = main_material(rows_of(session, Material, style_id))
    return main.construction if main else ""


@router.get("/knowledge", response_model=list[KnowledgeRead])
def list_knowledge(session: DbSession, workspace_id: WorkspaceId, reviewed: bool | None = None):
    return [
        entry
        for entry in _entries(session, workspace_id)
        if reviewed is None or entry.reviewed == reviewed
    ]


@router.post("/knowledge", status_code=201, response_model=KnowledgeRead)
def add_knowledge(fields: KnowledgeFields, session: DbSession, workspace_id: WorkspaceId):
    entry = Knowledge(**fields.model_dump(), workspace_id=workspace_id)
    session.add(entry)
    session.commit()
    return entry


@router.put("/knowledge/{entry_id}", response_model=KnowledgeRead)
def update_knowledge(
    entry_id: str, fields: KnowledgeFields, session: DbSession, workspace_id: WorkspaceId
):
    entry = _find(session, entry_id, workspace_id)
    entry.sqlmodel_update(fields.model_dump())
    session.commit()
    return entry


@router.delete("/knowledge/{entry_id}", status_code=204)
def delete_knowledge(entry_id: str, session: DbSession, workspace_id: WorkspaceId):
    session.delete(_find(session, entry_id, workspace_id))
    session.commit()


@router.get("/styles/{style_id}/suggestions", response_model=list[KnowledgeRead])
def suggest(
    style_id: str,
    kind: KnowledgeKind,
    session: DbSession,
    workspace_id: WorkspaceId,
    element: str | None = None,
):
    style = owned_style(session, style_id, workspace_id)
    on_style = {row.element for row in rows_of(session, Callout, style_id) if row.element}
    return rank(
        _entries(session, workspace_id, kind),
        elements={element} if element else on_style,
        garment_type=style.garment_type,
        fabric=_fabric(session, style_id),
    )


@router.post("/styles/{style_id}/knowledge", status_code=201, response_model=list[KnowledgeRead])
def learn_from_style(style_id: str, session: DbSession, workspace_id: WorkspaceId):
    style = owned_style(session, style_id, workspace_id)
    learnt = [
        Knowledge(**fields.model_dump(), workspace_id=workspace_id)
        for fields in learn_from(
            style,
            rows_of(session, Callout, style_id),
            _fabric(session, style_id),
            _entries(session, workspace_id, KnowledgeKind.CALLOUT),
        )
    ]
    session.add_all(learnt)
    session.commit()
    return learnt
