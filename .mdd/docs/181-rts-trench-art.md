---
id: 181-rts-trench-art
title: RTS Trench Art - A Deep Channel With Revetments, Duckboards, a Sandbag Parapet and Dug Earth, Three Variants
edition: TopRun
depends_on: [145-rts-art-sets, 149-rts-defence-art, 151-rts-grounding, 180-rts-sandbag-art]
relates: [180-rts-sandbag-art, 182-rts-bunker-types]
source_files:
  - tools/blender/rts/assets/trench.py
  - tools/blender/rts/kit/trench_parts.py
  - tools/blender/rts/kit/sacks.py
  - src/render/rts/line-pieces.ts
  - src/assets/rts/army/trench.png
  - src/assets/rts/army/trench.json
routes: []
models: []
test_files:
  - tests/unit/rts-line-pieces.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: draft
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
- **Revetments** (`kit/trench_parts.py`): every wall segment, by a seeded choice per segment, is one of
  - vertical planks behind round posts, the planks of uneven width and shade, some split, with nail heads;
  - corrugated iron sheets held by angle-iron stakes, rusted at the foot, dented;
  - stacked sandbags (the sacks of doc 180) laid in courses against the earth.
  The north walls, which the camera sees, get the most; the south walls are seen from behind and keep it simple.
- **The floor:** wet earth darker than the sand, with flat glossy puddles; duckboards — slats on two rails, the
  rails visible, a slat now and then missing — along the channel, joined at the middle where arms meet.
- **The rim:** a sandbag parapet on the north and the open ends (doc 180's sacks, two courses, gaps for firing), and
  dug earth (spoil) heaped low along the rim in the ground's colour, feathered out with dust, so the trench sits in
  the sand instead of being cut into a flat picture. The spoil stays inside the frame's footprint plus the grounding
  pass's dust ring.
- **Props, few:** per cell a seeded chance of an ammo crate, a shovel against the wall, a jerrycan, a stretched
  tarp corner, a field telephone box; never on the duckboards' middle.
- **Three variants** (`m<mask>`, `m<mask>_v1`, `m<mask>_v2`) per mask, each with a damaged twin: different seeds for
  revetment types, sack colours and props. The channel's centre line and width are the same in all, so any variant
  joins any other. 16 × 3 × 2 = 96 frames.
- **Damaged:** walls lean in, a section caves in as a slope of earth into the channel, sandbags slump off the
  parapet, a sheet of iron hangs loose, scorch on the rim.

## Business Rules
- Rules unchanged: not solid, not targetable, cover `{ reach: 0.5, share: 0.5 }` (doc 129).
- The variant comes from `variantOf(cx, cy, 3)` (doc 180), so trenches beside each other differ.
- Trenches still cast no shadow (doc 145); their depth is in the render.

## Test plan
- `rts-line-pieces.test.ts`: a trench cell's frame is `m<mask>` with the variant suffix and `_dmg` when damaged.
- In the browser: straight runs, corners, a T and a cross, a dead end, next to sandbags and the bunker; at zoom 1 and
  2 no seam between variants, the spoil blends with the sand; a screenshot to the owner.
