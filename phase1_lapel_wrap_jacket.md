# Phase 1 — Schema reality check: LAPEL WRAP JACKET (SS26, dirty navy)

Decomposition of every construction caption into **located elements with per-attribute
values**, scored against the current `taxonomy.py`. Captions that don't decompose cleanly
are logged, not patched. This pack is a **wrap jacket built around a lapel + facing
assembly** — it stresses exactly the parts of the schema that are weakest.

Status legend:
- ✅ **CLEAN** — fits existing taxonomy, no gap
- 🟡 **PARTIAL** — primary element fits, but a qualifier (distance / extent / subtype) is lost
- 🔴 **BREAKS** — needs a new element/attribute, or is a relationship that has no field at all

Headline: of **37 construction captions, 2 decompose fully cleanly**. The rest expose a gap.
That is the expected — and useful — result of doing this now.

---

## Page 2 — DRAWING 1 & 2 (FRONT / BACK)

| # | Caption | Decomposition | Status | Break category |
|---|---------|---------------|--------|----------------|
| C1 | LAPELS BAGGED OUT W FACING | `lapel.finish = bagged out`; `lapel.facing = yes` | 🔴 | **new element** `lapel`, `facing`; finish field |
| C2 | FACING FOLDED IN AND TOPSTITCHED | `facing.finish = folded in`; `facing.topstitched = yes` | 🔴 | compound (2 ops) + **new element** `facing` |
| C3 | HEMLINE FOLDED INWARDS + TOPSTITCHED 1MM FROM THE EDGE | `hem.type = folded`; `hem.topstitched = yes`; `hem.stitch_distance = 1mm` | 🟡 | compound + **embedded measurement**; `hem` has no `topstitched`/distance |
| C4 | LAPEL + FACING WITH HIDDEN BUTTONS | `button.concealed = yes` behind `lapel`/`facing` | 🔴 | **relationship** (buttons hidden under lapel) + `button.concealed` missing |
| C5 | NO SIDE SEAMS | `seam.location = side`; `seam.present = no` | 🔴 | **new element** `seam` (absence otherwise handled by `present:no`) |
| C6 | COLLAR + LAPEL FACING FUSED | `collar.fused = yes` ✅; `facing.fused = yes` | 🔴 | **compound across two elements**; collar half clean, facing new |
| C7 | FLAT DENIM STITCH | `seam.finish = flat-felled / denim topstitch` | 🔴 | **new element** `seam` + seam-finish vocab; location ambiguous |
| C8 | FRONT SHOULDER SEAM ON TOP OF THE BACK | `seam.location = shoulder`; front panel overlaps back | 🔴 | **relationship** (layer/assembly order) + `seam` |
| C9 | NO PLACKET | `placket.present = no` | ✅ | — |
| C10 | CONCEALED BUTTONHOLES ATTACHED TO THE 2ND FACING ON THE LEFT | `button.buttonholes = yes`; `concealed = yes`; `side = left`; attached-to 2nd facing | 🔴 | **relationship** + **asymmetry** (L/R) + facing index |
| C11 | 3 BUTTONS ON THE RIGHT | `button.present = yes`; `count = 3`; `side = right` | 🔴 | **count** + **asymmetry**; neither exists |

## Page 3 — DRAWING 3, 4 & 5 (COLLAR / LABEL, CLOSED / OPEN)

