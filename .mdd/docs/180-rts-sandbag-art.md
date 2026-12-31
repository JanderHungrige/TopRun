---
id: 180-rts-sandbag-art
title: RTS Sandbag Art - Real Sacks in Bonded Courses, Square Piers at Ends and Corners, Four Variants Picked by Cell
edition: TopRun
depends_on: [145-rts-art-sets, 149-rts-defence-art, 151-rts-grounding]
relates: [181-rts-trench-art, 182-rts-bunker-types]
source_files:
  - tools/blender/rts/kit/sacks.py
  - tools/blender/rts/kit/pieces.py
  - tools/blender/rts/assets/lines.py
  - src/render/rts/line-pieces.ts
  - src/render/rts/line-shadows.ts
  - src/render/rts/art-variant.ts
  - src/render/rts/draw-building.ts
  - src/assets/rts/army/sandbags.webp
  - src/assets/rts/army/sandbags.json
routes: []
models: []
test_files:
  - tests/unit/rts-line-pieces.test.ts
  - tests/unit/rts-art-variant.test.ts
  - tests/unit/rts-art-sets.test.ts
data_flow: writes-existing
last_synced: 2026-12-31
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, blender, sandbags, defences, variants, ground-command]
path: Game/RTS/Art/Sandbags
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Sandbag Art

## Purpose
Owner, 2026-12-28, after seeing the defences in a match: *"Sandsäcke und Gräben bitte überarbeiten. Die sollen richtig
gut aussehen."* The old sacks were squashed spheres, all the same colour; an end or a corner showed a ring of sacks
that read as a doughnut. This doc rebuilds the sandbag line in Blender so it reads as a real field emplacement.

## The sack (`tools/blender/rts/kit/sacks.py`)
- **Shape:** a pillow, not an egg — a subdivided box 0.21 × 0.115 × 0.07 cells (a filled sack on its side, `_shape`),
  flat where it rests, its top bulging, its long sides pinched toward the ends; the tied end is a small gathered ear
  folded down (a first try stood up like a bottle neck). Two displacements — soft lumps and fine folds — and a little
  random turn keep no two sacks alike.
- **Weight:** each course (0.06 high) sits into the one below and the sacks press into their neighbours, so the line
  reads as heavy, not stacked balls.
- **Material** (`burlap()`): a woven bump and fibre noise, blotches and ambient occlusion in the creases; one of five
  cloths per sack (the object's `tone`); dust over the lowest course; about one sack in eleven carries a stencil
  stripe. Marked `nodust`, the grounding pass leaves it alone (doc 151).
- **Torn sacks:** in a damaged piece some sacks are gone, slumped flat or spilled, a fifth are scorched dark, and two
  sand heaps lie in the ground's colour.

## The pieces (`kit/pieces.py`)
- **Arms** as before (doc 145): from the cell's middle to its edge, a wall two sacks thick — two courses of
  stretchers offset by half a sack (each arm owns the sack on its own cell edge on the north and west, `OWNS`), then a
  cap of headers across the line. The first wall, one sack thick, looked thin from the camera. The sacks at the cell
  edge sit in the same places in every variant, so any variant joins any other without a seam.
- **The post becomes a pier** (`sacks.pier`): two sacks per course, four courses, each turned 90°, at the cell's
  middle. It shows, as before, wherever the line ends, turns or crosses; a straight run shows none.
- **Four variants** (`v0`–`v3`) of every piece and its damaged twin: the same courses, a different seed for colours,
  sag, the tied ends' sides and the occasional patched or torn sack. Frames `post`, `n`, `e`, `s`, `w`, `post_v1` …
  `w_v3`, and each with `_dmg`: 40 frames.

## Picking a variant (`src/render/rts/art-variant.ts`, pure)
- `variantOf(cx, cy, n)`: a fixed hash of the cell into 0 … n − 1 — the same every frame and on every device, no save.
- `variantName(base, v)`: `base` for v = 0, else `base_v<v>`; a frame name that is not in the sheet falls back to
  `base`, so a sheet without variants still draws.
- `lineFrames(kind, nb, damaged, open, variant)` puts the variant on every frame of a sandbag cell (and a trench cell,
  doc 181); fences, walls and gates have none.

## Business Rules
- Rules are unchanged: a sandbag cell is still low cover (`cover: { reach: 1.5, share: 0.5 }`, doc 129); only its
  look changes.
- Shadows stay code-drawn per line (doc 145, `line-shadows.ts`); the sandbag shape there is narrowed to the new
  wall (`[0.24, 0.12]`, was `[0.3, 0.13]`).
- The sheet is 40 frames, 43 KB (was 11 KB).
- Every frame keeps the ground dust and the warm bounce of the grounding pass (doc 151).

## Test plan
- `rts-art-variant.test.ts`: `variantOf` is stable, spreads 4 variants over a 16 × 16 block with each at least 40
  times, neighbours often differ; `variantName` and the fallback.
- `rts-line-pieces.test.ts`: sandbag and trench frames carry the variant; fences, walls and gates do not; a straight
  run still has no post.
- `rts-art-sets.test.ts`: every piece in all four looks, whole and damaged, is in the sheet.
- In the browser: a long sandbag line, an L, a T and a cross in a match at zoom 1 and 2 — no seams between variants,
  piers at the ends and corners, damaged pieces slumped; a screenshot to the owner.

## Since then
- 2026-12-31: Squads in a trench stand in it, behind its front edge, in poses of their own (doc 256).
