import re
from collections.abc import Iterable

from defusedxml import ElementTree

Size = tuple[float, float]

NUMBER = r"(\d+(?:[.,]\d+)?)"
CM_PER_UNIT = {"mm": 0.1, "cm": 1, "in": 2.54, "pt": 2.54 / 72}
PAIR = re.compile(rf"{NUMBER}\s*(mm|cm)?\s*[x×]\s*{NUMBER}\s*(mm|cm)\b", re.IGNORECASE)
WIDTH = re.compile(rf"\bw(?:idth)?\b\W{{0,3}}{NUMBER}\s*(mm|cm)\b", re.IGNORECASE)
HEIGHT = re.compile(rf"\bh(?:eight)?\b\W{{0,3}}{NUMBER}\s*(mm|cm)\b", re.IGNORECASE)
LENGTH = re.compile(rf"{NUMBER}\s*(mm|cm)\b", re.IGNORECASE)
SVG_LENGTH = re.compile(rf"^{NUMBER}(mm|cm|in|pt)$", re.IGNORECASE)
LARGEST_LABEL_CM = 20


def sizes_in(text: str) -> list[Size]:
    pairs = [
        (_cm(width, unit or last_unit), _cm(height, last_unit))
        for width, unit, height, last_unit in PAIR.findall(text)
    ]
    if pairs:
        return _distinct(pairs)
    width, height = WIDTH.search(text), HEIGHT.search(text)
    if width and height:
        return [(_cm(*width.groups()), _cm(*height.groups()))]
    lengths = _distinct(_cm(*found) for found in LENGTH.findall(text))
    return [tuple(lengths), tuple(reversed(lengths))] if len(lengths) == 2 else []


def page_size(width_points: float, height_points: float) -> list[Size]:
    return _if_label((_cm(width_points, "pt"), _cm(height_points, "pt")))


def svg_size(data: bytes) -> list[Size]:
    root = ElementTree.fromstring(data)
    lengths = [SVG_LENGTH.match(root.get(side, "").strip()) for side in ("width", "height")]
    if not all(lengths):
        return []
    return _if_label(tuple(_cm(*length.groups()) for length in lengths))


def _if_label(size: Size) -> list[Size]:
    return [size] if max(size) <= LARGEST_LABEL_CM else []


def _cm(number: str | float, unit: str) -> float:
    return round(float(str(number).replace(",", ".")) * CM_PER_UNIT[unit.lower()], 2)


def _distinct[Item](items: Iterable[Item]) -> list[Item]:
    return list(dict.fromkeys(items))
