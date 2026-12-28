---
id: 181-rts-trench-art
title: RTS Trench Art - A Deep Channel With Revetments, Duckboards, a Sandbag Parapet and Dug Earth, Three Variants
edition: TopRun
depends_on: [145-rts-art-sets, 149-rts-defence-art, 151-rts-grounding, 180-rts-sandbag-art]
relates: [180-rts-sandbag-art, 182-rts-bunker-types]
source_files:
  - tools/blender/rts/assets/trench.py
  - tools/blender/rts/kit/trench_parts.py
  - tools/blender/rts/kit/trench_rim.py
  - tools/blender/rts/kit/sacks.py
  - tools/blender/rts/kit/atlas.py
  - tools/blender/rts/kit/sheets.py
  - src/render/rts/line-pieces.ts
  - src/assets/rts/army/trench.webp
  - src/assets/rts/army/trench.json
routes: []
models: []
test_files:
  - tests/unit/rts-line-pieces.test.ts
  - tests/unit/rts-art-sets.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, blender, trench, defences, variants, ground-command]
path: Game/RTS/Art/Trench
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Trench Art

## Purpose
Owner, 2026-12-28: *"Sandsäcke und Gräben bitte überarbeiten. Die sollen richtig gut aussehen."* The old trench read
as a dark hole with a rim of sacks: flat plank walls, a few slats, nothing inside. This doc digs it again.

## The channel (`tools/blender/rts/assets/trench.py`)
Unchanged in principle (doc 149): a trench cell is rendered whole for each of the 16 ways it joins (`m<mask>`), the
ground around is a holdout so the frame is transparent outside the trench, and the channel runs on under the holdout
past the cell edge so a neighbour continues it.
- **Deeper and a little wider:** 0.38 cells deep (was 0.3), 0.32 wide, so the camera's 40° look sees the far wall
  and part of the floor.
- **Revetments** (`kit/trench_parts.py`): the walls are merged into runs (`trench_rim.runs`) and cut into pieces at
  the cell edges and the channel's corners; each piece, by a seeded choice, is one of
  - vertical planks 0.035–0.06 wide, each its own shade, behind posts every 0.26 cells;
  - corrugated iron panels 0.17–0.23 wide with stakes at the joins (rusted, dented);
  - stacked sandbags (the sacks of doc 180, smaller) laid in courses against the earth.
  The north walls, which the camera sees, choose from planks, iron and sacks; the others from planks, planks and iron.
  A piece keeps its neighbour's kind more often than not (0.55), so a wall reads as built in stretches. A piece that
  runs on past the cell edge has no posts or stakes and stays below the ground, so nothing pokes out at a seam.
- **The floor:** wet mud darker than the sand, with one to three flat glossy puddles; duckboards — slats on two
  rails, a slat now and then missing — along each arm, the north–south boards running through the middle.
- **The rim** (`kit/trench_rim.py`): a sandbag parapet on the north runs (two courses, the second offset, about one
  gap in six for firing), one course on the side runs, sacks turned 45° in the inner corners; on the south runs dug
  earth as loose clods in the ground's colour (flat heaps were tried and read as pancakes).
- **Props, few:** 0–2 per cell of an ammo crate stack, ammo cans, a shovel, a field telephone, set beside the trench
  at the cell's corners (±0.4) — never in the channel or on the parapet.
- **Three variants** (`m<mask>`, `m<mask>_v1`, `m<mask>_v2`) per mask, each with a damaged twin: different seeds for
  revetment types, sack colours and props. The channel's centre line and width are the same in all, so any variant
  joins any other. 16 × 3 × 2 = 96 frames.
- **Damaged:** walls lean in, iron panels hang loose or are gone, a section caves in as a slope of earth into the
  channel (`cave_in`), sandbags slump off the parapet, soot on everything.
- **Size:** the 96 frames are 269 KB with the alpha stored lossy (`alpha_q: 60` on the sheet, `kit/atlas.py`), which
  the eye does not see in a sand-coloured rim (lossless: 306 KB; the old trench 63 KB).

## Business Rules
- Rules unchanged: not solid, not targetable, cover `{ reach: 0.5, share: 0.5 }` (doc 129).
- The variant comes from `variantOf(cx, cy, 3)` (doc 180), so trenches beside each other differ.
- Trenches still cast no shadow (doc 145); their depth is in the render.

## Test plan
- `rts-line-pieces.test.ts`: a trench cell's frame is `m<mask>` with the variant suffix and `_dmg` when damaged.
- `rts-art-sets.test.ts`: all 16 masks in all three looks, whole and damaged, are in the sheet.
- In the browser: straight runs, corners, a T and a cross, a dead end, next to sandbags and the bunker; at zoom 1 and
  2 no seam between variants, the spoil blends with the sand; a screenshot to the owner.