| # | Caption | Decomposition | Status | Break category |
|---|---------|---------------|--------|----------------|
| C12 | BUTTON HANDSEWN TO RIGHT LAPEL | `button.attachment = handsewn`; `location = lapel`; `side = right` | 🔴 | new attr `attachment` + location(lapel) + asymmetry |
| C13 | BUTTONHOLE ON LEFT LAPEL ON 45° | `button.buttonholes = yes`; `location = lapel`; `side = left`; `angle = 45°` | 🔴 | **embedded measurement** (angle) + asymmetry |
| C14 | COLLAR FUSED AND BAGGED OUT | `collar.fused = yes` ✅; `collar.collar finish = bagged out` ✅ | ✅ | compound, but **both values exist** → clean |
| C15 | HANGER LOOP ON CB COLLAR STAND | `hanger_loop.present = yes`; `location = CB collar stand` | 🔴 | **new element** `hanger loop` + location relationship |
| C16 | COLLAR STAND IS ONE PIECE WITH LAPEL FACING | collar stand ⟷ lapel facing cut as one piece | 🔴 | **relationship** (part consolidation) — no field |
| C17 | BACK COLLAR TOPSTITCHED 1MM UNTIL SHOULDER SEAMS | `collar.topstitched = yes` ✅; `distance = 1mm`; extent "until shoulder seams" | 🟡 | embedded measurement + **extent qualifier** |
| C18 | COLLAR STAND/LAPEL TOPSTITCHED 1MM | `collar.topstitched = yes`; `lapel.topstitched = yes`; `distance = 1mm` | 🔴 | compound (2 elements) + embedded measurement |
| C19 | INSIDE LAPEL TUCKED TO OUTSIDE | inside lapel layer tucked to outside | 🔴 | **relationship** + **layer** (inside/outside) concept |
| C20 | INSIDE LAPEL BAGGED OUT | `lapel.layer = inside`; `lapel.finish = bagged out` | 🔴 | new element `lapel` + layer + finish |
| C21 | HEM FOLDED INSIDE AND EDGESTITCHED OVER THE LAPEL | `hem.type = folded`; `hem.finish = edgestitched`; over lapel | 🔴 | compound + **relationship** (over lapel) + edgestitch vocab |
| C22 | BUTTONS BAGGED OUT BETWEEN OUTSIDE & FACING | button placket bagged out between shell & facing layers | 🔴 | **relationship** (between two layers) + finish |
| C23 | OUTSIDE LAPEL BAGGED OUT | `lapel.layer = outside`; `lapel.finish = bagged out` | 🔴 | new element `lapel` + layer + finish |
| C24 | LAPELS JOINED UNTIL HERE | two lapels joined up to a marked point | 🔴 | **relationship** + **extent** ("until here" → drawing coord) |
| C25 | LABEL — CB COLLAR STAND, 2 CM APART | `label.type = brand/size`; `location = CB collar stand`; `spacing = 2cm` | 🔴 | **new element** `label` + embedded measurement |

## Page 4 — DRAWING 6, 7 & 8 (OUTSIDE POCKET / INSIDE VIEW / SLEEVE 'PLACKET')

| # | Caption | Decomposition | Status | Break category |
|---|---------|---------------|--------|----------------|
| C26 | EDGESTITCH (pocket) | `pocket.finish = edgestitch` | 🔴 | **edgestitch not representable** (only `topstitched` bool) |
| C27 | BARTACK (pocket) | `bartack.present = yes`; `location = pocket opening` | 🔴 | **new element/attr** `bartack` |
| C28 | TOPSTITCH 1CM (pocket) | `pocket.topstitched = yes` ✅; `distance = 1cm` | 🟡 | embedded measurement |
| C29 | BOTTOM FOLDED AND STITCHED INWARDS (pocket) | `pocket.edge_finish = folded inwards + stitched` | 🔴 | compound + missing pocket edge-finish |
| C30 | RING SNAPS (inside pocket) | `button.type = snap` ✅; `location = internal pocket` | 🟡 | "ring" subtype lost; location relationship |
| C31 | S/A FOLDED INWARDS AND EDGESTITCHED | seam-allowance finish: folded in + edgestitched | 🔴 | compound + **no S/A finish field** |
| C32 | TOP FOLDED INWARDS AND TOPSTITCHED (pocket) | `pocket` top edge folded in + topstitched | 🔴 | compound + pocket edge-finish |
| C33 | S/A FOLDED OUTWARDS AND TOPSTITCHED (sleeve placket) | `sleeve placket` S/A folded out + topstitched | 🔴 | compound + missing S/A finish on `sleeve placket` |
| C34 | S/A FOLDED INWARDS AND TOPSTITCHED (sleeve placket) | `sleeve placket` S/A folded in + topstitched | 🔴 | compound + missing S/A finish |
| C35 | EDGESTITCH (sleeve) | sleeve/cuff `finish = edgestitch` | 🔴 | edgestitch vocab |
| C36 | CUFF HEM FUSED + BAGGED OUT | `cuffs.fused = yes`; `cuffs.finish = bagged out` | 🔴 | compound + **`cuffs` has no `fused` / finish** |
| C37 | BARTACK (sleeve placket) | `bartack.present = yes`; `location = sleeve placket` | 🔴 | new element/attr `bartack` |

---

## Explicitly OUT OF SCOPE for construction-caption decomposition

- **Page 5 — all 22 measurement points** (back height, sleeve length, cuff depth, lapel
  depth, pocket dims, ring-snap-to-side, hanging-loop length, …). These are
  element-anchored **dimensions with tolerance** — belongs to the Phase 3 measurement
  model, which the taxonomy has no slot for. Note they *reference* elements the schema
  doesn't have yet (lapel, hanger loop).
