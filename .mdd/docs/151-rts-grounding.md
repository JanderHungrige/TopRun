---
id: 151-rts-grounding
title: RTS Grounding - Shadows as One Tinted Layer, Contact Shadows, Footprints, Sand Drift and a Seamless Ground
edition: TopRun
depends_on: [121-rts-art-pipeline, 145-rts-art-sets]
relates: [122-rts-look-test, 132-rts-battle-marks, 145-rts-art-sets, 148-rts-base-art, 152-rts-squads]
source_files:
  - tools/blender/rts/kit/scene.py
  - tools/blender/rts/kit/sheets.py
  - tools/blender/rts/kit/atlas.py
  - tools/blender/rts/kit/build.py
  - tools/blender/rts/kit/materials.py
  - tools/blender/rts/assets/ground_desert.py
  - tools/blender/rts/darkframes.py
  - src/render/rts/sheet.ts
  - src/render/rts/sheet-store.ts
  - src/render/rts/shadow-layer.ts
  - src/render/rts/footprints.ts
  - src/render/rts/draw-unit.ts
  - src/render/rts/draw-building.ts
  - src/render/rts/line-shadows.ts
  - src/scenes/rts/match-view.ts
  - src/scenes/rts/match-scenery.ts
  - src/scenes/rts/match-scene.ts
  - src/data/rts/art.ts
routes: []
models: []
test_files:
  - tests/unit/rts-grounding.test.ts
  - tests/unit/rts-sheet.test.ts
  - tests/unit/rts-art-sets.test.ts
data_flow: writes-existing
last_synced: 2026-12-27
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, blender, shadows, grounding, decals, ground-command]
path: Game/RTS/Art/Grounding
integration_contracts: []
satisfies_contracts: []
known_issues: []
---

# RTS Grounding

## Purpose
The owner, after the art pass (wave 6): *"Die Objekte verschmelzen nicht mit dem Untergrund. Das muss sich besser
einfügen."* The research report (*Echtzeitstrategie Design und Balance*, section "Objekte verschmelzen erst, wenn fünf
Schichten zusammenspielen") explains why. A shadow that touches an object pins it to the ground; a detached or wrong
shadow makes it float. Big RTS games ground their objects in layers: footprints and ground decals under buildings,
terrain dirt on vehicles, one light for everything. Its rule: *"unten erden, oben trennen"* (ground the bottom,
separate the top).

## Diagnosis (the match after wave 6, zoom 1 and 2.2)
1. **The shadows are near black, cool and hard**, while the sand is warm and softly lit. Shadows are baked into each
   sprite, so where two overlap they stack into black.
2. **No contact shadow.** Units touch the sand only through their sun shadow, which falls east; at the foot there is
   no dark contact line.
3. **Buildings stand on grey concrete pads with hard rectangular edges**, set straight onto clean sand. There is no
   trodden ground and no sand blown over the edge.
4. **The lower parts of objects are as clean as their tops.** Nothing of the sand's colour reaches them.
5. **The 32-cell ground piece repeats with a visible seam**, and the map's rocks sit on darker rectangles drawn in
   code.

