# Phase 1 — Schema reality check: 8-pack batch

Same decomposition angle as the Lapel Wrap Jacket, applied to 8 packs / 9 styles:
One Piece Swimsuit, Cropped Jacket, ARIA dress, BUDAPEST swimsuit, JOELLE Atlas
playsuit, City Girl Shirt, Perpetuelle Jeans, Strode Eye/Wax Jacket.

Scored against the current `taxonomy.py` (post lapel-wrap edits). Legend:
✅ clean · 🟡 primary element fits, qualifier lost · 🔴 needs new element/attr or is a relationship.
Measurement tables and BOM/trim tables are **out of scope** (Phase 3) for every pack;
noted once here, not repeated per row.

The value at this sample size is the **cross-pack pattern**, so that's the last section.

---

## 1. One Piece Swimsuit (Recondition) — swimwear, stretch

| Caption | Decomposition | Status |
|---|---|---|
| INSIDE FULLY LINED | `lining.present=yes` (scope "fully" lost) | ✅ |
| SIDE SEAMS TOPSTITCHED TOGETHER ON THE SEAM | `seam{location:side, type:topstitched}` | 🟡 |
| NECKLINE / LEGLINE / SIDE SEAMS OVERLOCKED WITH SWIMWEAR RUBBER AND BAGGED OUT | edge finish = overlock + rubber-elastic + bagged out | 🔴 finish vocab; `legline`/`backline` locations |
| STRAP END LOOPED THROUGH A NORMAL AND SECURED WITH BARTACK AT THE SLIDER | `straps` + ring("normal") + slider + bartack + looped-through | 🔴 hardware (ring/slider) + bartack + relationship |
| BACK STRAP LOOPED THROUGH THE RING AND ADJUSTMENT SLIDER, SECURED WITH BARTACK | same | 🔴 |
| 1CM LOOP BAGGED OUT INTO APEX | loop + apex + bagged out + 1cm | 🔴 loop, apex |
| CF OF BOTH CUPS HAS 1CM LOOP FOR THE SELF-CLOSURE RING | cup + loop + ring(self-closure) | 🔴 cup, ring |
| APEX & STRAP RINGS ARE NORMAL RINGS / BOTH RINGS ARE SELF-CLOSURE | rings, type normal / self-closure | 🔴 ring hardware |
| ROULEAU STRAPS ON THE BACK WITH AN ADJUSTMENT SLIDER | `straps.type=rouleau` ✅ + slider | 🟡 |
| UNDERBAND SEAM HAS A CHANNEL FOR ELASTIC STRAP TO COME THROUGH | underband + channel/casing + elastic + relationship | 🔴 underband, channel |
| CUPS FULLY BAGGED OUT | cup + bagged out | 🔴 cup |

## 2. Cropped Jacket (Recondition) — denim, stitch-heavy

| Caption | Decomposition | Status |
|---|---|---|
| HEM 4CM FOLDED IN AND SECURED WITH DOUBLE TOPSTITCH | `hem{type:folded, topstitched:yes}` + double-topstitch + 4cm | 🟡 stitch-type + measurement |
| SHOULDER / SLEEVE / ARMHOLE SEAM PRESSED FLAT, EDGES OVERLOCKED + TOPSTITCH ON BOTH SIDES | `seam{location:…, type:pressed flat}` + overlocked + topstitch both sides | 🔴 compound (3 ops) seam finish |
| CB SEAM TWIN NEEDLE TOPSTITCH | `seam{location:center back, type:topstitched}` + twin-needle | 🟡 stitch type |
| COLLAR EDGE TWIN NEEDLE TOPSTITCH | `collar.topstitched=yes` + twin-needle | 🟡 |
| COLLAR STAND TOPSTITCHED WITH A SINGLE LINE STITCH | `collar.collar stand` + single-needle | 🟡 |
| BACK YOKE DOUBLE IN SELF, FINISHED WITH TWIN NEEDLE TOPSTITCH | `yoke{double:yes, topstitched:yes}` ✅ + "in self" (material op) + twin-needle | 🟡 |
| POCKET TOPSTITCHED WITH TWIN NEEDLE | `pocket.topstitched=yes` + twin-needle | 🟡 |
| POCKET EDGE FOLDED IN AND TOPSTITCHED WITH TWIN NEEDLE | pocket edge-finish + twin-needle | 🔴 pocket edge-finish |
| CUFF FOLDED IN TO CREATE A 1CM ELASTIC TUNNEL | cuffs + channel/casing + elastic + 1cm | 🔴 channel |
| ELASTIC PULLER WITH A TOGGLE | drawstring + toggle | 🔴 toggle |
| 1CM LONG BUTTONHOLE | `button.buttonholes=yes` + 1cm | 🟡 measurement |
| BODICE AND SLEEVES FULLY LINED | lining scope (bodice+sleeves) | 🔴 lining scope |
| ARMHOLE / SHOULDERS TOPSTITCHED WITH SINGLE NEEDLE | seam + single-needle | 🟡 |
| CF ZIP TOPSTITCHED | `zip.topstitched=yes` ✅ | ✅ |
| FRONT FACING TOPSTITCHED WITH A SINGLE NEEDLE | facing + single-needle | 🔴 facing element |
| HEM FOLDED OVER THE FACING | hem + relationship (over facing) | 🔴 relationship |
| 1CM CHANNEL FOR THE ELASTIC, TOPSTITCH VISIBLE ON THE OUTSIDE | channel + visibility qualifier + 1cm | 🔴 channel + visibility |
| HEM SEAM TOPSTITCHED (VISIBLE INSIDE ONLY) | hem + visibility qualifier | 🔴 visibility |
| LINING COMES UNDER THE SLEEVE HEM / UNDER YOKE | relationship (lining layering) | 🔴 relationship |

