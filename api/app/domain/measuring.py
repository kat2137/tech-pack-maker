from collections import defaultdict
from collections.abc import Iterable
from dataclasses import dataclass
from math import dist
from statistics import mean

from app.models import Measurement, Source

ROUND_TO = 0.5


@dataclass(frozen=True)
class Drawn:
    group: str
    width: float
    height: float


def estimates(rows: Iterable[Measurement], drawings: dict[str, Drawn]) -> dict[str, float]:
    lengths = {row.id: _length(row, drawings) for row in rows}
    scales: dict[str, list[float]] = defaultdict(list)
    for row in rows:
        group, length = lengths[row.id]
        if row.value_cm and length and row.source != Source.INFERRED:
            scales[group].append(row.value_cm / length)
    return {
        row.id: round(length * mean(scales[group]) / ROUND_TO) * ROUND_TO
        for row in rows
        for group, length in [lengths[row.id]]
        if length and scales.get(group) and _is_open(row)
    }


def _is_open(row: Measurement) -> bool:
    return row.value_cm is None or (row.source == Source.INFERRED and not row.confirmed)


def _length(row: Measurement, drawings: dict[str, Drawn]) -> tuple[str, float]:
    drawn = [line for line in row.lines if line["view"] in drawings]
    if not drawn:
        return "", 0
    drawing = drawings[drawn[0]["view"]]
    points = [(p["x"] * drawing.width, p["y"] * drawing.height) for p in drawn[0]["points"]]
    return drawing.group, sum(dist(a, b) for a, b in zip(points, points[1:], strict=False))
