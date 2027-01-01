---
id: 269-rts-sleepers
title: RTS Sleepers - Frozen Nests of the Swarm That Wake When It Gets Warm
edition: TopRun
depends_on: [125-rts-hive-ai, 267-rts-cold]
relates: [270-rts-winter-maps, 271-rts-winter-campaign]
source_files:
  - src/game/rts/sleepers.ts
  - src/data/rts/swarm-kinds.ts
routes: []
models: []
test_files:
  - tests/unit/rts-sleepers.test.ts
data_flow: writes-existing
last_synced: 2027-01-01
status: in_progress
phase: 1
mdd_version: 11
tags: [rts, winter, swarm, sleepers, heat, ground-command]
path: RTS/Swarm/Sleepers
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Sleepers

## Purpose
The Swarm came here too, and the cold caught it on the march. All over the winter's maps lie lumps of ice with dark shapes in them. They hurt nobody. They are only asleep.

## The rule (`src/game/rts/sleepers.ts`)
- A map names its sleepers (`MatchMap.sleepers`: a cell and a brood); each is a Swarm building `cocoon` (2 × 2, 260 health, no weapon, does not see, blocks its cells), there whatever family holds the map. Nobody builds one.
- **Heat wakes it:** eight seconds of warmth on one of its cells, added up (they fade at a quarter of that pace in the cold). From half of it on the ice sweats and cracks.
- **Noise wakes it:** a loss of 30 health. Shells that fall beside it count by their splash.
- **Awake** it bursts and lets its brood out: five warriors, or three warriors and two spitters, or a brute and two warriors. They go for the nearest thing that is warm: whoever lit the fire.
  They are the enemy's side; with the Warpacks or the Stewards on the map they still fight only the commander, for the commander brought the fire.
- A fire of the **enemy's** wakes nothing: they know where the lumps lie.
- Shot to pieces in one blow (its whole health within the tick) it lets nothing out: a salvo of artillery can clear one, at a price.

## For the player
Carry the fire round them, or use them: a drum thrown beside a nest is a bad neighbour for whoever stands there next. The first lump seen gets a radio line. The bonus *let them sleep* counts the woken ones.

## What one sees
Milky blue ice with something oxblood and folded inside, rime, a snow cap; three looks; woken: drops, glowing cracks, acid-green light, then shards.

## Tests
`rts-sleepers.test.ts`: cold they sleep for a quarter of an hour; a kitchen parked beside one wakes it after eight seconds, one driving past does not; the brood goes for the fire's owner; a single shot of 30 wakes it, a salvo of its whole health does not; the enemy's fire does not; the count for the bonus.
