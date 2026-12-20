from datetime import UTC, datetime
from enum import StrEnum
from typing import Annotated
from uuid import uuid4

from pydantic import StringConstraints
from sqlalchemy import JSON, UniqueConstraint
from sqlmodel import Field, SQLModel

Line = Annotated[str, StringConstraints(strip_whitespace=True, max_length=200)]
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
Text = Annotated[str, StringConstraints(strip_whitespace=True, max_length=2000)]
Slug = Annotated[str, StringConstraints(pattern=r"^[a-z][a-z0-9_]{0,59}$")]
HexColor = Annotated[str, StringConstraints(pattern=r"^#[0-9a-fA-F]{6}$")]
Fraction = Annotated[float, Field(ge=0, le=1)]


class View(StrEnum):
    FRONT = "front"
    BACK = "back"
    INNER_FRONT = "inner_front"
    INNER_BACK = "inner_back"


class PageKind(StrEnum):
    FLATS = "flats"
    CONSTRUCTION = "construction"
    INTERNAL_BOM = "internal_bom"
    DETAILS = "details"
    MEASUREMENTS = "measurements"
    GRADING = "grading"
    LABELS = "labels"
    PACKAGING = "packaging"
    ARTWORK = "artwork"
    COLORWAYS = "colorways"
    FIT_COMMENTS = "fit_comments"
    BLANK = "blank"


class MaterialRole(StrEnum):
    MAIN = "main"
    CONTRAST = "contrast"
    LINING = "lining"
    INTERFACING = "interfacing"
    TRIM = "trim"
    THREAD = "thread"
    LABEL = "label"


class StrokeKind(StrEnum):
    LINE = "line"
    STITCH = "stitch"
    HIDDEN = "hidden"


class Gender(StrEnum):
    WOMENSWEAR = "womenswear"
    MENSWEAR = "menswear"
    UNISEX = "unisex"


class Source(StrEnum):
    OBSERVED = "observed"
    INFERRED = "inferred"
    MANUAL = "manual"


class KnowledgeKind(StrEnum):
    CALLOUT = "callout"
    BOM = "bom"


class Shows(StrEnum):
    CLOSEUP = "closeup"
    OPENED = "opened"
    INSIDE = "inside"
    ELEMENT = "element"
    HIDDEN = "hidden"


class Origin(StrEnum):
    WRITTEN = "written"
    EXTRACTED = "extracted"


class Point(SQLModel):
    x: Fraction
    y: Fraction


class Target(Point):
    view: View
    detail_id: str | None = None


class Stroke(SQLModel):
    kind: StrokeKind = StrokeKind.LINE
    points: list[Point] = Field(min_length=2, max_length=200)
    curved: bool = False


class DimensionLine(SQLModel):
    view: View
    points: list[Point] = Field(min_length=2, max_length=50)


class Crop(Point):
    width: Annotated[float, Field(gt=0, le=1)]
    height: Annotated[float, Field(gt=0, le=1)]


def new_id() -> str:
    return uuid4().hex


def now() -> datetime:
    return datetime.now(UTC)


class Identified(SQLModel):
    id: str = Field(default_factory=new_id, primary_key=True)


class InStyle(Identified):
    style_id: str = Field(foreign_key="style.id", ondelete="CASCADE", index=True)


class CollectionFields(SQLModel):
    name: Name
    season: Line = ""


class Collection(CollectionFields, Identified, table=True):
    workspace_id: str = Field(index=True)


class StyleFields(SQLModel):
    name: Name
    style_no: Line = ""
    brand: Line = ""
    season: Line = ""
    technical_designer: Line = ""
    factory: Line = ""
    colorway: Line = ""
    sample_size: Line = ""
    size_range: Line = ""
    description: Text = ""
    garment_type: Line = ""
    subtype: Line = ""
    gender: Gender | None = None
    collection_id: str | None = Field(
        default=None, foreign_key="collection.id", ondelete="SET NULL"
    )


class Style(StyleFields, Identified, table=True):
    workspace_id: str = Field(index=True)
    created_at: datetime = Field(default_factory=now)
    updated_at: datetime = Field(default_factory=now)


class Asset(Identified, table=True):
    workspace_id: str = Field(index=True)
    original_name: str
    width: int
    height: int


class Fill(Point):
    material_id: str | None = None


