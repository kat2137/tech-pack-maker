from fastapi import APIRouter, HTTPException
from sqlmodel import SQLModel, func, select

from app.database import DbSession
from app.domain.checks import after_edit
from app.domain.options import assumed_fabric
from app.models import (
    Callout,
    CalloutFields,
    Detail,
    DetailFields,
    Knowledge,
    Material,
    MaterialFields,
    MaterialRole,
    Measurement,
    MeasurementFields,
    Page,
    PageFields,
    Source,
    now,
)
from app.routes.access import owned_asset, owned_style
from app.schemas import CalloutRead, DetailRow, MaterialRead, MeasurementRead, PageRead
from app.workspace import WorkspaceId


def _check_links(session: DbSession, style_id: str, fields: SQLModel, workspace_id: str) -> None:
    for key in ("swatch_asset_id", "asset_id"):
        if asset_id := getattr(fields, key, None):
            owned_asset(session, asset_id, workspace_id)
    material_id = getattr(fields, "material_id", None)
    if material_id:
        material = session.get(Material, material_id)
        if material is None or material.style_id != style_id:
            raise HTTPException(404, "Material not found")


def _forget_detail(session: DbSession, detail: Detail) -> None:
    callouts = session.exec(select(Callout).where(Callout.style_id == detail.style_id)).all()
    for callout in callouts:
        kept = [target for target in callout.targets if target.get("detail_id") != detail.id]
        if len(kept) == len(callout.targets):
            continue
        if kept:
            callout.targets = kept
        else:
            session.delete(callout)


def _with_assumptions(session: DbSession, fields: SQLModel, workspace_id: str) -> SQLModel:
    if not isinstance(fields, MaterialFields) or fields.role != MaterialRole.MAIN:
        return fields
    entries = session.exec(select(Knowledge).where(Knowledge.workspace_id == workspace_id))
    fabric = "" if fields.construction else assumed_fabric(fields.name, entries)
    if not fabric:
        return fields
    return fields.model_copy(update={"construction": fabric, "source": Source.INFERRED})


def _row_routes[Fields: SQLModel](
    collection: str, model: type[SQLModel], fields_type: type[Fields], read_type: type[SQLModel]
) -> APIRouter:
    router = APIRouter(prefix=f"/styles/{{style_id}}/{collection}", tags=[collection])

    def find(session: DbSession, style_id: str, row_id: str):
        row = session.exec(
            select(model).where(model.id == row_id, model.style_id == style_id)
        ).first()
        if row is None:
            raise HTTPException(404, f"{model.__name__} not found")
        return row

    @router.post("", status_code=201, response_model=read_type, name=f"add_{collection}")
    def add(style_id: str, fields: fields_type, session: DbSession, workspace_id: WorkspaceId):
        style = owned_style(session, style_id, workspace_id)
        _check_links(session, style_id, fields, workspace_id)
        fields = _with_assumptions(session, fields, workspace_id)
        last = session.exec(
            select(func.max(model.position)).where(model.style_id == style_id)
        ).one()
        row = model(
            **{"style_id": style_id, **fields.model_dump(mode="json")},
        )
        row.position = fields.position or (last or 0) + 1
        style.updated_at = now()
        session.add(row)
        session.commit()
        return row

    @router.put("/{row_id}", response_model=read_type, name=f"update_{collection}")
    def update(
        style_id: str,
        row_id: str,
        fields: fields_type,
        session: DbSession,
        workspace_id: WorkspaceId,
    ):
        style = owned_style(session, style_id, workspace_id)
        row = find(session, style_id, row_id)
        _check_links(session, style_id, fields, workspace_id)
        before = fields_type.model_validate(row.model_dump(warnings=False)).model_dump(mode="json")
        row.sqlmodel_update(after_edit(before, fields.model_dump(mode="json")))
        style.updated_at = now()
        session.commit()
        return row

    @router.delete("/{row_id}", status_code=204, name=f"delete_{collection}")
    def delete(style_id: str, row_id: str, session: DbSession, workspace_id: WorkspaceId):
        style = owned_style(session, style_id, workspace_id)
        row = find(session, style_id, row_id)
        if isinstance(row, Detail):
            _forget_detail(session, row)
        session.delete(row)
        style.updated_at = now()
        session.commit()

    return router


routers = [
    _row_routes("pages", Page, PageFields, PageRead),
    _row_routes("materials", Material, MaterialFields, MaterialRead),
    _row_routes("details", Detail, DetailFields, DetailRow),
    _row_routes("callouts", Callout, CalloutFields, CalloutRead),
    _row_routes("measurements", Measurement, MeasurementFields, MeasurementRead),
]