## 3. ARIA dress (silk, prose-style spec)

| Caption | Decomposition | Status |
|---|---|---|
| pin hem 5mm | `hem.type=pin` ✅ + 5mm | ✅ |
| princess line seams | `seam.location=princess` ✅ | ✅ |
| CB seam / french side seams | `seam{center back}` / `seam{side, type:french}` ✅ | ✅ |
| front slit | slit (front) | 🔴 slit feature |
| gathers on the waist | gathers | 🔴 gathers |
| concealed zip from top back, 27cm, through waistline seam to skirt | `zip{type:concealed}` ✅ + path spanning seams | 🔴 zip path/relationship |
| pockets made from lining fabric, opening 15cm, secured with bartack | pocket + material(lining) + opening + bartack | 🔴 pocket material + bartack |
| top fully lined and fused, pink 100% cotton | lining scope(top) + fused + lining material | 🔴 |
| straps 7mm width, attached in line with the princess seams | `straps` + width + relationship (aligned to princess seam) | 🔴 strap width + relationship |
| loops 7mm width, 2cm folded in half | loops + measurement | 🔴 loops element |
| straps tied on back through loops, knotted at CB / go through loops to fasten | closure relationship (functional) | 🔴 relationship |
| straps and loops sandwiched between the top and the lining, no stitches visible | relationship (sandwiched) + visibility (no stitches) | 🔴 relationship + visibility |
| size label / care label attached here (15cm below pocket) | label + position | 🔴 label element |

## 4. BUDAPEST swimsuit (Swish Room) — stretch, colourblocked

| Caption | Decomposition | Status |
|---|---|---|
| NECKLINE / UNDERARM / STRAPS / BACKLINE / LEGLINE OVERLOCKED + ELASTICATED AND BAGGED OUT | edge finish (overlock + elastic + bagged out) at various locations | 🔴 finish vocab; underarm/backline/legline locations |
| SIDE SEAMS OVERLOCKED AND BAGGED OUT | `seam{side}` + finish | 🔴 finish |
| BUST DARTS OVERLOCKED | `darts{placement:bust}` ✅ + overlocked | 🟡 |
| CUPS LINED WITH INSERTIBLE PAD POCKETS | cup + pad pocket | 🔴 cup |
| CUP POCKET OPENING FINISHED OFF WITH COVERSTITCH | cup pocket + coverstitch | 🔴 cup + coverstitch |
| LINING DARTS OVERLOCKED | darts on the **lining** + overlocked | 🔴 element-on-lining relationship |
| LINING JOINED AT / CLOSED ON THE GUSSET | gusset + lining relationship | 🔴 gusset |
| CUP AND CUP POCKET SEAM BAGGED OUT INTO THE BODY LINING | cup + relationship (bagged out into lining) | 🔴 |
| LABEL L/SIDE INSERTED INTO THE SIDE SEAM 7CM UP FROM THE LEGLINE | label + location + side(L) + 7cm | 🔴 label |
| INSIDE FULLY LINED | `lining.present=yes` | ✅ |

