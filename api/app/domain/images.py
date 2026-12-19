import re
from io import BytesIO
from threading import Lock

import pypdfium2
import resvg_py
from defusedxml import ElementTree
from defusedxml.common import DefusedXmlException
from PIL import Image, ImageOps

LONG_SIDE = 3000
PDFIUM_IS_SINGLE_THREADED = Lock()
EXTERNAL_CSS = re.compile(r"@import|url\(\s*['\"]?(?!#|data:|['\"])", re.IGNORECASE)


class UnreadableImage(ValueError):
    pass


def to_png(data: bytes, max_pixels: int) -> tuple[bytes, tuple[int, int]]:
    image = _on_white(_decode(data, max_pixels))
    buffer = BytesIO()
    image.save(buffer, "PNG")
    return buffer.getvalue(), image.size


def _decode(data: bytes, max_pixels: int) -> Image.Image:
    if data.startswith(b"%PDF-"):
        return _first_pdf_page(data)
    if b"<svg" in data[:20_000]:
        return _svg(data)
    return _photo(data, max_pixels)


def _photo(data: bytes, max_pixels: int) -> Image.Image:
    try:
        image = Image.open(BytesIO(data), formats=["PNG", "JPEG"])
        if image.width * image.height > max_pixels:
            raise UnreadableImage("The image has too many pixels.")
        image.load()
    except (OSError, SyntaxError, Image.DecompressionBombError) as error:
        raise UnreadableImage("Upload a PNG, JPEG, PDF or SVG file.") from error
    return ImageOps.exif_transpose(image)


def _first_pdf_page(data: bytes) -> Image.Image:
    try:
        with PDFIUM_IS_SINGLE_THREADED, pypdfium2.PdfDocument(data) as document:
            page = document[0]
            return page.render(scale=LONG_SIDE / max(page.get_size())).to_pil()
    except (pypdfium2.PdfiumError, IndexError, ZeroDivisionError) as error:
        raise UnreadableImage("The PDF could not be opened.") from error


def _svg(data: bytes) -> Image.Image:
    try:
        root = ElementTree.fromstring(data)
        if any(_loads_external_file(node) for node in root.iter()):
            raise UnreadableImage("The SVG links to other files. Embed them and export again.")
        rendered = resvg_py.svg_to_bytes(
            svg_string=data.decode(), width=LONG_SIDE, height=LONG_SIDE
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
