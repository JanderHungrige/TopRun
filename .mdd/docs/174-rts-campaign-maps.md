---
id: 174-rts-campaign-maps
title: RTS Campaign Maps - The Landing Zone, the Pass, the Vents and the Glass Desert for World 1's Missions
edition: TopRun
depends_on: [165-rts-maps, 173-rts-missions]
relates: [176-rts-mission-scene, 179-rts-campaign-balance]
source_files:
  - src/data/rts/campaign-maps.ts
  - src/data/rts/match-map.ts
  - src/data/rts/maps.ts
  - src/render/rts/salt-layer.ts
routes: []
models: []
test_files:
  - tests/unit/rts-campaign-maps.test.ts
  - tests/unit/rts-maps.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: complete
phase: 1
mdd_version: 11
tags: [rts, campaign, maps, desert, salt-pan, ground-command]
path: RTS/Campaign/Maps
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Campaign Maps

## Purpose
World 1's six missions (doc 173) are played on six maps: the dunes and the salt pan of the skirmish (doc 165) for
missions 4 and 6, and four new ones drawn for their mission's lesson. Campaign maps are not mirrored — the player and
the enemy need not have the same ground — but each side has its own mining at home, every patch and vent is reachable,
and the enemy's way in is the one the mission wants the player to watch.

## The maps (`src/data/rts/campaign-maps.ts`)
| Map | Mission | Size | Player | Enemy | What shapes it |
|---|---|---|---|---|---|
| `landing` *Landing Zone* | 1 | 48 × 48 | south-west | a scavenger camp north-east | small and open: a few dune rocks, eight patches at home, a small field half-way, two scrap heaps by the camp; the camp is close, so the tutorial's last goal is one short march |
| `pass` *The Pass* | 2 | 64 × 64 | south, middle | the camp far north | a ridge right across the map with two gaps (west and middle): every wave comes through one of them, so walls, MG nests and a bunker at the gaps hold the line |
| `vents` *The Vents* | 3 | 64 × 64 | west | east | two vents at home for the first pumps, two more out in the field by a mineral field, broken rock lines north to south that leave lanes between the bases |
| `flats` *The Glass Desert* | 5 | 64 × 64 | north-west | the Stewards south-east | the salt crust (like the salt pan, doc 166), rock banks scattered on the diagonal, a contested field with a vent in the middle |

Each map keeps the skirmish's rules for a map (doc 123): the start is the main building's top-left cell, workers stand
west of the HQ (east of the enemy's main), patches are single cells, vents 2 × 2. `landing` holds 300 minerals at the
start; the others 200 (a mission may give more, doc 173).

## Map ids
`MapId` adds `landing`, `pass`, `vents` and `flats`; `MAPS` holds all six (the dev URL `?map=` opens any of them);
`saltPatches` treats `flats` as a salt flat like `saltpan`.

## Tests (`tests/unit/rts-campaign-maps.test.ts`, `rts-maps.test.ts`)
- Every campaign map: its size, both starts free of rock, no patch, vent or heap on rock, on another or under a main
  building; both main buildings reach every patch and vent of their own side and each other.
- The pass: every way from the enemy's camp to the HQ crosses the ridge through one of its two gaps.
- The map table holds the six maps; `mapFrom` reads each.