## 5. JOELLE Atlas playsuit — stretch jumpsuit + cape

| Caption | Decomposition | Status |
|---|---|---|
| SHOULDER / SIDE / GUSSET SEAM OVERLOCKED | `seam{…, type:overlocked}` (gusset = new location) | 🟡 / 🔴 gusset |
| TOP BACK / BACKLINE FOLDED IN WITH HEAT SEAL | heat-seal finish + back edge | 🔴 heat seal |
| ARMHOLE FINISHED WITH HEAT SEAL | armhole + heat seal | 🔴 |
| BACK RUCHING WITH FRAMILON AND OVERLOCK | ruching + framilon (elastic) + overlock | 🔴 ruching + framilon |
| LEGLINE HEM FOLD 2CM, FINISHED WITH COVERSTITCH | `hem{leg}` + coverstitch + 2cm | 🔴 coverstitch on hem |
| CAPE ATTACHED TO THE NECKLINE | cape (sub-garment) attached to neckline | 🔴 component attachment relationship |
| CAPE HEM FOLDED IN WITH HEAT SEAL | cape hem + heat seal | 🔴 |
| NECKLINE ATTACHED BY COVERSTITCH, S/A IN BETWEEN THE BODYSUIT OUTSIDE AND CAPE INSIDE | coverstitch + relationship (S/A sandwiched between layers) | 🔴 |
| SIDE SEAMS OVERLOCKED, TOPSTITCHED TOWARDS THE SIDE | seam + stitch **direction** qualifier | 🔴 direction qualifier |
| LOGO HANDSEWN ON THE L/SIDE CHEST | logo/branding + handsewn + side(L) | 🔴 logo element |

> ⚠️ **Data conflict inside this pack:** p2 says "metal logo **sewn** on **r/side** chest";
> p3 says "logo **handsewn** on **l/side** chest". A caption pipeline must surface this,
> not silently pick one.

## 6. City Girl Shirt — tailored, mostly clean (validates recent edits)

| Caption | Decomposition | Status |
|---|---|---|
| COLLAR STAND / COLLAR LEAF / BACK YOKE TOPSTITCHED | `collar` / `yoke` topstitched ✅ | ✅ |
| SHOULDER SEAM FLAT FELLED | `seam{shoulder, type:flat-felled}` ✅ | ✅ |
| SLEEVE SIDE SEAM / FRENCH SEAMS ON SIDES | `seam{…, type:french}` ✅ | ✅ |
| BOTTOM HEM DOUBLE TURN | `hem.type=double folded` ✅ | ✅ |
| CUFFS / COLLAR (+STAND) LIGHTWEIGHT FUSED | `cuffs.fused` / `collar.fused` ✅ + weight(lightweight) | 🟡 fusing weight |
| FRONT / BACK DART LOCKSTITCHED | `darts{placement:front/back}` ✅ + lockstitch | 🟡 stitch type |
| CONCEALED BUTTON PLACKET FUSED AND TOPSTITCHED | `placket{type:concealed, topstitched}` ✅ + **fused** | 🔴 `placket.fused` missing |
| PLACKET BAGGED OUT AND TOPSTITCHED WITH A SQUARE FINISH | placket + bagged out + square finish | 🔴 placket finish |
| BUTTONS ATTACHED ON THE L/S PLACKET / BUTTONHOLES ON R/S FRONT & CUFF | button side(L) / buttonhole side(R) | 🟡 `symmetric`/side confirmed |
| BUTTONS CONCEALED ON THE INSIDE OF THE CUFF | button concealed + location | 🔴 button.concealed |
| CENTRAL BOX PLEAT | pleat (central) | 🔴 pleat |
| SLEEVE OPENING FINISHED WITH BINDING | sleeve opening + binding finish | 🔴 binding |
| SLEEVE PLACKET ON L/S OF THE SLEEVE OPENING | `sleeve placket` + side(L) | 🟡 |

## 7. Perpetuelle Jeans — denim, classic 5-pocket

