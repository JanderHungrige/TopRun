---
id: 241-rts-cliff-art
title: RTS Cliff Art - Broken Rock, Rims, Scree and Ramps That Run Out, Rendered Along a Smooth Outline
edition: TopRun
depends_on: [186-rts-terrain-art, 240-rts-wild-ground]
relates: [151-rts-grounding, 224-rts-jungle-art, 243-rts-ruins-and-dunes]
source_files:
  - tools/blender/rts/kit/heightfield.py
  - tools/blender/rts/kit/fields.py
  - tools/blender/rts/terrain_render.py
  - tools/blender/rts/assets/terrain_mats.py
  - tools/blender/rts/assets/terrain_mats_jungle.py
  - tools/blender/rts/assets/terrain_jungle.py
  - tools/blender/rts/assets/terrain_desert.py
  - tools/blender/rts/kit/atlas.py
  - tools/blender/rts/assets/ground_desert.py
  - src/render/rts/terrain-layer.ts
  - src/render/rts/tops-layer.ts
  - src/render/rts/soft-mask.ts
  - src/render/rts/sheet.ts
  - src/assets/rts/terrain/
routes: []
models: []
test_files:
  - tests/unit/rts-art-sets.test.ts
  - tests/unit/rts-land-look.test.ts
data_flow: writes-existing
last_synced: 2026-12-30
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, blender, terrain, cliffs, ramps, ground-command]
path: RTS/Art/Terrain
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Cliff Art

## Purpose
Doc 240 gives the maps wandering outlines; this gives them rock that looks broken, not cut. Doc 186's trick stays (height moves
the ground south, the game stays flat), and so do its chunks, sheets and shadow sheets.

## What was wrong
- The wall followed the cell edges: the mesh faded between "full" and "lower" cells.
- A plateau's north and west edges face away from the camera and showed as flat grey bands.
- A ramp was a rectangle of sand with ruts, its sides ruled.
- The scree was one row of equal stones.

## The shape
- **A smooth outline.** The cells' levels are blurred and cut at one half, which turns their stairs into a line; everything is
  measured from that line (an exact distance field, `kit/fields.py`).
- **Broken in blocks.** Before the wall is raised the line is pushed in and out block by block (a cell pattern of about two
  thirds of a cell) and roughened: buttresses, notches, loose slabs.
- **Ledges.** The wall climbs in steps along the strata, each ledge catching light and dust, the step under it in shade.
- **A rim.** Slabs stand up along the edge of the top, so an edge that falls away from the camera shows too.
- **Scree** runs out from the foot in fans, thick under the notches, with fallen blocks from fist to cart size, and **sand
  drifts** lie against the desert's windward walls.
- **Ramps** are a slope of trodden earth between broken shoulders, wider at the foot, that runs out onto the low ground.
- **Canyons and rivers** follow the same smooth lines: lips that wander, walls in ledges, bars and stones along the water.
- In the jungle the ledges carry moss and ferns, and creepers hang from the rims (doc 224).

## A ramp's way down
A ramp falls to open ground a level lower and starts from open ground on top; whichever way round fits both best is the one
(`ramps`). Asking only "is it lower there" let a worn-round corner beside a ramp turn it by a quarter.

## Shadows
- Shadow rays see a face as solid from 96.5 % of its opacity; every face up to 96 % still has the shadow catcher under it. The
  two must not overlap the other way: faces that threw a shadow onto the catcher right under them drew dark jagged lines along
  every soft edge.
- Where the terrain itself is drawn its caught shadow is taken out (`_off_itself`): the game lays all shadows over the sheet,
  and the rock's own shade is in its picture already.

## No hairlines
- The game draws ground tiles and chunks with their edges on whole device pixels, and a tile that reaches its neighbour ends
  exactly where that one starts (`Sheet.drawTile`, `onPixel`): a picture is a whole number of pixels, its cells are not, and the
  part of a pixel left over showed as a line across the map.
- Every chunk lies in the sheet with a border of eight of its own edge pixels (`pack(bleed=8)`): the lossy colour mixed the
  black gap beside it into its edge.

## In the game
The lighter tone of the high ground and the shade under the green (doc 242) are soft pictures of the map, four pixels a cell and
blurred (`soft-mask.ts`), so neither ends in steps along the cells.

## The desert's ground
The ripples of the ground tile stood as ruled lines from edge to edge. They now wind in long bends and lie in fields with smooth
sand between; the tile still repeats every 32 cells without a seam.

## What a match may download
The cap went from 20 to 24 MB. The bulk is the armies: the player's 8.2 MiB, the largest enemy family 8.8 MiB. A world's
ground, plants, trees and ruins are 1.2 MiB, the largest map's terrain (vents) 1.3 MiB. The cap is a rule of our own, not a
limit of the browser's: it keeps the first match on a mobile line short. The sheets load one by one while stand-ins show, and stay
cached afterwards; what a match unpacks into memory is capped apart from it (doc 235).

## Checks
- `rts-land-look.test.ts`: tiles laid edge to edge share their device pixel at every zoom and screen scale.
- `rts-art-sets.test.ts`: every map has its terrain sheet; download and memory stay inside their budgets.
- Looked at in the game: every map once, both worlds at both zooms.

## Since then
- 2026-12-31: the wheel ruts on the ramps are faint; as two dark lines that stopped where the ramp did they looked like
  strokes of a pen. Loose stones no longer throw thin needles (a bevel on a short edge did, `block_mesh`).
- What lies beyond the map's edge is rendered from the same models (doc 254).
