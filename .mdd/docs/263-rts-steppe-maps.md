---
id: 263-rts-steppe-maps
title: RTS Steppe Maps - Six Maps of the Steppe, Up to 96 Cells, with Farms, a Railway Bank and a Second Enemy Start
edition: TopRun
depends_on: [184-rts-height-terrain, 187-rts-height-maps, 240-rts-wild-ground, 260-rts-grass-wind]
relates: [261-rts-two-enemies, 262-rts-rescue, 264-rts-steppe-campaign, 266-rts-steppe-art]
source_files:
  - src/data/rts/match-map.ts
  - src/data/rts/map-ids.ts
  - src/data/rts/maps.ts
  - src/data/rts/steppe-maps.ts
  - src/data/rts/steppe-maps-2.ts
  - src/data/rts/rims.ts
  - src/data/rts/ruins.ts
routes: []
models: []
test_files:
  - tests/unit/rts-steppe-maps.test.ts
  - tests/unit/rts-maps.test.ts
  - tests/unit/rts-terrain-export.test.ts
data_flow: writes-existing
last_synced: 2026-12-31
status: complete
phase: 1
mdd_version: 11
tags: [rts, maps, steppe, large-map, grass, railway, second-enemy, skirmish, ground-command]
path: RTS/Maps/Steppe
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Steppe Maps

## Purpose
World 3's six missions (doc 264) on six maps, and the owner's wish *"Sind die Karten eigentlich unterschiedlich groß?"*: until now
48 and 64 cells, here up to **96**. The steppe is width: long sight lines, fields of tall grass (doc 260) as islands and belts,
low banks and gullies instead of mesas, few crossings, room to go round.

## Size (measured 2026-12-31)
The simulation costs the same on 64, 80 and 96 cells (0.24, 0.23 and 0.25 ms a tick over 12 000 ticks with two armies, the worst
tick 18, 13 and 22 ms): units decide the cost, not cells. The terrain sheets hold only what is raised or cut, so a flat large map is
no larger a download than a mountainous small one. The view stays 1280 × 720 at the same zooms; the minimap keeps its size.

## The maps (`src/data/rts/steppe-maps.ts`, `steppe-maps-2.ts`; `world: 'steppe'`)
| Map | Mission | Size | Enemies | Player | Enemy | What shapes it |
|---|---|---|---|---|---|---|
| `longgrass` *Long Grass* | 1 | 64 | Warpacks | south-west | camp north-east | one big sea of grass across the middle with three mown lanes; burning it with the wind opens the way |
| `cutoff` *Cut Off* | 2 | 80 | Warpacks | far south-west | camp north-east | the outpost on a low bank in the middle north, a gully with two bridges and a ford between it and the player |
| `granary` *The Granary* | 3 | 64 | Stewards | south | beacon north | an abandoned farm in the middle: silos, a windbreak, fields in strips of tall grass; the rich fields lie there |
| `deadline` *Dead Line* | 4 | 80 | Stewards | west | beacon east | a railway bank across the whole map, higher than the land, with four ramps and two underpasses; whoever holds it sees both sides |
| `cause` *Common Cause* | 5 | 64 | Warpacks and Stewards | middle south, on a low bank | camp north-west, beacon north-east | a base with two fronts, a river in the north with three fords, grass before both |
| `horizon` *The Horizon* | 6 | 96 | Warpacks and Stewards | south-west | camp north-west, beacon east | the largest: three wide regions between two gullies and a river, five extra fields, room for two armies to pass each other unseen |

The rules of doc 225 hold (starts, patches and vents free, nothing green within a cell of them, everything reachable). `cutoff`,
`cause` and `horizon` name a second enemy start and take two enemies in the skirmish (doc 261).

## Skirmish
A third row of six maps. Any family, or two where the map takes them.

## How the maps end (doc 254)
Rivers, gullies (`canyon`), long drops, and the settlers' windbreaks of dead poplars (`forest` in the steppe). No mountains but in the
north of `horizon`: a low clay wall.

## Tests
- `rts-steppe-maps.test.ts`: the rules above for each; sizes; the mains of both sides (and the second enemy's) reach each other and
  every patch and vent of theirs; at least a sixth of the open cells under grass; `longgrass`: every straight way crosses grass;
  `deadline`: the bank is higher than both bases; `cause`: the two enemy starts are at least 24 cells apart and nearly equally far from us;
  the outpost of `cutoff` stands on free ground.
- The terrain export writes them; the art test finds their sheets.
