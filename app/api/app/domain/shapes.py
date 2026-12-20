from app.models import Point, Stroke
from app.schemas import Placement


def _inside(value: float) -> float:
    return min(1.0, max(0.0, value))


def placed_point(point: Point, place: Placement, aspect: float) -> Point:
    across = (0.5 - point.x if place.mirrored else point.x - 0.5) * place.size
    down = (point.y - 0.5) * place.size * aspect
    return Point(x=_inside(place.x + across), y=_inside(place.y + down))


def placed_stroke(stroke: Stroke, place: Placement, aspect: float) -> Stroke:
    points = [placed_point(point, place, aspect) for point in stroke.points]
    return stroke.model_copy(update={"points": points})
