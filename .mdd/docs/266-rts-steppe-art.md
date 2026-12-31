---
id: 266-rts-steppe-art
title: RTS Steppe Art - Straw and Black Earth: the Steppe's Ground, Grass, Farms, Banks and Gullies
edition: TopRun
depends_on: [121-rts-art-pipeline, 224-rts-jungle-art, 242-rts-plant-life, 243-rts-ruins-and-dunes, 254-rts-map-rims]
relates: [260-rts-grass-wind, 263-rts-steppe-maps, 265-rts-steppe-cinema]
source_files:
  - tools/blender/rts/assets/ground_steppe.py
  - tools/blender/rts/assets/props_steppe.py
  - tools/blender/rts/assets/trees_steppe.py
  - tools/blender/rts/assets/plants_steppe.py
  - tools/blender/rts/assets/land_steppe.py
  - tools/blender/rts/assets/resources_steppe.py
  - tools/blender/rts/assets/terrain_steppe.py
  - tools/blender/rts/assets/terrain_mats_steppe.py
  - tools/blender/rts/assets/terrain_rail.py
  - tools/blender/rts/terrain_render.py
  - tools/blender/rts/kit/heightfield.py
  - src/data/rts/art.ts
  - src/data/rts/plants.ts
  - src/data/rts/ruins.ts
  - src/data/rts/critters.ts
routes: []
models: []
test_files:
  - tests/unit/rts-art-sets.test.ts
  - tests/unit/rts-land-stands.test.ts
data_flow: writes-existing
last_synced: 2026-12-31
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, blender, steppe, grass, farm, railway, world-look, ground-command]
path: RTS/Art/Steppe
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Steppe Art

## Purpose
The steppe's look: **straw over black earth** under a cold, high light. It must not be mistaken for the desert (orange sand, bare rock) at first glance:
grass everywhere, cooler and greyer light, dark soil wherever something drove, dug or burnt.

## Colours
| | value |
|---|---|
| ground, mean tone (`groundFill`) | dull straw-olive, about `#7a7250` |
| grass, tall | pale gold `#b9a368` heads over olive `#6d6a3e` stalks |
| soil (tracks, footprints, banks) | black-brown `#33291f` |
| stone | grey granite with rust and pale lichen |
| wood, farm things | silver-grey weathered boards, flaked ox-blood and pale blue paint, rust |
| shadow | cool `34,34,44` at 0.56 |

## The army's camouflage
The scheme `steppe` (doc 121) becomes a `blotch`: stone sand `216,204,166`, cream `250,240,208`, grey olive `146,142,94`; `WORLD_CAMO.steppe` wears it (doc 175). The troops must stay
clearly lighter than the ground.

## Sheets (set `steppe`, the camera, sun and scale of docs 121 and 224)
- `ground_steppe`: 32 × 32 cells, tiling: short dry turf in many tones, bare earth showing through, fine stones; no eye-catchers.
- `props` with shadows: formations under the desert's frame names (`form_3x2_a/b`, `form_2x3_a/b`, `form_2x2_a/b`, `form_3x1_a`, `form_2x1_a/b`): lichened granite
  boulders, some split, some with a wind-bent thorn bush in the lee; ruins: `ruin_barn` (3 × 2, roof fallen in), `ruin_harvester` (3 × 2, rusted), `ruin_wagon` (3 × 2, a
  railway wagon off its wheels), `ruin_windwheel` (2 × 3, the wheel on the ground beside its mast), `ruin_silo` (2 × 2, a hole torn in it), `ruin_watertank` (2 × 2, on bent
  legs), `ruin_farmhouse` (3 × 2, chimney and two walls).
- `trees` with shadows: the windbreaks: `poplar_a/b/c` (bare, tall, thin), `birch_a/b` (bent by the wind, last yellow leaves), `thorntree_a/b`, `snag_a`, `stump_a`, `hedge_a/b`.
- `plants` with shadows: tall grass `grass_a … grass_n` (fourteen: feather grass, rye gone wild, reed-like stands, seed heads, thistle among grass), each about a cell across and chest high; burnt
  `ash_a/b`, `stubble_a/b`; small growth: `tuft_a/b/c`, `feather_a/b`, `thistle_a/b`, `yarrow`, `mullein` (tall), `dryshrub_a/b`, `molehills`, `fencepost`, `bale`, `bones_a`.
- `land` (flat, `nodust`, edges thinning out): `earth_a/b/c` (bare black soil), `furrows_a/b` (old plough lines), `mown_a/b` (short stubble), `lodged_a/b` (grass pressed flat by wind), `gravel_a`, `mudpan_a`, `track_a` (an old farm track).
- `resources`: the crystals in turf and black earth, the vent in a ring of dark clay.

## Terrain (`terrain_steppe.py`, `terrain_mats_steppe.py`)
Banks and cliffs of layered clay and black soil under an overhanging edge of turf with hanging roots; gullies with crumbled sides; the railway bank of `deadline`
is the same bank with ballast, sleepers and one broken rail on its crown (the map's `rail` rectangles); rivers cold blue-grey with reed and gravel; fords of pale gravel; ramps of trodden earth. Bridges and wrecks are the desert's.
- `heightfield.py` knows **clay** besides rock: a softer profile with a crumbling lip, sods come down at the foot, a ragged line twice as wild as rock's. The
  desert's and the jungle's banks stay as they are to the last pixel.
- Grass hangs over every lip and stands along the shoulders of the ramps; ramps are ragged patches of trodden, warm earth without a straight edge.
- `terrain_rail.py`: the bed of ballast, sleepers, two rusted rails, bent, one stretch missing, weeds between them; the line runs on over the map's rim. The map's
  `rail` is exported with it.
- **Fixed on the way** (2026-12-31): the export wrote the cells under a gully's bridge as water, so a strip of water showed below the bridges of `dunes`, `mesas`,
  `hollow`, `pass` and `vents` (doc 254). They are written as gully now, the five sheets are rendered anew, and a test compares each export with its map.

## In the game
Flat pieces with a shape one remembers (furrows, mown and lodged grass, the farm track) keep `apart` cells from their like, so none looks stamped (doc 243).
`World` gets `steppe`; `WORLD_LOOK`, `WORLD_ART`, `SMALL`, `DENSITY` (the densest of the three), `LAND`, `RUINS_OF`, `RUINS`, `LIVES_IN` (lark, grasshopper, hare, harrier, butterfly, flies, tumbleweed), minimap tones, the storm
(doc 248: a wall of dust and torn grass racing with the wind).
The floor under tall green is shaded a world its own way (`FLOOR`: the jungle's cool dark, the steppe's brown), and a burnt cell is soot run together, not a grid of discs.
**The grass moves:** `thicket-look.ts` sways the steppe's tufts by the match's wind (doc 260) with gust bands running over the field; the jungle's sway is unchanged.

## Checks
As doc 224, for `steppe`; the download budget holds with two families on one map.
