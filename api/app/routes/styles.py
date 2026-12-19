from fastapi import APIRouter
from sqlmodel import select

from app.database import DbSession
from app.domain.checks import needs_check
from app.domain.knowledge import main_material
from app.domain.pages import STANDARD_PAGES, views_on
from app.models import (
    Callout,
    Figure,
    FigureFields,
    Material,
    Measurement,
    Page,
    Style,
    StyleFields,
    View,
    now,
)
from app.routes.access import owned_asset, owned_style
from app.schemas import FigureRead, StyleSummary, TechPack
from app.workspace import WorkspaceId

router = APIRouter(prefix="/styles", tags=["tech packs"])


def rows_of(session: DbSession, model, style_id: str):
    return session.exec(
        select(model).where(model.style_id == style_id).order_by(model.position, model.id)
    ).all()


def _tech_pack(session: DbSession, style: Style) -> TechPack:
    materials = rows_of(session, Material, style.id)
    callouts = rows_of(session, Callout, style.id)
    measurements = rows_of(session, Measurement, style.id)
    main = main_material(materials)
    labelled = [
        *(("materials", row, row.name) for row in materials),
        *(("callouts", row, row.text) for row in callouts),
        *(("measurements", row, row.name) for row in measurements),
    ]
    return TechPack.model_validate(
        {
            **style.model_dump(),
            "main_fabric": main.name if main else "",
            "pages": [
                {**page.model_dump(), "views": views_on(page.kind)}
                for page in rows_of(session, Page, style.id)
            ],
            "figures": [
                figure.model_dump()
                for figure in session.exec(select(Figure).where(Figure.style_id == style.id))
            ],
            "materials": [row.model_dump() for row in materials],
            "callouts": [row.model_dump() for row in callouts],
            "measurements": [
                {**row.model_dump(), "number": number} for number, row in enumerate(measurements, 1)
            ],
            "to_confirm": [
                {"collection": collection, "id": row.id, "label": label}
                for collection, row, label in labelled
                if needs_check(row)
            ],
        }
    )


@router.get("", response_model=list[StyleSummary])
def list_styles(session: DbSession, workspace_id: WorkspaceId):
    return session.exec(
        select(Style).where(Style.workspace_id == workspace_id).order_by(Style.updated_at.desc())
    ).all()


@router.post("", status_code=201, response_model=TechPack)
def create_style(fields: StyleFields, session: DbSession, workspace_id: WorkspaceId):
    style = Style(**fields.model_dump(), workspace_id=workspace_id)
    session.add(style)
    session.flush()
    session.add_all(
        Page(style_id=style.id, kind=kind, title=title, position=position)
        for position, (kind, title) in enumerate(STANDARD_PAGES.items(), 1)
    )
    session.commit()
    return _tech_pack(session, style)


@router.get("/{style_id}", response_model=TechPack)
def read_style(style_id: str, session: DbSession, workspace_id: WorkspaceId):
    return _tech_pack(session, owned_style(session, style_id, workspace_id))


@router.put("/{style_id}", response_model=TechPack)
def update_style(style_id: str, fields: StyleFields, session: DbSession, workspace_id: WorkspaceId):
    style = owned_style(session, style_id, workspace_id)
    style.sqlmodel_update({**fields.model_dump(), "updated_at": now()})
    session.commit()
    return _tech_pack(session, style)


@router.delete("/{style_id}", status_code=204)
def delete_style(style_id: str, session: DbSession, workspace_id: WorkspaceId):
    session.delete(owned_style(session, style_id, workspace_id))
    session.commit()


@router.put("/{style_id}/figures/{view}", response_model=FigureRead)
def place_figure(
    style_id: str, view: View, fields: FigureFields, session: DbSession, workspace_id: WorkspaceId
):
    style = owned_style(session, style_id, workspace_id)
    owned_asset(session, fields.asset_id, workspace_id)
    existing = session.exec(
        select(Figure).where(Figure.style_id == style.id, Figure.view == view)
    ).first()
    figure = existing or Figure(style_id=style.id, view=view, asset_id=fields.asset_id)
    figure.sqlmodel_update(fields.model_dump())
    style.updated_at = now()
    session.add(figure)
    session.commit()
    return figure
