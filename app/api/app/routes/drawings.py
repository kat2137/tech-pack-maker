from collections.abc import Iterable

from fastapi import APIRouter, HTTPException
from sqlmodel import func, select

from app.database import DbSession
from app.domain.images import to_png
from app.domain.shapes import placed_point, placed_stroke
from app.models import (
    Asset,
    Callout,
    Detail,
    Drawing,
    DrawingFields,
    DrawingNote,
    Figure,
    Material,
    Point,
    Source,
    Style,
    Target,
    now,
)
from app.routes.access import owned_asset, owned_drawing, owned_style
from app.routes.figures import detail_picture, find_detail, find_figure
from app.schemas import DrawingInput, DrawingName, DrawingRead, Placement
from app.storage import StoredFiles
from app.workspace import WorkspaceId

MOST_STROKES = 300

router = APIRouter(tags=["drawings"])


def _all(session: DbSession, workspace_id: str) -> list[Drawing]:
    query = select(Drawing).where(Drawing.workspace_id == workspace_id).order_by(Drawing.title)
    return list(session.exec(query).all())


@router.get("/drawings", response_model=list[DrawingRead])
def list_drawings(session: DbSession, workspace_id: WorkspaceId):
    return _all(session, workspace_id)


@router.post("/drawings", status_code=201, response_model=DrawingRead)
def add_drawing(fields: DrawingInput, session: DbSession, workspace_id: WorkspaceId):
    if fields.asset_id:
        owned_asset(session, fields.asset_id, workspace_id)
    drawing = Drawing(**fields.model_dump(mode="json"), workspace_id=workspace_id)
    session.add(drawing)
    session.commit()
    return drawing


@router.put("/drawings/{drawing_id}", response_model=DrawingRead)
def update_drawing(
    drawing_id: str, fields: DrawingInput, session: DbSession, workspace_id: WorkspaceId
):
    drawing = owned_drawing(session, drawing_id, workspace_id)
    if fields.asset_id:
        owned_asset(session, fields.asset_id, workspace_id)
    drawing.sqlmodel_update(fields.model_dump(mode="json"))
    session.commit()
    return drawing


@router.delete("/drawings/{drawing_id}", status_code=204)
def delete_drawing(drawing_id: str, session: DbSession, workspace_id: WorkspaceId):
    session.delete(owned_drawing(session, drawing_id, workspace_id))
    session.commit()


@router.get("/styles/{style_id}/drawings", response_model=list[DrawingRead])
def drawings_for_style(style_id: str, session: DbSession, workspace_id: WorkspaceId):
    style = owned_style(session, style_id, workspace_id)
    used = set(session.exec(select(Callout.element).where(Callout.style_id == style_id)).all())

    def distance(drawing: Drawing) -> tuple[bool, bool]:
        other_garment = drawing.garment_type.casefold() != style.garment_type.casefold()
        return other_garment, drawing.element not in used

    return sorted(_all(session, workspace_id), key=distance)


@router.post("/styles/{style_id}/drawings/{drawing_id}/use", status_code=201)
def use_drawing(
    style_id: str,
    drawing_id: str,
    place: Placement,
    session: DbSession,
    workspace_id: WorkspaceId,
) -> dict[str, str | None]:
    style = owned_style(session, style_id, workspace_id)
    drawing = owned_drawing(session, drawing_id, workspace_id)
    fields = DrawingFields.model_validate(drawing.model_dump(warnings=False))
    if fields.asset_id:
        detail_id = _add_detail(session, style, fields)
        _add_callouts(session, style, fields.callouts, Placement(size=1), 1, detail_id)
    else:
        detail_id = None
        aspect = _draw_on_flat(session, style, fields, place)
        _add_callouts(session, style, fields.callouts, place, aspect, None)
    _add_materials(session, style, fields)
    style.updated_at = now()
    session.commit()
    return {"detail_id": detail_id}


