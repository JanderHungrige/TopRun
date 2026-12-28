---
id: 186-rts-terrain-art
title: RTS Terrain Art - Each Map's Cliffs, Ramps, Canyons, Rivers and Fords Rendered Whole in Blender, Bridges Apart
edition: TopRun
depends_on: [121-rts-art-pipeline, 145-rts-art-sets, 151-rts-grounding, 184-rts-height-terrain]
relates: [185-rts-bridges, 187-rts-height-maps, 142-rts-minimap]
source_files:
  - tools/blender/rts/assets/terrain.py
  - tools/blender/rts/assets/bridges.py
  - tools/blender/rts/kit/heightfield.py
  - tools/blender/rts/maps/
  - tools/blender/rts/render.py
  - src/data/rts/art.ts
  - src/render/rts/terrain-layer.ts
  - src/render/rts/minimap.ts
  - src/scenes/rts/match-view.ts
  - src/scenes/rts/match-core.ts
routes: []
models: []
test_files:
  - tests/unit/rts-terrain-export.test.ts
  - tests/unit/rts-art-sets.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: in_progress
phase: 1
mdd_version: 11
tags: [rts, art, blender, terrain, cliff, canyon, river, bridge, heightfield, ground-command]
path: Game/RTS/Art/Terrain
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Terrain Art

The game stays flat (doc 184): every point of the ground is drawn at its cell, whatever its height, so units, picking,
fog, marks and shadows need no height. The art makes the height visible.

## One trick: height moves the ground south
The camera looks north and down at 40°. A point raised by `z` shows `z·cos 40°` higher on the screen; moving it
`z·cot 40°` cells south brings it back onto its cell. So the terrain is a **heightfield in game cells**, `z(gx, gy)`,
built in Blender at `(gx, −gy − z·cot 40°, z)`. Then:
- a plateau's **south cliff** is a vertical rock face exactly as tall as one row of cells on the screen
  (`H = tan 40° ≈ 0.84` cells) and fills the plateau's south cliff row;
- its north cliff is the top's lip, a short slope seen at a grazing angle; its east and west cliffs are steep slopes;
- a **canyon** is `D = 2.5` cells deep: its far (north) wall faces the camera and fills about three rows, the floor
  shows below it, the near wall is hidden — as in a real view from the south;
- a **river** lies `0.5` below its banks, the water at `−0.35`; a **ford** rises to `−0.25` with gravel and a thin
  sheet of water;
- **ramps** run straight from foot to top.

## The renders
- `tools/blender/rts/maps/<map>.json` — each map's per-cell kinds and levels (doc 184), written from the game's own
  `terrainOf` by `rts-terrain-export.test.ts` (`RTS_WRITE=1`); the test fails when a map changed and the export is
  stale, so the art never drifts from the rules.
- `assets/terrain.py` builds one map's heightfield (8 samples a cell, smoothed so stairs of cells read as natural
  edges) with layered sandstone on the steep parts (strata by height, cracks, a darker varnish at the top, boulders
  and scree at the foot), a dry rubble floor in canyons, water with a soft bank in rivers, gravel at fords. The flat
  ground is a **shadow catcher**, so the tiled desert (doc 122) shows through and only the rock, its shadow and the
  sky's occlusion at its foot are added.
- It renders the map in **chunks of 8 × 8 cells** (only chunks with terrain), each a frame of one sheet
  `desert/terrain_<map>` with its shadow sheet (doc 151), at 128 px a cell, lossy alpha. A chunk is rendered with a
  margin and cut, so neighbours meet without a seam.
- `assets/bridges.py` — the bridges, apart because they fall: a worn steel girder bridge on stone abutments, with deck
  plates, low rails, bolts and dust, three cells wide, across three and four cells, both ways (`along` ns and ew); and
  each as blown — the stubs at both ends and the span broken in the gap. Sheet `desert/bridges`.

## In the game
- `TerrainLayer` (`src/render/rts/terrain-layer.ts`) draws the map's chunks right after the ground (under salt, glow,
  footprints, marks and everything standing), and the bridges in their state on top of them; their shadows go into the
  one shadow layer (doc 151).
- A soft **height tint**: plateau tops a little lighter and warmer by level, so the high ground reads at a glance,
  drawn from a small per-cell canvas with smoothing.
- The terrain sheet of a map loads with the map (doc 145); the download budget stays under 12 MiB.
- The minimap shows the height (doc 184).

## Checks
- `rts-art-sets.test.ts`: every map with terrain has its terrain sheet and every chunk with terrain a frame; the bridge
  sheet has both states of every size; the budget holds.
- In the game: screenshots of each map — a plateau with its ramp, a canyon with a bridge (standing and blown), a river
  with a ford.
