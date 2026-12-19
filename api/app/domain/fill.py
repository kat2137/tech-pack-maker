from dataclasses import dataclass

import cv2
import numpy as np

LONG_SIDE = 1600
CLOSE_UP_SIDE = 1200
PAPER = 245
WITH_MARGIN = 1.06
LINE_DARKNESS = 190
OPEN_OUTLINE_SHARE = 0.2
Image = np.ndarray


@dataclass(frozen=True)
class Fabric:
    color_hex: str | None = None
    swatch_png: bytes | None = None
    swatch_scale: float = 1


@dataclass(frozen=True)
class Patch:
    x: float
    y: float
    fabric: Fabric | None


def decode(png: bytes) -> Image:
    return cv2.imdecode(np.frombuffer(png, np.uint8), cv2.IMREAD_COLOR)


def encode(image: Image) -> bytes:
    return cv2.imencode(".png", image)[1].tobytes()


def cropped(image: Image, crop: dict | None) -> Image:
    height, width = image.shape[:2]
    if crop:
        left, top = round(crop["x"] * width), round(crop["y"] * height)
        right = max(left + 1, round((crop["x"] + crop["width"]) * width))
        bottom = max(top + 1, round((crop["y"] + crop["height"]) * height))
        image = image[min(top, height - 1) : bottom, min(left, width - 1) : right]
    scale = LONG_SIDE / max(image.shape[:2])
    return (
        cv2.resize(image, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
        if scale < 1
        else image
    )


def close_up(image: Image, center: tuple[float, float], radius: float) -> Image:
    reach = max(2, round(radius))
    padded = cv2.copyMakeBorder(image, *[reach] * 4, cv2.BORDER_CONSTANT, value=(255, 255, 255))
    left, top = round(center[0]), round(center[1])
    part = padded[top : top + 2 * reach, left : left + 2 * reach]
    return _sized(part)


def squared(image: Image) -> Image:
    ink = cv2.findNonZero(cv2.threshold(_gray(image), PAPER, 255, cv2.THRESH_BINARY_INV)[1])
    left, top, width, height = cv2.boundingRect(ink) if ink is not None else (0, 0, 1, 1)
    side = round(max(width, height) * WITH_MARGIN)
    drawing = image[top : top + height, left : left + width]
    above, before = (side - height) // 2, (side - width) // 2
    edges = above, side - height - above, before, side - width - before
    white = (255, 255, 255)
    square = cv2.copyMakeBorder(drawing, *edges, cv2.BORDER_CONSTANT, value=white)
    square[_gray(square) > PAPER] = white
    return _sized(square)


def _sized(square: Image) -> Image:
    shrinking = square.shape[0] > CLOSE_UP_SIDE
    method = cv2.INTER_AREA if shrinking else cv2.INTER_CUBIC
    return cv2.resize(square, (CLOSE_UP_SIDE, CLOSE_UP_SIDE), interpolation=method)


def outlined(drawing: Image) -> Image:
    silhouette = _silhouette(_lines(drawing), _gap(drawing))
    contours = cv2.findContours(silhouette, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)[0]
    paper = np.full_like(drawing, 255)
    thickness = max(2, _gap(drawing))
    return cv2.drawContours(paper, contours, -1, (0, 0, 0), thickness, cv2.LINE_AA)


def outline_closed(drawing: Image) -> bool:
    silhouette = _silhouette(_lines(drawing), _gap(drawing))
    ink = cv2.findNonZero(_lines(drawing))
    if ink is None:
        return False
    _, _, width, height = cv2.boundingRect(ink)
    return cv2.countNonZero(silhouette) > OPEN_OUTLINE_SHARE * width * height


def filled(drawing: Image, base: Fabric | None, patches: list[Patch]) -> Image:
    lines, gap = _lines(drawing), _gap(drawing)
    silhouette = _silhouette(lines, gap)
    cloth = np.full_like(drawing, 255)
    _paint(cloth, silhouette, base)
    for patch in patches:
        _paint(cloth, _area(lines, silhouette, gap, patch), patch.fabric)
    return cv2.multiply(cloth, drawing, scale=1 / 255)


def _gray(image: Image) -> Image:
    return cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)


def _lines(drawing: Image) -> Image:
    return cv2.threshold(_gray(drawing), LINE_DARKNESS, 255, cv2.THRESH_BINARY_INV)[1]


def _gap(drawing: Image) -> int:
    return max(1, round(max(drawing.shape[:2]) * 0.002))


def _grown(mask: Image, by: int) -> Image:
    return cv2.dilate(mask, cv2.getStructuringElement(cv2.MORPH_RECT, (2 * by + 1, 2 * by + 1)))


def _flooded(walls: Image, seed: tuple[int, int]) -> Image:
    height, width = walls.shape
    barrier = np.zeros((height + 2, width + 2), np.uint8)
    barrier[1:-1, 1:-1] = np.minimum(walls, 1)
    flags = 4 | cv2.FLOODFILL_MASK_ONLY | (255 << 8)
    cv2.floodFill(walls.copy(), barrier, seed, 0, flags=flags)
    return cv2.compare(barrier[1:-1, 1:-1], 255, cv2.CMP_EQ)


def _silhouette(lines: Image, gap: int) -> Image:
    margin = gap + 1
    padded = cv2.copyMakeBorder(lines, *[margin] * 4, cv2.BORDER_CONSTANT, value=0)
    paper = _grown(_flooded(_grown(padded, gap), (0, 0)), gap)
    return cv2.bitwise_or(cv2.bitwise_not(paper)[margin:-margin, margin:-margin], lines)


def _area(lines: Image, silhouette: Image, gap: int, patch: Patch) -> Image:
    height, width = lines.shape
    seed = min(width - 1, int(patch.x * width)), min(height - 1, int(patch.y * height))
    walls = _grown(lines, gap)
    if not walls[seed[1], seed[0]]:
        return cv2.bitwise_and(_grown(_flooded(walls, seed), gap + 1), silhouette)
    if not lines[seed[1], seed[0]]:
        return cv2.bitwise_and(_grown(_flooded(lines, seed), 1), silhouette)
    return np.zeros_like(lines)


def _paint(cloth: Image, area: Image, fabric: Fabric | None) -> None:
    if fabric and fabric.swatch_png:
        cv2.copyTo(
            _tiled(decode(fabric.swatch_png), cloth.shape[:2], fabric.swatch_scale), area, cloth
        )
    elif fabric and fabric.color_hex:
        cv2.copyTo(np.full_like(cloth, _bgr(fabric.color_hex)), area, cloth)
    else:
        cv2.copyTo(np.full_like(cloth, 255), area, cloth)


def _bgr(color_hex: str) -> tuple[int, int, int]:
    red, green, blue = bytes.fromhex(color_hex[1:])
    return blue, green, red


def _tiled(swatch: Image, size: tuple[int, int], scale: float) -> Image:
    height, width = size
    cover = max(height / swatch.shape[0], width / swatch.shape[1]) * scale
    tile_size = [max(2, round(side * cover + 0.5)) for side in (swatch.shape[1], swatch.shape[0])]
    tile = cv2.resize(swatch, tile_size, interpolation=cv2.INTER_AREA)
    bottom, right = max(0, height - tile.shape[0]), max(0, width - tile.shape[1])
    return cv2.copyMakeBorder(tile, 0, bottom, 0, right, cv2.BORDER_REFLECT)[:height, :width]
