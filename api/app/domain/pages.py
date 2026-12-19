from app.models import PageKind, View

OUTSIDE = [View.FRONT, View.BACK]
INSIDE = [View.INNER_FRONT, View.INNER_BACK]

STANDARD_PAGES = {
    PageKind.FLATS: "Technical specification",
    PageKind.CONSTRUCTION: "Construction details",
    PageKind.INTERNAL_BOM: "Internal view & bill of materials",
    PageKind.MEASUREMENTS: "Measurements",
    PageKind.LABELS: "Label specification",
}

PAGE_VIEWS = {
    PageKind.FLATS: OUTSIDE,
    PageKind.CONSTRUCTION: OUTSIDE,
    PageKind.INTERNAL_BOM: INSIDE,
    PageKind.MEASUREMENTS: OUTSIDE,
    PageKind.LABELS: OUTSIDE,
    PageKind.COLORWAYS: OUTSIDE,
}


def views_on(kind: PageKind) -> list[View]:
    return PAGE_VIEWS.get(kind, [])
