# Notes — not modelled in `taxonomy.py`

Things deliberately kept out of the taxonomy. Two buckets: **user input** (captured per
garment as free text / a value, not a detectable enum) and **BOM** (belongs to the bill of
materials, which lives in the other tech-pack-maker repo).

## User input (per-garment, not a taxonomy enum)

- **Strap width** — e.g. "straps 7mm width", "loops 7mm width". A dimension, user-entered.
- **Ring type** — e.g. "normal rings", "self-closure rings". The specific ring type is
  garment-specific and user-entered; `straps.ring` only records yes/no. (See BOM for the
  ring itself.)
- **Lining relationships** — e.g. "lining comes under the yoke / waistband / sleeve hem",
  "sandwiched between the top and the lining", "bagged out into the body lining". These are
  relationships between elements, not attributes; captured as user input for now.
- **Free-text construction comments** — e.g. "lapels joined until here" (positional notes
  tied to a drawing point that don't map to any structured field).
- **Fabric ↔ element relationships** — e.g. "pocket made from lining fabric", "back yoke
  double in self", "back facing in self". Which fabric a given element is cut from is
  user-entered, not a taxonomy enum.

## BOM (bill of materials — other repo, not here)

- **Hardware** — rings, adjustment sliders, toggles, buckles, etc. These are a BOM category.
  In the taxonomy we only record the *garment-side* boolean (e.g. `straps.adjustable`);
  the physical trim (and its count/spec) lives in the BOM.
  - Rule of record: if `straps.adjustable = yes`, a **slider** is present (a BOM item).

## Derived rules (encode wherever the pipeline enforces constraints, not as detected fields)

- `straps.adjustable = yes` ⇒ slider present (BOM).
- `cup` quantity is fixed at **2** (element-level `count: 2`, not a detected attribute).
