import cv2
import numpy as np

from app.domain.fill import decode

SEARCH_SIZE = 600
INK_DARKNESS = 235
JOIN_SHARE = 0.006
MIN_HEIGHT_SHARE = 0.4
MIN_WIDTH_TO_HEIGHT = 0.12
MIN_AREA_SHARE = 0.15
FRAME_INK_SHARE = 0.06
FRAMED_HEIGHT_SHARE = 0.25
HEADER_WIDTH_SHARE = 0.8
HEADER_SHAPE = 3
MOST_FIGURES = 4
MARGIN = 0.01


def suggested_figures(png: bytes) -> list[dict[str, float]]:
    gray = cv2.cvtColor(decode(png), cv2.COLOR_BGR2GRAY)
    scale = min(1, SEARCH_SIZE / max(gray.shape))
    small = cv2.resize(gray, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    ink = cv2.threshold(small, INK_DARKNESS, 255, cv2.THRESH_BINARY_INV)[1]
    reach = max(3, round(max(small.shape) * JOIN_SHARE))
    joined = cv2.dilate(ink, np.ones((reach, reach), np.uint8))
    stats = cv2.connectedComponentsWithStats(joined)[2][1:]
    if not len(stats):
        return []
    garments = [
        row
        for row in stats
        if not _is_line(row)
        and not _is_header(row, small.shape[1])
        and not _frames_others(row, stats)
    ]
    if not garments:
        return []
    tallest = max(row[cv2.CC_STAT_HEIGHT] for row in garments)
    roomiest = max(_box_area(row) for row in garments)
    figures = [
        row
        for row in garments
        if row[cv2.CC_STAT_HEIGHT] >= MIN_HEIGHT_SHARE * tallest
        and _box_area(row) >= MIN_AREA_SHARE * roomiest
    ]
    largest = sorted(figures, key=_box_area, reverse=True)[:MOST_FIGURES]
    return [_fractions(row, small.shape) for row in sorted(largest, key=lambda row: row[0])]


def _box_area(row: np.ndarray) -> int:
    return int(row[cv2.CC_STAT_WIDTH]) * int(row[cv2.CC_STAT_HEIGHT])


def _is_line(row: np.ndarray) -> bool:
    return row[cv2.CC_STAT_WIDTH] < MIN_WIDTH_TO_HEIGHT * row[cv2.CC_STAT_HEIGHT]


def _is_header(row: np.ndarray, page_width: int) -> bool:
    left, top, width, height = row[:4]
    return top <= 1 and width > HEADER_WIDTH_SHARE * page_width and width > HEADER_SHAPE * height


def _frames_others(row: np.ndarray, stats: np.ndarray) -> bool:
    left, top, width, height = row[:4]
    inside = [
        other
        for other in stats
        if other[0] > left
        and other[1] > top
        and other[0] + other[2] < left + width
        and other[1] + other[3] < top + height
    ]
    hollow = row[cv2.CC_STAT_AREA] < FRAME_INK_SHARE * _box_area(row)
    return any(
        _box_area(other) > MIN_AREA_SHARE * _box_area(row)
        or (hollow and other[cv2.CC_STAT_HEIGHT] > FRAMED_HEIGHT_SHARE * height)
        for other in inside
    )


def _fractions(row: np.ndarray, shape: tuple[int, int]) -> dict[str, float]:
    height, width = shape
    left, top, box_width, box_height = (int(value) for value in row[:4])
    x, y = max(0, left / width - MARGIN), max(0, top / height - MARGIN)
    return {
        "x": x,
        "y": y,
        "width": min(1, (left + box_width) / width + MARGIN) - x,
        "height": min(1, (top + box_height) / height + MARGIN) - y,
    }
