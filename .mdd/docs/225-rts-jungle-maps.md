---
id: 225-rts-jungle-maps
title: RTS Jungle Maps - Six Jungle Maps for World 2 (Canopy, Firebreak, Delta, Hollow, Stilts, Heart)
edition: TopRun
depends_on: [174-rts-campaign-maps, 184-rts-height-terrain, 187-rts-height-maps, 223-rts-thickets]
relates: [224-rts-jungle-art, 226-rts-jungle-campaign, 190-rts-skirmish]
source_files:
  - src/data/rts/jungle-maps.ts
  - src/data/rts/jungle-maps-2.ts
  - src/data/rts/maps.ts
  - src/data/rts/match-map.ts
  - tools/blender/rts/maps/
  - src/game/rts/view.ts
  - src/scenes/rts/match-session.ts
routes: []
models: []
test_files:
  - tests/unit/rts-jungle-maps.test.ts
  - tests/unit/rts-terrain-export.test.ts
  - tests/unit/rts-skirmish.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, maps, jungle, thicket, river, ford, bridge, plateau, campaign, skirmish, ground-command]
path: RTS/Campaign/Jungle Maps
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Jungle Maps

## Purpose
World 2's six missions (doc 226) are played on six jungle maps, each drawn for its mission's lesson like the desert's
(doc 174): not mirrored, each side mines at home, every patch and vent reachable, the enemy's way in the one the
mission wants watched. What the desert did with open sand and rock, the jungle does with **green** (doc 223): lanes of
open trail through it, clearings to build in, belts of green the enemy comes out of, and big trees (`rocks`) that block.
Water is the jungle's height: more rivers, fords and bridges than in the desert, plateaus fewer and lower.

## The maps (`src/data/rts/jungle-maps.ts`, `jungle-maps-2.ts`; `world: 'jungle'`)
| Map | Mission | Size | Family | Player | Enemy | What shapes it |
|---|---|---|---|---|---|---|
| `canopy` *Under the Canopy* | 1 | 48 × 48 | Swarm | south-west clearing | a small hive in a clearing north-east | a muddy trail through a belt of green; a stream across the map with a ford on the trail and one in the west; a half-way mineral field inside the green, to be burnt free or mined hidden |
| `firebreak` *Firebreak* | 2 | 64 × 64 | Swarm | a clearing in the middle south | the hive far north | the base clearing ringed by green four to six cells out on three sides; the waves come out of it from north, west and east; burning a ring clear is the lesson |
| `delta` *Brown Water* | 3 | 64 × 64 | Swarm | west | east | three river arms north to south with two fords each and a bridge on the middle one; islands of green between them with two nests (expansions) on them, vents on the islands |
| `hollow` *The Hollow* | 4 | 64 × 64 | Swarm | a plateau south-west, its ramp east | the hive in a low hollow north-east | the hollow ringed by plateau ridges with two ramps down into it, its floor all green with trails; a canyon west of it crossed by a bridge |
| `stilts` *Stilt Town* | 5 | 64 × 64 | Warpacks | west | the camp on a lake shore east | a wide river with fords and a bridge, the camp's yards and pits on stilt ground by the water, crashed Fleet wrecks as scrap heaps in the green |
| `heart` *The Heart* | 6 | 64 × 64 | Warpacks | south | north-east | the jungle's heart: a big plateau in the middle with two ramps, green over most of the low ground, two rivers with fords, the Warpacks' camp behind the east river |

Each keeps the map rules (doc 123): the start is the main building's top-left cell, the commander's workers stand west
of the HQ, patches single cells, vents 2 × 2. Starting minerals 200 (`canopy` 300). **No green** on or next to (one
cell round) a main building's footprint, a patch, a vent or a heap, so mining and the start are never hidden; the
trails are open cells. A big tree (`rocks`) clears the green under it (`brushOf`): a cell is a tree or green, never both.
The thickets are written as rectangles with clearings cut out of them (`greenWith(rect, ...clearings)`).

## Map ids and the skirmish
`MapId` adds the six; `MAPS` holds all thirteen. The skirmish (doc 190) lists the maps in two rows, the desert's seven
and the jungle's six; any family on any of them. Every match's camera starts on the commander's HQ, three cells south
of it, the view kept inside the map where the map is larger than the view (`startCamera`, `src/game/rts/view.ts`):
the desert's bases all sat in the south-west, where the skirmish's camera used to start; `heart` (south middle) and
`stilts` (west) opened on fog until the live check of wave 22 caught it, and `heart`'s base at the south edge then
showed ground beyond the map until the view was kept on it. Missions did it already; now both share the one rule.

## Tests (`tests/unit/rts-jungle-maps.test.ts`, `rts-maps.test.ts`, `rts-terrain-export.test.ts`)
- Every jungle map: `world: 'jungle'`, its size and family, both starts free of rock, terrain and green; no patch, vent
  or heap on rock, water or a cliff, under another or a main building, or with green round it; both main buildings
  reach every patch and vent of their side and each other; each map has green over at least a fifth of its open cells.
- `firebreak`: every way from the hive to the HQ crosses green.
- `delta`: every way from one base to the other crosses a river (a ford or the bridge).
- `hollow`: the hive's cell is lower than the commander's start.
- The terrain export holds the jungle maps' green (the art draws none of it, but the export checks the rules).
- `rts-skirmish.test.ts`: on every map the camera starts within nine cells of the commander's HQ.