- **Page 4 — BOM table** (Japanese washed cotton canvas / fusing positions / cream 4-hole
  buttons 14mm / ring snaps 10mm ×4 / brand+size labels / grey thread 120). This is a
  bill-of-materials view. It *partially* projects onto element attributes (fused positions,
  button type/size/count, snap count) but is a different structure — a trims/materials
  table, not a located construction spec.
- **View labels** — FRONT / BACK / COLLAR / CLOSED / OPEN / INSIDE VIEW / OUTSIDE POCKET —
  are drawing/view metadata, not construction.
- **Standalone "2 CM" callouts** on pages 3–4 → measurements.

---

## Required taxonomy changes (the exit-criteria list)

### New elements
1. **`lapel`** — the pack is built around it. Needs: `present`, `layer` (inside / outside),
   `finish` (bagged out / …), `facing` (yes/no), `fused`, `topstitched`. Relationship to
   collar stand (see below).
2. **`facing`** — front facing, lapel facing, **2nd facing**. Needs: `present`,
   `location` (front / lapel / collar), `finish` (folded in / bagged out), `fused`,
   `topstitched`, and an **index** (1st / 2nd) — the hidden-button construction depends on
   *which* facing.
3. **`seam`** — needs `present` (for "NO SIDE SEAMS"), `location` (side / shoulder / CB /
   armhole), `finish` (flat-felled a.k.a. "flat denim stitch" / pressed open / pressed flat
   / overlocked / topstitched / edgestitched), and a **layering** relation
   (front-on-top-of-back). This is the `seam` element Phase 0 named but that isn't in the
   file yet.
4. **`hanger loop`** (a.k.a. hanging loop) — `present`, `location`. Also measured on page 5.
5. **`label`** — `type` (brand / size), `location`, `spacing`.
6. **`bartack`** — `present`, `location`. Could be an attribute rather than an element.

### New attributes on existing elements
- **`button`**: `count` (int), `side` (left / right), `attachment` (sewn-on / handsewn /
  bagged out), `concealed` (yes/no), `size` (mm); buttonhole `angle`; buttonhole
  `attached_to` (facing reference). Preserve **snap "ring"** subtype.
- **`cuffs`**: add `fused` and a `finish` field (bagged out) — both missing today.
- **`hem`**: add `topstitched`, `finish` (edgestitched), `stitch_distance`, and a
  layer relation (over lapel).
- **`pocket`**: `edge_finish` (folded + edge/topstitched), `bartack` (yes/no),
  `stitch_distance`.
- **`sleeve placket`**: seam-allowance `finish` (folded in/out + top/edgestitched).

### Structural changes this pack forces (Phase 3)
These are the ones that will **invalidate parts of the Excalidraw board** — flagged now on purpose:

- **A. Stitch/finish as a typed value, not per-element booleans.** Distinguish
  `topstitch` vs `edgestitch` vs `bartack`, each with an optional **distance** (1mm / 1cm).
  A shared FINISH enum should also carry `bagged out`, `fused`, `folded in/out`,
  `pressed open/flat`. Today `topstitched: yes/no` silently drops the 1mm/1cm and the
  edge-vs-top distinction.
- **B. Relationship representation — the biggest gap.** None of these are attributes;
  they are edges *between* elements: "collar stand one piece with lapel facing",
  "front shoulder seam on top of back", "hem edgestitched over the lapel",
  "buttons bagged out between outside & facing", "buttonholes attached to the 2nd facing",
  "lapels joined until here". At least 6 captions here need this.
- **C. Layer / inside–outside concept.** inside lapel vs outside lapel; shell vs facing.
  Several captions modify a specific layer.
- **D. Left/right asymmetry.** This is a wrap jacket — buttons on the right, buttonholes on
  the left. `garment.side` (front/back) doesn't cover it; needs a L/R axis on trims.
- **E. Count on `multiple:True` elements** (3 buttons, 4 snaps). No count field today.
- **F. Extent / visibility qualifiers.** "until shoulder seams", "until here",
  "45°", and the "(visible inside only)"-type qualifier the plan predicted.
- **G. Measurements** — element-anchored dimensions with tolerance (page 5). Out of scope
  now; noted for Phase 3.

### Cheap wins already confirmed clean
- `present: no` correctly captures absence — **NO PLACKET** (C9) is fully clean, and
  **NO SIDE SEAMS** (C5) will be once `seam` exists.
- `collar.fused` + `collar.collar finish = bagged out` already express **C14** with no gap —
  evidence the collar element is in good shape.