## The recipe
### Two passes per frame (`tools/blender/rts/kit/sheets.py`, `scene.py`, `atlas.py`)
Every sheet with a shadow catcher now renders each frame twice.
- **Beauty pass.** The catcher plane is not a catcher here. It is hidden from the camera but stays in the scene as a
  sand-coloured diffuse plane (`GROUND_BOUNCE`, the sand's mid tone), so its warm bounce light reaches the lower parts.
  No shadow is baked into the picture.
- **Shadow pass.** The model is hidden from the camera but casts shadows, and the plane is the shadow catcher. The
  frame then holds the sun's shadow plus the sky's occlusion round the foot (the soft contact darkening). It uses
  24 samples, denoised.

Both passes are cropped to the union of their bounding boxes. The shadow frames are packed into `<sheet>.shadow.webp`,
in the same layout as the sheet: black, with the shadow in alpha. The manifest names it in `shadow`. The alpha is
stored lossy at quality 60 (`SHADOW_ALPHA_Q`): a shadow is soft, the error is at most about 13 of 255 (under 3 % on
screen at the layer's opacity), and the file is a third of the lossless one's size.

These sheets keep their old way:
- Fliers already have shadow-only sheets (doc 145).
- Line pieces (wall, fence, sandbags, gate, trench) cast their shadows in code (`line-shadows.ts`).
- The hive set keeps its baked shadows until the orc-like family replaces the Swarm (wave 8).

### One shadow layer (`src/render/rts/shadow-layer.ts`)
A screen-sized offscreen canvas is cleared each frame and gets the camera's transform. Everything that casts a
shadow draws it into this layer at full strength:
- sheet shadow frames of units, buildings, patches and props;
- the line pieces' code shadows;
- fliers' shadow sheets;
- contact shadows.

The layer is then filled with one colour over what it holds (`source-in`) and drawn onto the frame once, at one
opacity. It sits over the ground, the marks and the footprints, and under every sprite.

- **Desert colour:** `SHADOW_TINT` is a deep brown-violet, `rgb(58, 34, 40)`. That is the sand's own shade, not black.
- **Desert opacity:** `SHADOW_ALPHA` 0.55.
- **Why one layer:** overlapping shadows merge instead of stacking. A squad of five or a row of tanks casts one shadow
  of even depth.

### Contact shadows
Every ground unit draws a soft ellipse into the layer at its feet: a radial gradient from 0.85 to 0. Its size is the
unit's radius × 1.15 across, foreshortened by the view's depth. Each figure of a squad gets its own small ellipse,
0.3 cells across. Fliers have none, since their shadow sheet lies on the ground under them (`contactRadius`).

### Footprints (`src/render/rts/footprints.ts`)
Every building, site and remembered building has a footprint decal drawn after the ground and marks, before the
shadow layer:
- trodden, darker and slightly redder sand reaching `FOOT_REACH` (0.35 cells) beyond the footprint;
- a ragged soft edge;
- a faint pale dust rim.

One decal is made per footprint size (1–4 cells) from a seeded noise and cached. Trenches and line pieces have none.
The map's rock areas get a softer, larger decal of the same kind; the dark rectangles go.

### Sand drift (`kit/build.py`) — gone since doc 237
*Buildings stand on bare ground now: pad and drift were taken away, and `footprints.ts` paints a rounded, uneven patch. What
follows is how it was.*

A building's pad gets a ring of drifted sand over its edges, in the ground's own sand material (`kit/materials.py`
`sand()` is shared with the ground render). It is densest on the windward west side. Its alpha fades from the pad's
edge outward, so the concrete edge disappears under sand. The drift casts no shadow.

### Dust low down (`kit/materials.py`)
Every material on a model (unit, building, prop) that does not already carry the paint's dust (doc 121) is mixed
toward the sand's dust colour by height above the model's ground:
- full at 0;
- none above `DUST_HEIGHT` (0.35 cells);
- broken up by noise.

Top surfaces and team colours stay clean: *oben trennen*.

### A seamless ground (`tools/blender/rts/assets/ground_desert.py`)
The 32 × 32-cell piece is rendered so that it tiles:
- **Every texture is periodic over 32 cells.** Each noise and Voronoi is sampled on two circles, `(cos, sin)` of x and
  of y, as 4D coordinates. The ripples are a sine with a whole number of crests across the piece, its phase bent by
  such a noise.
- **The dunes are periodic too:** their height is a sum of sines with periods that divide 32.
- **Scattered pieces wrap.** Stones and tufts near an edge are repeated across it, so their shadows wrap as well.
- **No tread marks are baked in.** The runtime marks of doc 132 draw them.

## Business Rules
- Shadows are never baked into a commander sheet or a desert sheet again. A sheet with a shadow catcher always has
  `shadow`.
- Only one shadow colour and opacity per world. Both are tunable in `src/data/rts/art.ts` (`WORLD_LOOK`).
- The shadow layer draws under every sprite. A unit standing in a building's shadow is not darkened by it; that is
  the 2D convention.
- Drawing stays inside the iPad budget: the layer is one extra screen-sized canvas, with one fill and one composite
  per frame.

## Test plan
- `rts-sheet.test.ts`: a manifest's `shadow` must end in `.shadow.webp`, else the manifest is rejected; a sheet with
  `shadow` has a shadow URL.
- `rts-art-sets.test.ts`:
  - every army and desert sheet that had a catcher has a `.shadow.webp` beside it;
  - the sets stay within 12 MiB.
- `rts-grounding.test.ts`, on pure helpers:
  - contact-ellipse sizes per unit and per figure;
  - footprint decal sizes per building size, including the reach;
  - the desert's shadow colour is warm and its opacity between 40 and 60 %.
- `ground_desert.py` checks on its own that the dune height is equal at x = 0 and x = 32 before it renders.
- In the browser:
  - the match at zoom 1 and 2.2 with the test base;
  - overlapping shadows (a row of tanks, a squad) show one even depth;
  - no seam is visible on the ground;
  - render time with 300 units stays within the wave 6 numbers plus the layer.

## Result
- **Built** as described. The whole army set (44 sheets) and the desert set were rendered again with the two passes;
  the hive set keeps its baked shadows until wave 8.
- **In the match** (zoom 1 and 2): buildings stand on trodden ground with sand over their pads, shadows are one warm
  brown-violet layer that merges where tanks or figures overlap, every figure has its own contact shadow, and the
  32-cell ground shows no seam at a corner where four pieces meet.
- **Size:** the shadow passes first came to 1.85 MB with lossless alpha; lossy alpha (quality 60) brought them to
  0.69 MB. The three sets are **10.1 MB** (army 4.7, hive 5.0, desert 0.4), inside the 12 MB budget.
- **A render fault caught:** ten frames of the rocket team in a row (firing, directions 10–15, and lying,
  directions 0–3) came out with near-black legs once and were fine on a second render. A scan of every sheet for
  frames much darker than the sheet's median is run after a long render (`tools/blender/rts/darkframes.py`); it flags
  only real damage frames elsewhere.
- **The leader's frame** grew from 1.5 to 2.0 cells, because his radio whip and pennant reached past the frame edge
  when he lies down. The scale stays 128 px a cell, so he is as sharp as his men.
- **Speed:** 296 units on screen (50 squads, so 200 figures) take **3.5 ms** of the CPU a frame; the shadow layer's
  share is about 0.4 ms. The GPU side could not be timed: the app's window was not on screen, so the page ran as a
  background page. The iPad check in wave 11 times it on the device.

