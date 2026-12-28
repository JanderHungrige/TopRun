---
id: 134-rts-tech-tree
title: RTS Tech Tree - What Each Building, Unit and Research Needs, the Armoury's Weapon and Armour Levels, the Lab's Ballistics and Fusion Cells
edition: TopRun
depends_on: [133-rts-fuel]
relates: [135-rts-new-units, 136-rts-alien-tiers, 138-rts-tech-scene]
source_files:
  - src/data/rts/research.ts
  - src/data/rts/match-kinds.ts
  - src/game/rts/match-tech.ts
  - src/game/rts/match-orders.ts
  - src/game/rts/match-economy.ts
  - src/game/rts/match-combat.ts
  - src/game/rts/match-power.ts
  - src/game/rts/match.ts
routes: []
models: []
test_files:
  - tests/unit/rts-tech-tree.test.ts
data_flow: writes-existing
last_synced: 2026-12-27
status: complete
phase: 1
mdd_version: 11
tags: [rts, tech-tree, research, upgrades, armoury, lab, requirements, ground-command]
path: Game/RTS/TechTree
integration_contracts: []
satisfies_contracts: []
known_issues: []
---

# RTS Tech Tree

## Purpose
The owner asked for *"Techtree mit Forschung … immer mal wieder neue Einheiten"*. A tech tree makes a match grow:
each building opens the next, research makes the army stronger in steps, and new units arrive as the tree is climbed.
The rules are a table (`src/data/rts/research.ts`) and pure checks (`src/game/rts/match-tech.ts`).

## New buildings (the commander)
| building | price | time | power | hp | armour | size | does |
|---|---|---|---|---|---|---|---|
| armoury | 150 | 40 s | −2 | 900 | 1 | 2 | weapon and armour research |
| lab | 150 + 100 fuel | 50 s | −3 | 800 | 1 | 2 | ballistics, fusion cells; opens artillery and the airfield |
| airfield | 200 + 150 fuel | 55 s | −3 | 1100 | 1 | 3 | trains gunships (doc 135) |

## What needs what
| thing | needs a finished |
|---|---|
| depot, armoury, MG nest, bunker | barracks |
| lab | depot |
| airfield | lab |
| cannon tower, flak | armoury |
| rocket trooper (barracks) | armoury |
| artillery (depot) | lab |
| levels 2 and 3 of the armoury's research | lab |
| hive: glider, brute | evolution 1 (doc 136) |
| hive: bombard | evolution 2 |

Everything else needs nothing. A building or unit whose need is missing is refused with `locked`; the scene shows
it greyed with what it needs (doc 138). A need is met while one finished building of the kind stands; losing it
locks the thing again (what is already queued finishes).

## Research
| research | at | levels | price a level (minerals + fuel, time) | effect a level |
|---|---|---|---|---|
| infantry weapons | armoury | 3 | 100 + 75, 50 s / 175 + 125, 65 s / 250 + 175, 80 s | rifleman +1, rocket trooper +2 damage |
| infantry armour | armoury | 3 | the same | +1 armour for the commander's infantry (engineers too) |
| vehicle weapons | armoury | 3 | 125 + 100, 55 s / 200 + 150, 70 s / 275 + 200, 85 s | tank +3, artillery +5, gunship +1 damage |
| vehicle armour | armoury | 3 | the same | +1 armour for tanks, artillery and gunships |
| ballistics | lab | 1 | 150 + 150, 70 s | +1 range for cannons: tanks, cannon towers, artillery |
| fusion cells | lab | 1 | 100 + 100, 50 s | each generator makes 15 power instead of 10 |
| evolution (hive) | hive | 2 | 150 + 100, 60 s / 200 + 150, 90 s | doc 136 |

- `research {id, kind}` starts the next level at a finished building of the right kind: refused `kind` (wrong
  building, or every level done), `queue` (the building already researches, or another building researches the
  same thing), `locked` (need missing), `cost` / `fuel`. `cancelResearch {id}` stops it and pays all back.
- Research runs like training: slowed by short power for the commander (doc 128); when it ends the side hears
  "{research} {level} done" and the level counts at once for every unit, alive or new.
- A building researches one thing at a time; the hive researches while it trains drones.
- Effects are read through `weaponOf(m, side, kind)` (damage and range with upgrades) and `armourOf(m, side, kind)`;
  combat, armed buildings and bunkers use them. `power()` counts fusion cells.

## Test plan (`tests/unit/rts-tech-tree.test.ts`)
- A depot is refused `locked` before a barracks stands and accepted after; the lab needs the depot, the airfield the
  lab, the tower the armoury; losing the armoury locks the tower again.
- Infantry weapons 1 at the armoury costs 100 + 75, takes 50 s, then a rifleman hits a warrior for 6 + 1 − 1;
  level 2 is `locked` without a lab; a second armoury cannot research the same thing at once.
- Infantry armour 1 makes a warrior's blow on a rifleman 1 weaker; vehicle armour 1 a tank's.
- Ballistics gives a tank 7.5 range; fusion cells make a generator give 15.
- Research at half power takes twice as long; cancelling pays everything back.
