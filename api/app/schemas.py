from datetime import datetime

from sqlmodel import SQLModel

from app.models import (
    CalloutFields,
    CollectionFields,
    Crop,
    DetailFields,
    FigureFields,
    KnowledgeFields,
    MaterialFields,
    MeasurementFields,
    PageFields,
    PageKind,
    StyleFields,
    View,
)


class AssetRead(SQLModel):
    id: str
    original_name: str
    width: int
    height: int
    figures: list[Crop] = []
    page_count: int = 1


class CollectionRead(CollectionFields):
    id: str


class StyleSummary(StyleFields):
    id: str
    updated_at: datetime


class FigureRead(FigureFields):
    view: View
    outline_closed: bool
    image_key: str


class DetailRow(DetailFields):
    id: str


class DetailRead(DetailRow):
    image_key: str


class PageRead(PageFields):
    id: str


class PageWithViews(PageRead):
    views: list[View]


class MaterialRead(MaterialFields):
    id: str


class CalloutRead(CalloutFields):
    id: str


class MeasurementRead(MeasurementFields):
    id: str


class NumberedMeasurement(MeasurementRead):
    number: int


class KnowledgeRead(KnowledgeFields):
    id: str


class ImportResult(SQLModel):
    added: int
    updated: int
    kept: int


class ToConfirm(SQLModel):
    collection: str
    id: str
    label: str


class StyleCard(StyleSummary):
    main_fabric: str
    front: FigureRead | None
    page_kinds: list[PageKind]
    to_confirm_count: int


class Options(SQLModel):
    garment_types: list[str]
    fabrics: list[str]
    parts: list[str]


class TechPack(StyleSummary):
    main_fabric: str
    pages: list[PageWithViews]
    figures: list[FigureRead]
    details: list[DetailRead]
    materials: list[MaterialRead]
    callouts: list[CalloutRead]
    measurements: list[NumberedMeasurement]
    to_confirm: list[ToConfirm]
