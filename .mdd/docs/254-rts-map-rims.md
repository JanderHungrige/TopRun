---
id: 254-rts-map-rims
title: RTS Map Rims - The Land Beyond the Map's Edge
edition: TopRun
depends_on: [186-rts-terrain-art, 240-rts-wild-ground, 241-rts-cliff-art, 242-rts-plant-life]
relates: [139-rts-fog, 121-rts-art-pipeline]
source_files:
  - src/data/rts/rims.ts
  - src/game/rts/rim.ts
  - src/game/rts/rim-growth.ts
  - src/game/rts/view.ts
  - src/render/rts/terrain-layer.ts
  - src/render/rts/tops-layer.ts
  - src/render/rts/fog-layer.ts
  - src/render/rts/land-look.ts
  - src/game/rts/land-life.ts
  - tools/blender/rts/terrain_render.py
  - tools/blender/rts/kit/heightfield.py
  - tools/blender/rts/kit/fields.py
  - tools/blender/rts/kit/edge_light.py
  - src/render/rts/salt-layer.ts
routes: []
models: []
test_files:
  - tests/unit/rts-rim.test.ts
  - tests/unit/rts-terrain-export.test.ts
  - tests/unit/rts-art-sets.test.ts
  - tests/unit/rts-view.test.ts
data_flow: reads-existing
last_synced: 2026-12-31
status: complete
phase: all
mdd_version: 11
tags: [rts, terrain, map-edge, rim, blender, camera, fog]
path: RTS/Match/Terrain
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
sister_projects: []
---

# RTS Map Rims — The Land Beyond the Map's Edge

## Purpose
A map ended in nothing: the ground stopped in a straight line with a flat colour behind it, and the view could hang half
over it. Now the land goes on for eight cells and closes the map off with something that belongs there: a mountain range, a
drop, a canyon, a river or deep forest (owner, 2026-12-30).

## Rules
1. **Eight cells** (`RIM`) of land lie round every map. Nothing can go there, build there or be seen there by the rules:
   the rim is looks only, no rule of the match reads it.
2. **Each side has its own end** (`RIMS`, a kind a side):
   | Kind | What it is | Where |
   |---|---|---|
   | `mountain` | the land climbs in two walls | mostly north: its rock faces the camera |
   | `drop` | the land breaks off into a gorge that has no other side | mostly south |
   | `canyon` | a gorge with land behind it | east, west |
   | `river` | a broad river with land behind it | where the map's rivers run out |
   | `forest` | trees too dense to pass | the jungle |
   Desert maps have no forest; jungle maps have forest on most sides.
3. **Nothing stops at the edge.** The first cells of the rim carry on whatever the map has there: a plateau goes on at its
   level, a river or a canyon runs straight out through the mountains in its own gorge. The kinds start 1.5 to 3 cells out
   along a wandering line, never a straight one.
4. **Corners** belong to the side the cell is farther out from.
5. **The view** may go up to 7.5 cells over the edge, so the map's last cells can be brought to the middle of the screen,
   and never shows what lies behind the rim. A map smaller than the view stays in the middle.
6. **Fog**: a rim cell is as dark as the map's nearest cell, so an unexplored edge gives nothing away; beyond that it
   darkens toward the outside, also in a match without fog.
7. **On the south side** nothing tall stands within 3.6 cells of the map, so no crown covers ground one can stand on.

## Art
- `terrain/<map>_rim`: the ring's chunks of 8 × 8 cells, rendered like the map's own terrain (doc 186) from one padded
  height field. The noise is read at the map's own coordinates, so a wall meets its continuation without a seam. 64 px a
  cell (the map: 96).
- A map's own chunks are made to meet the rim when they are packed (`kit/edge_light.py`): the light that falls in from
  behind on the north side is evened out, and the outermost pixels, half void, become as solid as their neighbours.
- The salt pans' crust (doc 166) is painted over map and rim in one picture, so a patch at the edge runs out over it.
- Trees, bushes, plants and rocks come from the sheets the match loads anyway.
