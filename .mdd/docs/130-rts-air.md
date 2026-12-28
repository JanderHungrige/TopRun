---
id: 130-rts-air
title: RTS Air - Alien Gliders that Fly over Walls and Rocks, Weapons that Hit Ground, Air or Both
edition: TopRun
depends_on: [129-rts-defences]
relates: [124-rts-combat, 129-rts-defences, 131-rts-hold-the-base]
source_files:
  - src/game/rts/match-move.ts
  - src/game/rts/match-combat.ts
  - src/data/rts/match-kinds.ts
routes: []
models: []
test_files:
  - tests/unit/rts-air.test.ts
data_flow: writes-existing
last_synced: 2026-12-27
status: complete
phase: 1
mdd_version: 11
tags: [rts, air, glider, flak, anti-air, flying, ground-command]
path: Game/RTS/Air
integration_contracts: []
satisfies_contracts: []
known_issues: []
---

# RTS Air

## Purpose
Walls make a base safe from the ground; the flak the owner listed needs something in the air. The hive gets
**gliders**: winged aliens that fly straight over walls, rocks and units and hunt buildings. The commander answers
with flak and riflemen (tanks and MG nests cannot shoot up).

## The glider
| Unit | Minerals | Time | Supply | HP | Armour | Speed | Sight | Weapon |
|------|---------:|-----:|-------:|---:|-------:|------:|------:|--------|
| glider | 100 | 24 | 2 | 90 | 0 | 3.4 | 9 | acid drop 10, range 1.5, every 1.1 s, +10 against buildings |

Trained in a nest. It flies: no flow field, no blocked cells, it pushes only other fliers aside and is never pushed
out of a building's cells.

## Who hits what
`Weapon.hits`: `ground` (the default), `air` or `both`.
- both: rifleman, spitter (and riflemen in a bunker).
- air: flak.
- ground: everything else (engineer, tank, drone, warrior, glider, MG nest, cannon tower).
A unit never picks, chases or answers a target it cannot hit; an ordered attack on one is refused for that unit;
splash only touches what the weapon can hit.

## Test plan (`tests/unit/rts-air.test.ts`)
- A glider sent across a wall line flies straight over it; a warrior goes round.
- A tank and an MG nest ignore a glider; riflemen and flak shoot it down.
- A glider hits a building for 20 and a rifleman for 10.