| Caption | Decomposition | Status |
|---|---|---|
| CF FLY CLOSURE WITH A METAL ZIP | `zip{type:metal, fly:yes}` ✅ | ✅ |
| TWIN NEEDLE TOPSTITCH ON THE FLY | `zip.fly` + twin-needle | 🟡 |
| DOUBLE FOLD HEM WITH TOPSTITCH | `hem{type:double folded, topstitched}` ✅ | ✅ |
| INSEAM / SIDE SEAM JOINED WITH FLAT-FELLED SEAM | `seam{inseam/side, type:flat-felled}` ✅ | ✅ |
| BACK POCKETS / CB / BACK YOKE TOPSTITCHED WITH TWIN NEEDLE | `pocket`/`seam`/`yoke` topstitched ✅ + twin-needle | 🟡 |
| METAL STUD BUTTON | `button{type:stud}` + material(metal) | 🟡 button material |
| BUTTONHOLE | `button.buttonholes` ✅ | ✅ |
| BARTACK TO SECURE THE FRONT FLY | bartack + fly | 🔴 bartack |
| TOP CORNERS OF THE POCKET FINISHED OFF WITH BARTACK | pocket + bartack | 🔴 |
| BELT LOOPS SINGLE-TOPSTITCHED, WITH BARTACK ON THE ENDS | `waistband.belt loops` ✅ + single-topstitch + bartack | 🔴 |
| RIVETS AT THE BEGINNING OF THE POCKET OPENING | rivets + pocket | 🔴 rivet |
| JEANS FULLY LINED, LINING FINISHED WITH FOLD HEM | lining scope + lining's own hem | 🔴 |
| POCKETS LINED WITH COTTON LINING | pocket + lining material | 🔴 pocket lining |
| FLY FACING FOLDED UNDER AND TOPSTITCHED / FACING TOPSTITCHED ON THE L/SIDE | facing(fly) + fold + topstitch + side | 🔴 facing |
| LINING COMES UNDER THE WAISTBAND | relationship | 🔴 |

## 8. Strode Eye Jacket / Wax Jacket (near-identical) — validates `hanger loop`

| Caption | Decomposition | Status |
|---|---|---|
| COLLAR (+STAND) TOPSTITCHED + FUSED | `collar` topstitched + fused ✅ | ✅ |
| ZIP TOPSTITCHED / 60CM METAL ZIP | `zip{type:metal, topstitched}` ✅ + 60cm | ✅ |
| BODY / SLEEVES FULLY LINED | `lining.present=yes` (scope) | ✅ |
| RAGLAN SLEEVE TOPSTITCHED | `sleeves{style:raglan}` ✅ + topstitched (no field on sleeves) | 🟡 |
| WAISTBAND SIDES ELASTICATED AND GATHERED | `waistband.elasticated=yes` ✅ + gathered | 🟡 gathers |
| WAISTBAND / CUFF EDGESTITCHED | edgestitch (not `topstitched`) | 🔴 edgestitch field |
| CUFF EDGESTITCHED + FUSED, TRIANGLE CUFF WITH 15MM COROZO BUTTON | `cuffs{fused}` ✅ + type(triangle) + edgestitch + button(corozo,15mm) | 🔴 cuff type "triangle" + button material/size |
| WEFT/WELT POCKET FUSED AND TOPSTITCHED | `pocket{type:welt?, fused, topstitched}` ✅ | 🟡 term |
| HANGER LOOP | `hanger loop{present:yes, location:back}` ✅ | ✅ **validates new element** |
| BACK FACING IN SELF | facing(back) + material(self) | 🔴 facing |
| FACING SEAMS BAGGED OUT, NO TOPSTITCHING | facing + bagged out + visibility(no topstitch) | 🔴 facing + visibility |
| FACING TOPSTITCHED AT THE ZIP | facing + relationship(at zip) | 🔴 |
| L/SIDE INNER POCKET MADE OF SELF, FUSED | `pocket{fused}` + location(inside/inner) + material(self) + side(L) | 🔴 pocket location "inside" + material |
| SLEEVE PLACKET TOPSTITCHED | `sleeve placket` + topstitched (no field) | 🔴 `sleeve placket.topstitched` |
| LINING SEAM BAGGED OUT | lining + seam + bagged out | 🔴 |
| SPARE BUTTON ON THE INSIDE CUFF | button role=spare + location | 🔴 spare-button role |
| BUTTONHOLE | `button.buttonholes` ✅ | ✅ |

