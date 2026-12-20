from fastapi import HTTPException
from sqlmodel import Session, SQLModel, select

from app.models import Asset, Collection, Drawing, Style


def _owned[Row: SQLModel](
    session: Session, model: type[Row], row_id: str, workspace_id: str
) -> Row:
    row = session.exec(
        select(model).where(model.id == row_id, model.workspace_id == workspace_id)
    ).first()
    if row is None:
        raise HTTPException(404, f"{model.__name__} not found")
    return row


def owned_style(session: Session, style_id: str, workspace_id: str) -> Style:
    return _owned(session, Style, style_id, workspace_id)


def owned_collection(session: Session, collection_id: str, workspace_id: str) -> Collection:
    return _owned(session, Collection, collection_id, workspace_id)


def owned_asset(session: Session, asset_id: str, workspace_id: str) -> Asset:
    return _owned(session, Asset, asset_id, workspace_id)


def owned_drawing(session: Session, drawing_id: str, workspace_id: str) -> Drawing:
    return _owned(session, Drawing, drawing_id, workspace_id)
