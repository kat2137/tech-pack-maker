import re
from dataclasses import dataclass
from io import BytesIO

import pypdfium2
import resvg_py
from defusedxml import ElementTree
from defusedxml.common import DefusedXmlException
from PIL import Image, ImageOps

from app.domain.label_sizes import svg_size
from app.domain.pdf import NoSuchPage, pdf_page

LONG_SIDE = 3000
SCREEN_DPI = 96
EXTERNAL_CSS = re.compile(r"@import|url\(\s*['\"]?(?!#|data:|['\"])", re.IGNORECASE)


class UnreadableImage(ValueError):
    pass


@dataclass(frozen=True)
class Converted:
    png: bytes
    width: int
    height: int
    page_count: int
    sizes_cm: list[tuple[float, float]]


def to_png(data: bytes, max_pixels: int, page: int = 1, clean: bool = False) -> Converted:
    if data.startswith(b"%PDF-"):
        decoded, page_count, sizes = _pdf(data, page, clean)
    elif b"<svg" in data[:20_000]:
        decoded, page_count, sizes = _svg(data), 1, svg_size(data)
    else:
        decoded, page_count, sizes = _photo(data, max_pixels), 1, []
    image = _on_white(decoded)
    buffer = BytesIO()
    image.save(buffer, "PNG", compress_level=3)
    return Converted(buffer.getvalue(), image.width, image.height, page_count, sizes)


def _photo(data: bytes, max_pixels: int) -> Image.Image:
    try:
        image = Image.open(BytesIO(data), formats=["PNG", "JPEG"])
        if image.width * image.height > max_pixels:
            raise UnreadableImage("The image has too many pixels.")
        image.load()
    except (OSError, SyntaxError, Image.DecompressionBombError) as error:
        raise UnreadableImage("Upload a PNG, JPEG, PDF or SVG file.") from error
    return ImageOps.exif_transpose(image)


def _pdf(data: bytes, page: int, clean: bool) -> tuple[Image.Image, int, list[tuple[float, float]]]:
    try:
        return pdf_page(data, page, clean)
    except NoSuchPage as error:
        raise UnreadableImage(str(error)) from error
    except (pypdfium2.PdfiumError, ZeroDivisionError) as error:
        raise UnreadableImage("The PDF could not be opened.") from error


def _svg(data: bytes) -> Image.Image:
    try:
        root = ElementTree.fromstring(data)
        if any(_loads_external_file(node) for node in root.iter()):
            raise UnreadableImage("The SVG links to other files. Embed them and export again.")
        rendered = resvg_py.svg_to_bytes(
            svg_string=data.decode(), width=LONG_SIDE, height=LONG_SIDE, dpi=SCREEN_DPI
        )
    except (ElementTree.ParseError, DefusedXmlException, UnicodeDecodeError) as error:
        raise UnreadableImage("The SVG could not be read safely.") from error
    except ValueError as error:
        raise UnreadableImage(str(error)) from error
    return Image.open(BytesIO(rendered))


def _loads_external_file(node) -> bool:
    links = (value for key, value in node.attrib.items() if key.rpartition("}")[2] == "href")
    styles = (node.text or "", *node.attrib.values())
    return any(not link.strip().startswith(("#", "data:")) for link in links) or any(
        EXTERNAL_CSS.search(style) for style in styles
    )


def _on_white(image: Image.Image) -> Image.Image:
    layered = image.convert("RGBA")
    return Image.alpha_composite(Image.new("RGBA", layered.size, "white"), layered).convert("RGB")
