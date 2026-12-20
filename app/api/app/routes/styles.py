from fastapi import APIRouter
from sqlmodel import select

from app.database import DbSession
from app.domain.checks import needs_check
from app.domain.knowledge import main_material
from app.domain.pages import STANDARD_PAGES, views_on
from app.models import (
    Callout,
    Detail,
    Figure,
    Material,
    Measurement,
    Page,
    Style,
    StyleFields,
    View,
    now,
)
from app.routes.access import owned_collection, owned_style
from app.routes.figures import read_detail, read_figure
from app.schemas import StyleCard, TechPack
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
    figures = session.exec(select(Figure).where(Figure.style_id == style.id)).all()
    details = rows_of(session, Detail, style.id)
    labelled = [
        *(("details", row, row.title) for row in details),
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
            "figures": [read_figure(figure, materials) for figure in figures],
            "details": [read_detail(detail, figures) for detail in details],
            "materials": [row.model_dump() for row in materials],
            "callouts": [row.model_dump(warnings=False) for row in callouts],
            "measurements": [
                {**row.model_dump(warnings=False), "number": number}
                for number, row in enumerate(measurements, 1)
            ],
            "to_confirm": [
                {"collection": collection, "id": row.id, "label": label}
                for collection, row, label in labelled
                if needs_check(row)
            ],
        }
    )


def _card(pack: TechPack) -> StyleCard:
    return StyleCard(
        **pack.model_dump(include=set(StyleCard.model_fields)),
        front=next((figure for figure in pack.figures if figure.view == View.FRONT), None),
        page_kinds=[page.kind for page in pack.pages],
        to_confirm_count=len(pack.to_confirm),
    )


def _check_collection(session: DbSession, fields: StyleFields, workspace_id: str) -> None:
    if fields.collection_id:
        owned_collection(session, fields.collection_id, workspace_id)


@router.get("", response_model=list[StyleCard])
def list_styles(session: DbSession, workspace_id: WorkspaceId):
    styles = session.exec(
        select(Style).where(Style.workspace_id == workspace_id).order_by(Style.updated_at.desc())
    ).all()
    return [_card(_tech_pack(session, style)) for style in styles]


@router.post("", status_code=201, response_model=TechPack)
def create_style(fields: StyleFields, session: DbSession, workspace_id: WorkspaceId):
    _check_collection(session, fields, workspace_id)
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
    _check_collection(session, fields, workspace_id)
    style.sqlmodel_update({**fields.model_dump(), "updated_at": now()})
    session.commit()
    return _tech_pack(session, style)


@router.delete("/{style_id}", status_code=204)
def delete_style(style_id: str, session: DbSession, workspace_id: WorkspaceId):
    session.delete(owned_style(session, style_id, workspace_id))
    session.commit()
