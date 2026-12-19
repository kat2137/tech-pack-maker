from datetime import datetime

from sqlmodel import SQLModel

from app.models import (
    CalloutFields,
    FigureFields,
    KnowledgeFields,
    MaterialFields,
    MeasurementFields,
    PageFields,
    StyleFields,
    View,
)


class AssetRead(SQLModel):
    id: str
    original_name: str
    width: int
    height: int


class StyleSummary(StyleFields):
    id: str
    updated_at: datetime


class FigureRead(FigureFields):
    view: View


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


class TechPack(StyleSummary):
    main_fabric: str
    pages: list[PageWithViews]
    figures: list[FigureRead]
    materials: list[MaterialRead]
    callouts: list[CalloutRead]
    measurements: list[NumberedMeasurement]
    to_confirm: list[ToConfirm]
