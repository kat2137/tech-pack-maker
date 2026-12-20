from typing import Any

from app.models import Checked, Source

NOT_CONTENT = {
    "source",
    "confirmed",
    "position",
    "lines",
    "targets",
    "strokes",
    "marker_width",
    "marker_angle",
}


def needs_check(row: Checked) -> bool:
    return row.source == Source.INFERRED and not row.confirmed


def after_edit(before: dict[str, Any], after: dict[str, Any]) -> dict[str, Any]:
    changed = any(after[key] != before[key] for key in after.keys() - NOT_CONTENT)
    if changed and "source" in after:
        return {**after, "source": Source.MANUAL, "confirmed": True}
    return after
