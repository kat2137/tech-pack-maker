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

SUBTYPES = {
    "bikini bottom": ["brazilian", "high leg", "high waist", "thong", "tie side"],
    "bikini top": ["balconette", "bandeau", "halter", "sports", "triangle", "underwired"],
    "bodysuit": ["leotard", "shapewear", "thong bodysuit", "unitard"],
    "bra": [
        "balconette", "bandeau", "bralette", "plunge", "soft cup", "sports bra", "triangle",
        "underwired",
    ],
    "briefs": ["boxer brief", "boyshort", "brief", "high waist brief", "hipster", "thong", "trunk"],
    "coat": [
        "cape", "car coat", "cocoon coat", "down coat", "duffle coat", "overcoat", "parka",
        "pea coat", "puffer coat", "raincoat", "shearling coat", "trench coat", "wrap coat",
    ],
    "corset": ["bustier", "corset top", "overbust", "underbust", "waist cincher"],
    "dress": [
        "a-line dress", "bodycon dress", "corset dress", "evening gown", "fit and flare dress",
        "halter dress", "jersey dress", "nightdress", "shift dress", "shirt dress", "slip dress",
        "smock dress", "strapless dress", "tiered dress", "wrap dress",
    ],
    "jacket": [
        "biker jacket", "blazer", "bomber", "chore jacket", "cropped jacket", "denim jacket",
        "field jacket", "fleece jacket", "harrington", "padded jacket", "puffer jacket",
        "quilted jacket", "shacket", "shell jacket", "suit jacket", "tuxedo jacket",
        "windbreaker",
    ],
    "jumpsuit": [
        "boilersuit", "denim jumpsuit", "dungarees", "jersey jumpsuit", "tailored jumpsuit",
    ],
    "knitwear": [
        "cardigan", "jumper", "knitted dress", "knitted top", "knitted vest", "polo knit",
        "turtleneck",
    ],
    "playsuit": ["beach playsuit", "jersey playsuit", "tailored playsuit"],
    "shirt": [
        "blouse", "camp collar shirt", "casual shirt", "dress shirt", "overshirt", "oxford shirt",
        "tunic", "tuxedo shirt", "western shirt",
    ],
    "shorts": [
        "bermuda shorts", "boxer shorts", "cargo shorts", "chino shorts", "cycling shorts",
        "denim shorts", "sweat shorts", "tailored shorts",
    ],
    "skirt": [
        "a-line skirt", "circle skirt", "denim skirt", "maxi skirt", "mini skirt", "pencil skirt",
        "pleated skirt", "slip skirt", "tiered skirt", "utility skirt", "wrap skirt",
    ],
    "sweatshirt": ["crew neck sweatshirt", "half zip", "hoodie", "track top", "zip hoodie"],
    "swim brief": ["swim brief", "swim trunk"],
    "swim shorts": ["board shorts", "drawstring swim shorts", "tailored swim shorts"],
    "swimsuit": [
        "cut-out swimsuit", "high leg swimsuit", "one-piece", "plunge swimsuit", "swim dress",
    ],
    "top": [
        "baby tee", "camisole", "compression top", "crop top", "halter top", "long sleeve tee",
        "peplum top", "polo shirt", "t-shirt", "tank top", "tube top", "wrap top",
    ],
    "trousers": [
        "cargo trousers", "chinos", "cigarette trousers", "culottes", "flares", "jeans",
        "joggers", "leggings", "palazzo trousers", "pyjama trousers", "suit trousers",
        "tailored trousers", "wide leg trousers",
    ],
    "waistcoat": ["gilet", "puffer gilet", "suit waistcoat", "utility vest"],
}  # fmt: skip

GARMENT_TYPES = list(SUBTYPES)

FABRICS = [
    "boucle", "cashmere wool", "compression knit", "corduroy", "cotton canvas", "cotton jersey",
    "cotton moleskin", "cotton poplin", "denim", "duchess satin", "lace", "leather", "linen",
    "lycra", "mesh", "silk satin", "suede", "velvet", "waxed cotton", "wool flannel",
    "wool gabardine",
]  # fmt: skip


def subtypes(used: Iterable[tuple[str | None, str | None]]) -> dict[str, list[str]]:
    pairs = [(kind.strip().casefold(), name) for kind, name in used if kind and name]
    return {
        kind: merged(SUBTYPES.get(kind, ()), (name for named, name in pairs if named == kind))
        for kind in merged(SUBTYPES, (kind for kind, _ in pairs))
    }


def merged(defaults: Iterable[str], used: Iterable[str | None]) -> list[str]:
    return sorted({*defaults, *(word.strip().casefold() for word in used if word)})


def assumed_fabric(name: str, entries: Iterable[Knowledge]) -> str:
    known = merged((), (entry.fabric for entry in entries))
    mentioned = [fabric for fabric in known if re.search(rf"\b{re.escape(fabric)}\b", name, re.I)]
    return max(mentioned, key=len, default="")
