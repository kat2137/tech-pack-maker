import cv2
import numpy as np

from app.domain.fill import decode

SEARCH_SIZE = 600
INK_DARKNESS = 235
JOIN_SHARE = 0.012
MIN_HEIGHT_SHARE = 0.4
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
    tallest = stats[:, cv2.CC_STAT_HEIGHT].max()
    figures = [row for row in stats if row[cv2.CC_STAT_HEIGHT] >= MIN_HEIGHT_SHARE * tallest]
    largest = sorted(figures, key=lambda row: row[cv2.CC_STAT_AREA], reverse=True)[:MOST_FIGURES]
    return [_fractions(row, small.shape) for row in sorted(largest, key=lambda row: row[0])]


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
