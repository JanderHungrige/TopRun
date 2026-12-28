---
id: 187-rts-height-maps
title: RTS Height Maps - All Six Maps Rebuilt With Plateaus, Ramps, Canyons, Rivers and Bridges, and a Seventh
edition: TopRun
depends_on: [165-rts-maps, 174-rts-campaign-maps, 184-rts-height-terrain, 185-rts-bridges, 179-rts-campaign-balance]
relates: [186-rts-terrain-art, 173-rts-missions, 144-rts-ai-balance]
source_files:
  - src/data/rts/match-map.ts
  - src/data/rts/saltpan-map.ts
  - src/data/rts/campaign-maps.ts
  - src/data/rts/mesas-map.ts
  - src/data/rts/maps.ts
  - src/data/rts/missions.ts
routes: []
models: []
test_files:
  - tests/unit/rts-campaign-maps.test.ts
  - tests/unit/rts-maps.test.ts
  - tests/unit/rts-campaign-balance.test.ts
  - tests/unit/rts-bot-match.test.ts
  - tests/unit/rts-ai-balance.test.ts
  - tests/unit/rts-pack-balance.test.ts
  - tests/unit/rts-steward-ai.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: in_progress
phase: 1
mdd_version: 11
tags: [rts, maps, terrain, plateau, canyon, river, bridge, campaign, balance, ground-command]
path: Game/RTS/Map/HeightMaps
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Height Maps

Question round, 2026-12-29: which maps get height — *"Alle 6, mach aber 7 draus"*: the dunes, the salt pan and the
four campaign maps are rebuilt, and a seventh map is made for height from the start.

## Principles (StarCraft's map craft, report *Echtzeitstrategie Design und Balance*)
- **A main on high ground with one ramp**, the natural expansion below it, near the ramp: the first defence is the
  ramp, the second base must be held on the low ground.
- **Several ways across**, of different kinds: an open gap, a bridge that can be blown, a slow ford, a long way round.
  Blowing every bridge never cuts a map in two (doc 185).
- **High ground in the middle** that is worth taking (sight over the routes) but open to fliers and flares.
- Turned maps stay exactly turned (the dunes, the salt pan, the seventh).
- The missions keep their lesson: the landing zone stays small and easy, the pass is still held through its gaps
  (now a gap and a bridge), the vents' fuel stays contested, the glass desert and the salt pan are the Stewards'.

## The maps
Filled in as each is rebuilt: plateaus, ramps, canyons, rivers, fords, bridges, and what moved.

## The seventh map: the mesas (*Tafelberge*)
64 × 64, turned about the middle, the Swarm's: both mains on mesas, a canyon round the middle mesa with bridges, a
river with fords on the flanks. Playable from the lab and (wave 14) the free skirmish.

## Balance
The campaign bot (doc 179) must still win every mission on Easy and Normal inside its time band and not c1m6 on
Brutal; the skirmish bot tests (docs 126, 144, 158, 164) keep their bands. Measured before and after, recorded here.
