from fastapi import APIRouter
from sqlmodel import select

from app.database import DbSession
from app.domain.options import FABRICS, GARMENT_TYPES, PARTS, merged, subtypes
from app.models import Collection, CollectionFields, Gender, Knowledge
from app.schemas import CollectionRead, Options
from app.workspace import WorkspaceId

router = APIRouter(tags=["library"])


@router.get("/collections", response_model=list[CollectionRead])
def list_collections(session: DbSession, workspace_id: WorkspaceId):
    return session.exec(
        select(Collection).where(Collection.workspace_id == workspace_id).order_by(Collection.name)
    ).all()


@router.post("/collections", status_code=201, response_model=CollectionRead)
def add_collection(fields: CollectionFields, session: DbSession, workspace_id: WorkspaceId):
    collection = Collection(**fields.model_dump(), workspace_id=workspace_id)
    session.add(collection)
    session.commit()
    return collection


@router.get("/options", response_model=Options)
def options(session: DbSession, workspace_id: WorkspaceId):
    entries = session.exec(select(Knowledge).where(Knowledge.workspace_id == workspace_id)).all()
    return Options(
        garment_types=merged(GARMENT_TYPES, (entry.garment_type for entry in entries)),
        subtypes=subtypes((entry.garment_type, entry.subtype) for entry in entries),
        genders=list(Gender),
        fabrics=merged(FABRICS, (entry.fabric for entry in entries)),
        parts=PARTS,
    )
