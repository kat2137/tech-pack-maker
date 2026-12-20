import re

import cv2
import numpy as np

from app.domain.fill import Image, silhouette

NECK_DEPTH = 0.08
SEAM_HEIGHT = 0.74
INSET = 0.05
NECK_STEP = 0.1
SEAM_STEP = 0.2
CENTRE = 0.5
METHODS = (
    (re.compile(r",?\s*\(?heat[- ]transfer(?:red)?\)?", re.IGNORECASE), "Heat transferred"),
    (re.compile(r",?\s*edge-?stitched", re.IGNORECASE), "Edgestitched on all sides"),
)


PURPOSES = (re.compile(r"\b(main|brand)\b", re.IGNORECASE), re.compile(r"\bcare\b", re.IGNORECASE))


def already_covered(name: str, others: list[str]) -> bool:
    return any(
        purpose.search(name) and any(purpose.search(other) for other in others)
        for purpose in PURPOSES
    )


def attached(name: str, placement: str) -> tuple[str, str, str]:
    for pattern, method in METHODS:
        if pattern.search(f"{name} {placement}"):
            return pattern.sub("", name).strip(), pattern.sub("", placement).strip(), method
    return name, placement, "Inserted into the seam" if "seam" in placement.casefold() else ""


def belongs_in_side_seam(name: str, placement: str) -> bool:
    if placement:
        return "side" in placement.casefold()
    return bool(re.search(r"care|composition|content|wash", name, re.IGNORECASE))


def label_spot(
    picture: Image, side_seam: bool, on_the_right: bool, taken: int = 0
) -> tuple[float, float]:
    body = silhouette(picture)
    height, width = body.shape
    left, top, body_width, body_height = cv2.boundingRect(body)
    middle = left + body_width // 2
    if not side_seam:
        column = np.flatnonzero(body[:, middle])
        start = int(column[0]) if len(column) else top
        return middle / width, (start + (NECK_DEPTH + NECK_STEP * taken) * body_height) / height
    row = min(height - 1, round(top + (SEAM_HEIGHT - SEAM_STEP * taken) * body_height))
    edge = _edge(body[row], middle, on_the_right)
    inward = -INSET if on_the_right else INSET
    return edge / width + inward, row / height


def _edge(row: np.ndarray, middle: int, on_the_right: bool) -> int:
    side = row[middle:] if on_the_right else row[middle::-1]
    gaps = np.flatnonzero(side == 0)
    reach = int(gaps[0]) if len(gaps) else len(side) - 1
    return middle + reach if on_the_right else middle - reach
