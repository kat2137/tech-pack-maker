from datetime import datetime
from typing import Annotated, Self

from pydantic import model_validator
from sqlmodel import Field, SQLModel

from app.models import (
    CalloutFields,
    CollectionFields,
    Crop,
    DetailFields,
    DrawingFields,
    FigureFields,
    Fraction,
    Gender,
    KnowledgeFields,
    MaterialFields,
    MeasurementFields,
    Name,
    PageFields,
    PageKind,
    Shows,
    Slug,
    StyleFields,
    View,
)


class SizeCm(SQLModel):
    width: float
    height: float


class AssetRead(SQLModel):
    id: str
    original_name: str
    width: int
    height: int
    figures: list[Crop] = []
    page_count: int = 1
    sizes_cm: list[SizeCm] = []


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


class DrawingInput(DrawingFields):
    @model_validator(mode="after")
    def _has_something_to_show(self) -> Self:
        if not self.asset_id and not self.strokes:
            raise ValueError("Add an image or a drawn shape.")
        return self


class DrawingRead(DrawingFields):
    id: str


class DrawingName(SQLModel):
    title: Name
    shows: Shows
    element: Slug | None = None


class Placement(SQLModel):
    view: View = View.FRONT
    x: Fraction = 0.5
    y: Fraction = 0.5
    size: Annotated[float, Field(gt=0.01, le=1)] = 0.25
    mirrored: bool = False


class LabelFocus(SQLModel):
    view: View = View.FRONT
    detail_id: str | None = None
    inside: bool = False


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
    subtypes: dict[str, list[str]]
    genders: list[Gender]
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
