---
id: 124-rts-combat
title: RTS Combat - Weapons, Armour, Damage, Targeting, Chasing, Retaliation, Attack-Move and Deaths
edition: TopRun
depends_on: [123-rts-match-core]
relates: [123-rts-match-core, 125-rts-hive-ai, 126-rts-bot-match]
source_files:
  - src/game/rts/match-combat.ts
  - src/data/rts/match-kinds.ts
routes: []
models: []
test_files:
  - tests/unit/rts-match-combat.test.ts
data_flow: greenfield
last_synced: 2026-12-27
status: complete
phase: 1
mdd_version: 11
tags: [rts, combat, damage, armour, targeting, attack-move, balance, ground-command]
path: Game/RTS/Combat
integration_contracts: []
satisfies_contracts: []
known_issues: []
---

# RTS Combat

## Purpose
How units fight in a Ground Command match (doc 123): who shoots whom, how much it hurts, when a unit chases and when
it gives up. Pure, part of `stepMatch`. The first numbers below are a starting point; the bot match (doc 126) measures
them and every change is recorded here with the playtest that justified it.

## Stats (`src/data/rts/match-kinds.ts`)
Distances in cells, speeds in cells a second, times in seconds. Range is from edge to edge.

| Kind | HP | Armour | Speed | Radius | Sight | Damage | Range | Cooldown |
|------|----|--------|-------|--------|-------|--------|-------|----------|
| engineer | 40 | 0 | 2.4 | 0.3 | 7 | 4 | 0.3 | 1.2 |
| rifleman | 45 | 0 | 2.2 | 0.3 | 8 | 6 | 5 | 0.9 |
| tank | 200 | 2 | 1.8 | 0.5 | 9 | 30, splash 0.6 | 6.5 | 1.8 |
| drone | 40 | 0 | 2.4 | 0.3 | 7 | 4 | 0.3 | 1.2 |
| warrior | 70 | 1 | 2.9 | 0.35 | 8 | 8 | 0.3 | 0.8 |
| spitter | 70 | 0 | 2.3 | 0.35 | 9 | 9, +24 vs vehicles | 7 | 1.6 |

| Building | HP | Armour |
|----------|----|--------|
| hq | 1500 | 1 |
| generator | 400 | 1 |
| barracks | 1000 | 1 |
| depot | 1100 | 1 |
| hive | 2000 | 1 |
| nest | 800 | 1 |

Buildings have no weapons in wave 2 (towers and bunkers are wave 3).

**The counter triangle** (playtested, `tests/unit/rts-match-combat.test.ts`, for the same minerals): warriors beat
riflemen (3 v 3: one warrior left), the tank's splash beats warriors (1 v 3: the tank keeps 116 of 200), the
spitters' acid beats the tank (2 v 1: one spitter left), riflemen beat spitters (3 v 2: one rifleman left). The first
numbers (tank 160 hp, 22 damage, no splash; spitter 12 damage, range 5.5) let one tank lose to two warriors and the
spitter lose to everything, so they were changed to the table above.

## Damage
- A hit does `max(0.5, damage + bonus − armour)` (bonus: the spitter's acid against vehicles). A splash weapon also
  does half damage to the target's side standing within its splash. Shots hit at once (`shot` event for the scene:
  from, to, weapon).
- A unit at 0 hit points dies at the end of the tick (`death` event); a building that dies opens its cells. Anything
  aiming at it looks for a new target.
- Every shot a unit fires adds to its experience (`exp`), the seed of the wear levels (doc 121; what wear does in play
  is wave 3's).

## Targeting
- An armed unit that is idle, stopped, on an attack-move, or whose target died looks for the nearest enemy within its
  sight four times a second. Enemies that can fight come first, then other units, then buildings.
- Workers do not look for fights: they hit back only when hit while idle.
- A unit that is hit while idle or stopped turns on its attacker if it can reach it.
- On a plain `move` units do not stop to fight.
- An attacked base raises an `attacked` event (the scene warns at most every 10 s).

## Fighting
- In range: stand, turn toward the target (a tank turns its turret), and fire whenever the cooldown allows.
- Out of range: chase — straight when the target is within 3 cells, else along a flow field to its cell (re-asked when
  the target changes cell).
- A target found by looking is given up when it gets further than sight + 2 from the unit; the unit then goes on with
  its attack-move or stands. An ordered `attack` chases until the target dies or a new order comes.

## Test plan (`tests/unit/rts-match-combat.test.ts`)
- Damage: a rifleman hits a warrior for 5, a spitter's acid hits a tank for 31, an engineer a nest for 3; deaths
  remove the unit and open a building's cells.
- Targeting: an idle rifleman shoots a warrior that walks into sight and prefers a warrior to a nest; a moving one
  does not stop; an attack-move fights on the way and then reaches its goal.
- A worker hit while idle hits back; a stopped rifleman shoots what comes into range but does not chase out of sight.
- Chasing: a rifleman ordered to attack a fleeing drone follows it round a rock.
- First balance checks: four riflemen beat two warriors; two warriors beat one rifleman; the counter triangle above.
