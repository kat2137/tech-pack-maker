from fastapi import APIRouter, HTTPException
from sqlmodel import select

from app.database import DbSession
from app.domain.fill import cropped, decode
from app.domain.labels import belongs_in_side_seam, label_spot
from app.models import Callout, Material, MaterialRole, Source, Target, View, now
from app.routes.access import owned_style
from app.routes.figures import detail_picture, find_detail, find_figure
from app.schemas import CalloutRead, LabelFocus
from app.storage import StoredFiles
from app.workspace import WorkspaceId

router = APIRouter(prefix="/styles/{style_id}/labels", tags=["labels"])


def _wearers_left_is_on_the_right(focus: LabelFocus) -> bool:
    inside_back = focus.detail_id or focus.view == View.INNER_BACK
    return bool(inside_back or (focus.view == View.BACK) == focus.inside) and (
        focus.view != View.INNER_FRONT
    )


@router.post("/{material_id}/place", status_code=201, response_model=CalloutRead)
def place_label(
    style_id: str,
    material_id: str,
    focus: LabelFocus,
    session: DbSession,
    files: StoredFiles,
    workspace_id: WorkspaceId,
):
    style = owned_style(session, style_id, workspace_id)
    label = session.get(Material, material_id)
    if label is None or label.style_id != style_id or label.role != MaterialRole.LABEL:
        raise HTTPException(404, "Label not found")
    callout = session.exec(select(Callout).where(Callout.material_id == material_id)).first()
    callout = callout or Callout(
        style_id=style_id, material_id=material_id, source=Source.INFERRED, targets=[]
    )
    if any(_shown(target, focus) for target in callout.targets):
        return callout
    picture = _picture(session, style_id, focus, files)
    side_seam = belongs_in_side_seam(label.name, label.placement)
    left_is_right = _wearers_left_is_on_the_right(focus)
    x, y = label_spot(
        picture,
        side_seam=side_seam,
        on_the_right=left_is_right != ("right" in label.placement.casefold()),
        taken=_neighbours(session, label, focus, side_seam),
    )
    target = Target(view=focus.view, detail_id=focus.detail_id, x=x, y=y)
    callout.targets = [*callout.targets, target.model_dump(mode="json")]
    style.updated_at = now()
    session.add(callout)
    session.commit()
    return callout


def _neighbours(session: DbSession, label: Material, focus: LabelFocus, side_seam: bool) -> int:
    others = session.exec(
        select(Material, Callout)
        .join(Callout, Callout.material_id == Material.id)
        .where(Material.style_id == label.style_id, Material.id != label.id)
    )
    return sum(
        belongs_in_side_seam(other.name, other.placement) == side_seam
        and any(_shown(target, focus) for target in callout.targets)
        for other, callout in others
    )


def _shown(target: dict, focus: LabelFocus) -> bool:
    if focus.detail_id:
        return target.get("detail_id") == focus.detail_id
    return target["view"] == focus.view and not target.get("detail_id")


def _picture(session: DbSession, style_id: str, focus: LabelFocus, files: StoredFiles):
    if focus.detail_id:
        detail = find_detail(session, style_id, focus.detail_id)
        return decode(detail_picture(detail, find_figure(session, style_id, detail.view), files))
    figure = find_figure(session, style_id, focus.view)
    if figure is None:
        raise HTTPException(409, "Add a drawing of this view first.")
    return cropped(decode(files.image(figure.asset_id)), figure.crop)