class FigureFields(SQLModel):
    asset_id: str = Field(foreign_key="asset.id")
    crop: Crop | None = Field(default=None, sa_type=JSON)
    fills: list[Fill] = Field(default_factory=list, max_length=100, sa_type=JSON)
    strokes: list[Stroke] = Field(default_factory=list, max_length=300, sa_type=JSON)
    outline_only: bool = False


class Figure(FigureFields, InStyle, table=True):
    __table_args__ = (UniqueConstraint("style_id", "view"),)
    view: View
    outline_closed: bool = True


class Checked(SQLModel):
    source: Source = Source.MANUAL
    confirmed: bool = False


class DetailFields(Checked):
    view: View = View.FRONT
    x: Fraction = 0.5
    y: Fraction = 0.5
    radius: Annotated[float, Field(gt=0.005, le=0.6)] = 0.5
    asset_id: str | None = Field(default=None, foreign_key="asset.id")
    round: bool = True
    title: Line = ""
    strokes: list[Stroke] = Field(default_factory=list, max_length=300, sa_type=JSON)
    position: int = 0


class Detail(DetailFields, InStyle, table=True):
    pass


class PageFields(SQLModel):
    kind: PageKind
    title: Line = ""
    focus: Line = ""
    position: int = 0


class Page(PageFields, InStyle, table=True):
    pass


class MaterialFields(Checked):
    role: MaterialRole
    name: Name
    construction: Line = ""
    composition: Line = ""
    color_hex: HexColor | None = None
    swatch_asset_id: str | None = Field(default=None, foreign_key="asset.id")
    swatch_scale: Annotated[float, Field(ge=0.02, le=1)] = 1
    placement: Line = ""
    quantity: Annotated[float, Field(ge=0)] | None = None
    unit: Line = ""
    size: Line = ""
    notes: Text = ""
    width_cm: Annotated[float, Field(gt=0, le=100)] | None = None
    height_cm: Annotated[float, Field(gt=0, le=100)] | None = None
    attachment: Line = ""
    marker_width: Annotated[float, Field(ge=0.02, le=0.6)] = 0.14
    marker_angle: Annotated[float, Field(ge=-180, le=180)] = 0
    position: int = 0


class Material(MaterialFields, InStyle, table=True):
    pass


class CalloutFields(Checked):
    text: Text = ""
    element: Slug | None = None
    targets: list[Target] = Field(default_factory=list, max_length=20, sa_type=JSON)
    internal: bool = False
    material_id: str | None = Field(default=None, foreign_key="material.id", ondelete="CASCADE")
    position: int = 0


class Callout(CalloutFields, InStyle, table=True):
    pass


class MeasurementFields(Checked):
    name: Name
    value_cm: Annotated[float, Field(ge=0)] | None = None
    tolerance_cm: Annotated[float, Field(ge=0)] | None = None
    lines: list[DimensionLine] = Field(default_factory=list, max_length=10, sa_type=JSON)
    position: int = 0


class Measurement(MeasurementFields, InStyle, table=True):
    pass


class KnowledgeFields(SQLModel):
    kind: KnowledgeKind
    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]
    element: Slug | None = None
    garment_type: Line | None = None
    subtype: Line | None = None
    gender: Gender | None = None
    fabric: Line | None = None
    role: MaterialRole | None = None
    placement: Line = ""
    origin: Origin = Origin.WRITTEN
    source_ref: Line = ""
    seen_in: Annotated[int, Field(ge=1)] = 1
    reviewed: bool = False


class Knowledge(KnowledgeFields, Identified, table=True):
    workspace_id: str = Field(index=True)


class DrawingNote(SQLModel):
    text: Text
    element: Slug | None = None
    points: list[Point] = Field(default_factory=list, max_length=20)


class DrawingMaterial(SQLModel):
    role: MaterialRole
    name: Name
    placement: Line = ""


class DrawingFields(SQLModel):
    title: Name
    shows: Shows
    element: Slug | None = None
    garment_type: Line = ""
    source_ref: Line = ""
    asset_id: str | None = Field(default=None, foreign_key="asset.id")
    round: bool = False
    strokes: list[Stroke] = Field(default_factory=list, max_length=300, sa_type=JSON)
    callouts: list[DrawingNote] = Field(default_factory=list, max_length=50, sa_type=JSON)
    materials: list[DrawingMaterial] = Field(default_factory=list, max_length=50, sa_type=JSON)


class Drawing(DrawingFields, Identified, table=True):
    workspace_id: str = Field(index=True)
