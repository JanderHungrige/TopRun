---
id: 224-rts-jungle-art
title: RTS Jungle Art - The Jungle Set (Ground, Trees, the Green, Burnt Stumps, Crystals in Moss) and Jungle Terrain
edition: TopRun
depends_on: [145-rts-art-sets, 151-rts-grounding, 186-rts-terrain-art, 223-rts-thickets]
relates: [225-rts-jungle-maps, 226-rts-jungle-campaign]
source_files:
  - tools/blender/rts/assets/ground_jungle.py
  - tools/blender/rts/assets/jungle_floor.py
  - tools/blender/rts/assets/jungle_trees.py
  - tools/blender/rts/assets/props_jungle.py
  - tools/blender/rts/assets/resources_jungle.py
  - tools/blender/rts/assets/terrain_mats.py
  - tools/blender/rts/assets/terrain_mats_jungle.py
  - tools/blender/rts/assets/terrain_jungle.py
  - tools/blender/rts/kit/flora.py
  - tools/blender/rts/kit/flora_mats.py
  - tools/blender/rts/kit/atlas.py
  - tools/blender/rts/kit/sheets.py
  - tools/blender/rts/render.py
  - tools/blender/rts/terrain_render.py
  - src/assets/rts/jungle/
  - src/assets/rts/terrain/
  - src/data/rts/art.ts
  - src/data/rts/match-map.ts
  - src/scenes/rts/match-scenery.ts
  - src/scenes/rts/match-view.ts
  - src/render/rts/thicket-look.ts
  - src/render/rts/burning.ts
  - src/render/rts/minimap.ts
routes: []
models: []
test_files:
  - tests/unit/rts-art-sets.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, blender, jungle, ground, trees, thicket, terrain, world-look, ground-command]
path: RTS/Art/Jungle
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Jungle Art

## Purpose
The jungle world's own look, made like the desert's (docs 121, 151, 186): Blender renders under the same sun and
camera, grounded the same way, loaded as a set of its own. One notch darker than the desert (the arc, doc 220): a
heavier, wetter, dimmer world.

## A map's world
`MatchMap.world?: 'desert' | 'jungle'` (`World`, the desert when absent). What a map draws with comes from its world:
`mapArt(world)` gives the ground, props, resources and wrecks sheets, `WORLD_LOOK[world]` the one shadow layer's tint
and the footprints' tones. The jungle reuses the desert's wrecks and bridges (rusted steel reads the same in both).

| | desert | jungle |
|---|---|---|
| ground | `desert/ground_desert` | `jungle/ground_jungle` |
| props | `desert/props` | `jungle/props` |
| resources | `desert/resources` | `jungle/resources` |
| wrecks | `desert/wrecks` | `desert/wrecks` |
| shadow | warm `58,34,40` at 0.55 | cool `20,32,28` at 0.62 |
| footprint | `96,58,34`, rim `214,178,128` | dark mud `52,40,28`, rim moss `92,104,60` |

## The renders (set `jungle`)
- `ground_jungle.py` (with `jungle_floor.py`) — 32 × 32 cells of jungle floor at 128 px a cell, tiling like the
  desert's (textures on a torus): dark loam, leaf litter in rust and ochre, moss patches, roots crossing, damp
  patches (its puddles came round every 32 cells as the same dark ovals; since doc 243 they are loose pieces), scattered stones and small fern tufts that cast real shadows. No shapes repeat at a cell's scale.
  The thousands of small leaf edges compress badly: at the packer's quality 88 the sheet was 1.73 MB, so the fine
  noise and leaf counts were thinned and the sheet is packed at webp quality 66 (a per-sheet `q` in `kit/atlas.py` and
  `kit/sheets.py`, 88 for every other sheet) — 0.5 MB; the game never shows it above 1:1.
- The trees, brush and stumps are built from `kit/flora.py` and `kit/flora_mats.py` (`jungle_trees.py`).
- `props_jungle.py` — sheet `jungle/props` with its shadow sheet:
  - `tree_a` (a buttressed rainforest giant, its crown spread wide), `tree_b` (a tall palm cluster), `tree_c` (a fig
    wrapped in roots), `rock_moss` (a boulder in moss and ferns): drawn over a jungle map's rocks;
  - `brush_a` … `brush_d` (a fern clump, a broad-leaf shrub, young palms, a stand of reeds), about a cell across and
    knee to head high: one per green cell;
  - `stumps_a`, `stumps_b`: the black stalks of burnt green.
- `resources_jungle.py` — sheet `jungle/resources`: the mineral crystals (the same frames as the desert's, doc 127) set
  in moss and wet stone instead of sand, and the vent in a mud ring.
- Terrain (`terrain_render.py <map>`, the world from the map export's `world`, or `--world desert|jungle`;
  `terrain_mats.py` `all_mats(world)`, `terrain_mats_jungle.py`, `terrain_jungle.py`): cliffs of dark columnar basalt
  with wet streaks, moss on the ledges and creeper curtains (a shader streak and real geometry down every face the
  camera sees), a wet mud canyon floor with ferns, river water olive-brown and still with a muddy bank and reeds, fords
  of pebbles in mud, ramps of trodden loam. Same heightfield, chunks, sheet and shadow sheet as doc 186; the desert's
  maps render as before. One render at a time — two at once run out of GPU memory.

## In the game
- A jungle map's **rocks** draw trees, y-sorted like the desert's rocks: the blocked cells in row order, a tree
  (`tree_a`/`tree_b`/`tree_c` by the cell's hash) on each cell whose left and upper neighbours hold none yet — the
  crowns, four to five cells across, cover the block — and `rock_moss` on every third of the others (`MapArt.sparse`,
  `filler`). The desert keeps a rock on every blocked cell.
- **The green** (`src/render/rts/thicket-look.ts`): every green cell a `brush_*` frame by its hash, up to a fifth of
  a cell off its middle across and a seventh down, its size 85–115 % (so the green reads as grown, not planted in rows), y-sorted with units so what stands in it is partly covered; a burning cell its brush darkened under
  code-drawn flames and smoke (the burning look of buildings, `burning.ts` `drawBushFire`: three flickering flames a
  third of a cell high standing in the leaves, with their smoke), a burnt cell a `stumps_*` frame and a scorch mark in the ground
  marks (doc 122). Cells the commander has not explored are under the fog like everything else.
- The minimap's tones (doc 223).
- **Under the ground** (`MapArt.groundFill`): the match fills the screen with the world's ground tone before it lays the
  ground tiles — the jungle a dark loam `#3f3325`, the desert the old brown `#6b4d2e`. What shows beyond the map's edge
  and through the hairline where two 32-cell tiles meet is then the ground's own colour; on the dark jungle floor the
  desert's brown showed as a light line down the map at cell 32 (found in wave 22's live check).
- The budget (doc 145, 20 MB): a jungle match loads the army, the jungle set, the desert's wrecks and bridges, one
  family and its map's terrain.

## Checks
- `rts-art-sets.test.ts`: the jungle set has its ground, props (every frame named above, with shadows) and resources;
  every jungle map has its terrain sheet; the budget holds for a jungle match with the largest family.
- In the game: a jungle map with green, trees, a river and a ford, burning green and burnt green; the commander's units
  and the Swarm in the green.
