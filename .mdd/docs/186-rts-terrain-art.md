---
id: 186-rts-terrain-art
title: RTS Terrain Art - Each Map's Cliffs, Ramps, Canyons, Rivers and Fords Rendered Whole in Blender, Bridges Apart
edition: TopRun
depends_on: [121-rts-art-pipeline, 145-rts-art-sets, 151-rts-grounding, 184-rts-height-terrain]
relates: [185-rts-bridges, 187-rts-height-maps, 142-rts-minimap]
source_files:
  - tools/blender/rts/terrain_render.py
  - tools/blender/rts/assets/terrain_mats.py
  - tools/blender/rts/assets/bridges.py
  - tools/blender/rts/kit/heightfield.py
  - tools/blender/rts/maps/
  - tools/blender/rts/render.py
  - src/data/rts/art.ts
  - src/render/rts/terrain-layer.ts
  - src/render/rts/bridge-look.ts
  - src/assets/rts/terrain/
  - src/render/rts/minimap.ts
  - src/scenes/rts/match-view.ts
  - src/scenes/rts/match-core.ts
routes: []
models: []
test_files:
  - tests/unit/rts-terrain-export.test.ts
  - tests/unit/rts-art-sets.test.ts
data_flow: writes-existing
last_synced: 2026-12-31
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
  stale, so the art never drifts from the rules. The image build has no `tools/` (`.dockerignore`), so there the
  check skips; it runs wherever the art is made.
- `terrain_render.py` with `assets/terrain_mats.py` builds one map's heightfield (8 samples a cell, smoothed so stairs of cells read as natural
  edges) with layered sandstone on the steep parts (strata by height, cracks, a darker varnish at the top, boulders
  and scree at the foot), a dry rubble floor in canyons, water with a soft bank in rivers, gravel at fords. The flat
  ground is a **shadow catcher**, so the tiled desert (doc 122) shows through and only the rock, its shadow and the
  sky's occlusion at its foot are added.
- It renders the map in **chunks of 8 × 8 cells** (only chunks with terrain), each a frame of one sheet
  `terrain/<map>` with its shadow sheet (doc 151), lossy alpha. A chunk is rendered with a margin and cut, so
  neighbours meet without a seam. Built (2026-12-29): **96 px a cell** (`--px`, the sprites keep 128) and a set of
  its own, `src/assets/rts/terrain/`, so a match loads only its own map's sheet (0.08–0.69 MB a map). The
  renderer is `tools/blender/rts/terrain_render.py <map>` (about 4–5 minutes a 64 × 64 map at 16 samples).
- `assets/bridges.py` — the bridges, apart because they fall (doc 185): a single-span steel truss on concrete
  abutments, three cells wide, across three and four cells, both ways (`ns3`, `ns4`, `ew3`, `ew4`), and each blown
  (`_down`). Sheet `desert/bridges` (0.16 MB). A bridge is rendered unsheared, like a building, and has no piers: under
  the shear the canyon floor lies in the bridge's own rows, so a pier would hang below the canyon on the screen. Its
  shadow on the gap is drawn in code.

## In the game
- `TerrainLayer` (`src/render/rts/terrain-layer.ts`) draws the map's chunks right after the ground (under salt, glow,
  footprints, marks and everything standing), and the bridges in their state on top of them; their shadows go into the
  one shadow layer (doc 151).
- A soft **height tint** (`TOP_LIGHT = 0.11` a level of warm white; 0.07 read too faintly): plateau tops a little
  lighter and warmer by level, so the high ground reads at a glance,
  drawn from a small per-cell canvas with smoothing.
- The terrain sheet of a map loads with the map (doc 145); the download budget stays under 12 MiB with the largest
  terrain sheet counted: the army, the desert (with the bridges) and the hive come to 11.22 MiB, a map's terrain adds
  0.07 (the landing zone) to 0.66 MiB (the vents), so the biggest load is 11.88 MiB — close to the line: the next art
  set must make room (lower quality or pixels on the terrain first).
- The minimap shows the height (doc 184): plateau tops lighter by level, cliffs and canyons dark, ramps a shade,
  rivers blue-green, fords lighter, a standing bridge in plank brown, a fallen one as what lies under it.

## Checks
- `rts-art-sets.test.ts`: every map has its terrain sheet (8-cell chunks named `cx,cy`, its cells, its shadow sheet);
  the bridge sheet has both states of every size; the budget holds with the largest terrain sheet.
- In the game: screenshots of each map — a plateau with its ramp, a canyon with a bridge (standing and blown), a river
  with a ford.

## Since then
- 2026-12-31: What lies beyond the map's edge is a second sheet, `<map>_rim` (doc 254).
