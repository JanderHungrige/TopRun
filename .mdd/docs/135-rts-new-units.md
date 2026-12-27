---
id: 135-rts-new-units
title: RTS New Units - Rocket Troopers, Mobile Artillery with a Minimum Range, Gunships, Large Targets
edition: TopRun
depends_on: [134-rts-tech-tree, 130-rts-air]
relates: [124-rts-combat, 136-rts-alien-tiers, 137-rts-tech-balance]
source_files:
  - src/data/rts/match-kinds.ts
  - src/game/rts/match-combat.ts
  - src/game/rts/match-defence.ts
routes: []
models: []
test_files:
  - tests/unit/rts-new-units.test.ts
data_flow: writes-existing
last_synced: 2026-12-27
status: complete
phase: 1
mdd_version: 11
tags: [rts, units, rockets, artillery, gunship, air, combat, ground-command]
path: Game/RTS/NewUnits
integration_contracts: []
satisfies_contracts: []
known_issues: []
---

# RTS New Units

## Purpose
"Immer mal wieder neue Einheiten": three new units for the commander, each opened by the tech tree (doc 134) and each
with a job the old ones cannot do — rockets against big and flying aliens, artillery that outranges the alien
bombards (doc 136), gunships that strike from the air where walls and rocks are in the way.

## Large targets
- Units gain `large` (tank, artillery, gunship; the hive's brute and bombard). Wave 2's `vsVehicle` bonus becomes
  `vsLarge`: the spitter's acid (+24) and the rocket (+16) hit large targets harder.

## The units
| unit | where | price | time | supply | hp | armour | speed | sight | weapon |
|---|---|---|---|---|---|---|---|---|---|
| rocket trooper | barracks (armoury) | 75 + 25 fuel | 22 s | 1 | 50 | 0 | 2.1 | 8 | 12 dmg, +16 vs large, range 6, every 1.8 s, hits ground and air |
| mobile artillery | depot (lab) | 150 + 100 fuel | 40 s | 3 | 140 | 1 | 1.4 | 8 | 40 dmg, +20 vs buildings, range 11, minimum 3, every 3.5 s, splash 1.2 |
| gunship | airfield | 200 + 125 fuel | 45 s | 4 | 220 | 1 | 3.0 | 10 | 9 dmg, range 5, every 0.5 s, hits ground |

- Rocket troopers are infantry (they go into bunkers, take infantry upgrades and cover).
- Artillery is a vehicle (hull and turret); it **cannot fire at anything closer than 3 cells** (edge to edge): it
  does not pick such targets, and an ordered target that comes that close is not shot until it moves off.
  Without fog of war (wave 5) it aims at anything in its range.
- The gunship flies like the glider (doc 130: straight, over walls and rocks, drawn above its shadow) and is a
  vehicle for upgrades and bonuses; riflemen, rocket troopers, spitters and flak can hit it.

## Test plan (`tests/unit/rts-new-units.test.ts`)
- A rocket hits a tank-sized alien (a brute) for 12 + 16 − armour and a glider at all; a rifleman's bullet gets no
  large bonus.
- Artillery shells a warrior 10 cells away and leaves one standing 2 cells away alone.
- A gunship flies over a wall line, kills warriors that cannot hit back, and a spitter can shoot it.
- A rocket trooper can enter a bunker; artillery cannot.