---

## Cross-pack synthesis — required taxonomy changes, ranked by frequency

**Tier 1 — appears in most packs; fix first**

1. **Stitch as a typed value with needle count** (7/8 packs). `topstitched: yes/no` is far
   too lossy. Needed values: `topstitch`, `edgestitch`, `twin-needle topstitch`,
   `single-needle`, `coverstitch`, `lockstitch`, `flat-fell`, `double topstitch`, `bartack`.
   This subsumes the earlier "1mm topstitch = edgestitch" rule, and finally gives **bartack**
   a home. Almost every 🟡 in this batch is this one gap.
2. **A shared edge/seam FINISH vocabulary** (7/8). Recurring compound finishes:
   `overlocked`, `bagged out`, `elasticated / with rubber elastic`, `heat seal`,
   `coverstitch`, `binding`, `pressed flat/open`, `framilon ruching`. Today only `neckline`
   and `seam.type` carry any of these; every other edge (legline, backline, underarm,
   armhole, cuff, cape hem) needs the same enum.
3. **Layering / sandwiching relationships** (6/8). "lining comes under the yoke/waistband/
   sleeve hem", "sandwiched between top and lining", "bagged out into the body lining",
   "S/A between bodysuit outside and cape inside", "hem folded over the facing". Still the
   single biggest structural gap — these are edges between elements, not attributes.
4. **`facing` as a first-class element** (5/8: cropped jacket, jeans, strode ×2, city-girl
   placket, + lapel). Recurs with its own finish/fuse/topstitch/side/material. The open
   question from the lapel pack is now answered: promote it.

**Tier 2 — a whole missing sub-domain (swim/stretch) + trims**

5. **Swim/stretch construction cluster** (2 swimsuits + playsuit): new elements/attrs for
   `cup` (pad pocket, insert, apex), `ring` (normal / self-closure), `slider/adjuster`,
   `loop` (strap/keeper), `underband`, `channel/casing` (elastic tunnel), `gusset`
   (→ `seam.location` + lining relationship), `ruching/gathers`, `framilon`/`rubber elastic`,
   `heat seal`. None exist today.
6. **Button: `material` + `size` + `role`** (5/8). corozo / metal / plastic / 4-hole;
   9 / 14 / 15 mm; `spare` button. Also `concealed` (city-girl, lapel).
7. **`label` and `logo/branding` as applied elements** (ARIA, BUDAPEST, JOELLE). Location +
   side + position offset. `label` still isn't in the taxonomy.
8. **Visibility / direction qualifiers** (several): "visible inside only", "visible on the
   outside", "no topstitching / no stitches visible", "topstitched towards the side".

**Tier 3 — smaller adds**

9. `gathers` / `pleat` (box pleat) — construction gathers, distinct from `darts`.
10. `slit` (front slit / side slit) as a feature.
11. `rivet` (denim) — trim like `eyelet`; `toggle` (→ `drawstring` attr).
12. `fusing weight` (lightweight / mid) — attribute where `fused` is set.
13. Fill gaps on existing elements: `placket.fused`, `sleeve placket.topstitched`,
    `sleeves`-level stitch field, pocket `location: inside/inner` and pocket `material` (self/lining).
14. Embedded measurements everywhere (1/2/4mm/cm) — Phase 3 measurement model.

## Validated by this batch (recent edits are earning their keep)
- **`seam`** — flat-felled, french, pressed flat/open, overlocked all appear across packs. ✅
- **`hanger loop`** — Strode jackets literally caption "HANGER LOOP" at back neck. ✅
- **`yoke.double`** — cropped jacket "back yoke double in self". ✅
- **`cuffs.fused`** — city-girl + strode. ✅
- **`symmetric` / side** — city-girl (buttons L/S, holes R/S), labels L/side. ✅ (needs an
  explicit L/R value on trims, not just a garment-level yes/no.)
- **`darts`** — bust / cup / front / back all present. ✅

## Out of scope (consistent across all 8)
- All measurement tables (Phase 3 measurement model).
- All BOM / material / trim tables — though they feed `button` material+size, fusing
  positions/weight, trim counts (rings ×N, sliders ×N, inserts ×2), and `garment.material`.
- Colourway / colour-block panel placement (BUDAPEST stripes, JOELLE navy/white).
- Drawing view labels, care-symbol blocks.
