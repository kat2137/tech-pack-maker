from collections.abc import Iterator
from ctypes import c_int, c_uint
from threading import Lock

import pypdfium2
import pypdfium2.raw as raw
from PIL import Image

from app.domain.label_sizes import page_size, sizes_in

LONG_SIDE = 4200
PDFIUM_IS_SINGLE_THREADED = Lock()
COLOURFUL = 60
PALE = 120
SMALL_SHARE = 0.03
PAGE_SHARE = 0.75
WHITE = (255, 255, 255)

Color = tuple[int, int, int]


class NoSuchPage(ValueError):
    pass


def pdf_page(
    data: bytes, number: int, clean: bool
) -> tuple[Image.Image, int, list[tuple[float, float]]]:
    with PDFIUM_IS_SINGLE_THREADED, pypdfium2.PdfDocument(data) as document:
        if not 1 <= number <= len(document):
            raise NoSuchPage(f"This PDF has {len(document)} pages.")
        page = document[number - 1]
        sizes = sizes_in(page.get_textpage().get_text_bounded()) or page_size(*page.get_size())
        if clean:
            _remove_notes(page)
        scale = LONG_SIDE / max(page.get_size())
        return page.render(scale=scale).to_pil(), len(document), sizes


def _remove_notes(page: pypdfium2.PdfPage) -> None:
    width, height = page.get_size()
    for item in list(page.get_objects(max_depth=1)):
        if item.type == raw.FPDF_PAGEOBJ_TEXT:
            page.remove_obj(item)
        elif item.type == raw.FPDF_PAGEOBJ_PATH:
            left, bottom, right, top = item.get_bounds()
            share = (right - left) * (top - bottom) / (width * height)
            _clean_path(page, item, share)


def _clean_path(page: pypdfium2.PdfPage, item: pypdfium2.PdfObject, share: float) -> None:
    stroke, fill = _colors(item)
    is_backdrop = fill not in (None, WHITE) and share > PAGE_SHARE
    is_arrow = _colourful(stroke) or (_colourful(fill) and share < SMALL_SHARE and not _pale(fill))
    if is_backdrop or is_arrow:
        page.remove_obj(item)
    elif _colourful(fill):
        raw.FPDFPageObj_SetFillColor(item, *WHITE, 255)


def _colourful(color: Color | None) -> bool:
    return color is not None and max(color) - min(color) > COLOURFUL


def _pale(color: Color) -> bool:
    return min(color) > PALE


def _colors(item: pypdfium2.PdfObject) -> Iterator[Color | None]:
    fill_mode, has_stroke = c_int(), c_int()
    raw.FPDFPath_GetDrawMode(item, fill_mode, has_stroke)
    yield _read(raw.FPDFPageObj_GetStrokeColor, item) if has_stroke.value else None
    yield _read(raw.FPDFPageObj_GetFillColor, item) if fill_mode.value else None


def _read(getter, item: pypdfium2.PdfObject) -> Color:
    red, green, blue, alpha = (c_uint() for _ in range(4))
    getter(item, red, green, blue, alpha)
    return red.value, green.value, blue.value
