from collections.abc import Iterable

from app.models import (
    Callout,
    Gender,
    Knowledge,
    KnowledgeFields,
    KnowledgeKind,
    Material,
    MaterialRole,
    Origin,
    Style,
)


def _same(left: str | None, right: str | None) -> bool:
    return (left or "").strip().casefold() == (right or "").strip().casefold()


def main_material(materials: Iterable[Material]) -> Material | None:
    return next((item for item in materials if item.role == MaterialRole.MAIN), None)


def rank(
    entries: Iterable[Knowledge],
    *,
    elements: set[str],
    garment_type: str,
    fabric: str,
    subtype: str = "",
    gender: Gender | None = None,
    other_fabrics: bool = False,
) -> list[Knowledge]:
    def fits(entry: Knowledge) -> bool:
        return not entry.fabric or _same(entry.fabric, fabric)

    matching = [
        entry
        for entry in entries
        if (entry.element is None or entry.element in elements)
        and (not entry.garment_type or _same(entry.garment_type, garment_type))
        and (fits(entry) or (other_fabrics and entry.garment_type))
    ]

    def agrees(entry: Knowledge) -> int:
        same_subtype = not entry.subtype or _same(entry.subtype, subtype)
        same_gender = entry.gender in (None, Gender.UNISEX, gender) or not gender
        return same_subtype + same_gender

    return sorted(
        matching, key=lambda entry: (fits(entry), agrees(entry), _strength(entry)), reverse=True
    )


def _strength(entry: Knowledge) -> tuple[int, bool, int]:
    narrowing = (entry.element, entry.garment_type, entry.fabric, entry.subtype)
    gendered = entry.gender not in (None, Gender.UNISEX)
    return sum(map(bool, narrowing)) + gendered, entry.reviewed, entry.seen_in


def identity(entry: KnowledgeFields) -> tuple[str, str | None, str, str]:
    return (
        entry.kind,
        entry.element,
        (entry.garment_type or "").casefold(),
        entry.text.casefold(),
    )


def learn_from(
    style: Style, callouts: Iterable[Callout], fabric: str, known: Iterable[Knowledge]
) -> list[KnowledgeFields]:
    seen = {(entry.element, entry.text.casefold()) for entry in known}
    fresh = {
        (callout.element, callout.text.casefold()): callout
        for callout in callouts
        if callout.element and callout.text
    }
    return [
        KnowledgeFields(
            kind=KnowledgeKind.CALLOUT,
            text=callout.text,
            element=callout.element,
            garment_type=style.garment_type or None,
            subtype=style.subtype or None,
            gender=style.gender,
            fabric=fabric or None,
            origin=Origin.EXTRACTED,
            source_ref=" ".join(filter(None, (style.season, style.name)))[:200],
        )
        for key, callout in fresh.items()
        if key not in seen
    ]