@router.post(
    "/styles/{style_id}/details/{detail_id}/save", status_code=201, response_model=DrawingRead
)
def save_detail(
    style_id: str,
    detail_id: str,
    name: DrawingName,
    session: DbSession,
    files: StoredFiles,
    workspace_id: WorkspaceId,
):
    style = owned_style(session, style_id, workspace_id)
    detail = find_detail(session, style_id, detail_id)
    asset_id = detail.asset_id
    if asset_id is None:
        figure = find_figure(session, style_id, detail.view)
        converted = to_png(detail_picture(detail, figure, files), max_pixels=4_000_000)
        asset = Asset(
            workspace_id=workspace_id,
            original_name=f"{name.title}.png",
            width=converted.width,
            height=converted.height,
        )
        files.save(asset.id, converted.png, converted.png)
        session.add(asset)
        session.flush()
        asset_id = asset.id
    callouts = session.exec(select(Callout).where(Callout.style_id == style_id)).all()
    drawing = Drawing(
        **name.model_dump(),
        garment_type=style.garment_type,
        source_ref=style.name,
        asset_id=asset_id,
        round=detail.round,
        strokes=detail.strokes,
        callouts=[note.model_dump() for note in _notes_on(detail_id, callouts)],
        workspace_id=workspace_id,
    )
    session.add(drawing)
    session.commit()
    return drawing


def _notes_on(detail_id: str, callouts: Iterable[Callout]) -> list[DrawingNote]:
    notes = [
        DrawingNote(
            text=callout.text,
            element=callout.element,
            points=[
                Point(x=target["x"], y=target["y"])
                for target in callout.targets
                if target.get("detail_id") == detail_id
            ],
        )
        for callout in callouts
    ]
    return [note for note in notes if note.points]


def _add_detail(session: DbSession, style: Style, fields: DrawingFields) -> str:
    last = session.exec(select(func.max(Detail.position)).where(Detail.style_id == style.id)).one()
    detail = Detail(
        style_id=style.id,
        asset_id=fields.asset_id,
        round=fields.round,
        title=fields.title,
        strokes=[stroke.model_dump(mode="json") for stroke in fields.strokes],
        source=Source.INFERRED,
        position=(last or 0) + 1,
    )
    session.add(detail)
    return detail.id


def _draw_on_flat(
    session: DbSession, style: Style, fields: DrawingFields, place: Placement
) -> float:
    figure = find_figure(session, style.id, place.view)
    if figure is None:
        raise HTTPException(409, "Add a drawing of this view first.")
    aspect = _aspect(session, figure)
    added = [placed_stroke(stroke, place, aspect) for stroke in fields.strokes]
    drawn = [*figure.strokes, *(stroke.model_dump(mode="json") for stroke in added)]
    figure.strokes = drawn[-MOST_STROKES:]
    return aspect


def _aspect(session: DbSession, figure: Figure) -> float:
    asset = session.get(Asset, figure.asset_id)
    crop = figure.crop or {"width": 1, "height": 1}
    return (asset.width * crop["width"]) / (asset.height * crop["height"])


def _add_callouts(
    session: DbSession,
    style: Style,
    notes: Iterable[DrawingNote],
    place: Placement,
    aspect: float,
    detail_id: str | None,
) -> None:
    for note in notes:
        targets = [
            Target(
                **placed_point(point, place, aspect).model_dump(),
                view=place.view,
                detail_id=detail_id,
            )
            for point in note.points
        ]
        session.add(
            Callout(
                style_id=style.id,
                text=note.text,
                element=note.element,
                targets=[target.model_dump(mode="json") for target in targets],
                source=Source.INFERRED,
            )
        )


def _add_materials(session: DbSession, style: Style, fields: DrawingFields) -> None:
    listed = session.exec(select(Material).where(Material.style_id == style.id)).all()
    names = {material.name.casefold() for material in listed}
    last = max((material.position for material in listed), default=0)
    fresh = [item for item in fields.materials if item.name.casefold() not in names]
    session.add_all(
        Material(
            style_id=style.id,
            **item.model_dump(),
            source=Source.INFERRED,
            position=last + step,
        )
        for step, item in enumerate(fresh, 1)
    )
