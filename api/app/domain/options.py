import re
from collections.abc import Iterable

from app.models import Knowledge

PARTS = [
    "belt", "belt_loops", "button", "closure", "collar", "cuffs", "cups", "dart", "drape",
    "edge_finish", "elbow_patch", "epaulette", "facing", "fastener", "fly", "gathers", "gun_flap",
    "hem", "hood", "insert", "lining", "neckline", "placket", "pleat", "pocket", "seam",
    "shoulder_pads", "sleeve", "sleeve_placket", "slit", "strap", "throat_latch", "trim",
    "waistband", "yoke", "zip",
]  # fmt: skip

GARMENT_TYPES = [
    "bikini bottom", "bikini top", "bodysuit", "bra", "briefs", "coat", "dress", "jacket",
    "jumpsuit", "knitwear", "playsuit", "shirt", "shorts", "skirt", "swim brief", "swim shorts",
    "swimsuit", "top", "trousers", "waistcoat",
]  # fmt: skip

FABRICS = [
    "boucle", "cashmere wool", "compression knit", "corduroy", "cotton canvas", "cotton jersey",
    "cotton moleskin", "cotton poplin", "denim", "duchess satin", "lace", "leather", "linen",
    "lycra", "mesh", "silk satin", "suede", "velvet", "waxed cotton", "wool flannel",
    "wool gabardine",
]  # fmt: skip


def merged(defaults: Iterable[str], used: Iterable[str | None]) -> list[str]:
    return sorted({*defaults, *(word.strip().casefold() for word in used if word)})


def assumed_fabric(name: str, entries: Iterable[Knowledge]) -> str:
    known = merged((), (entry.fabric for entry in entries))
    mentioned = [fabric for fabric in known if re.search(rf"\b{re.escape(fabric)}\b", name, re.I)]
    return max(mentioned, key=len, default="")
