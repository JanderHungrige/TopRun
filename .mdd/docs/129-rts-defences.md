---
id: 129-rts-defences
title: RTS Defences - Fences, Walls, Sandbags and Trenches as Lines, Cover, MG Nests, Cannon Towers, Flak, Bunkers, Repairs and Breaching Walls
edition: TopRun
depends_on: [128-rts-supply-power, 124-rts-combat]
relates: [124-rts-combat, 128-rts-supply-power, 130-rts-air, 131-rts-hold-the-base, 132-rts-battle-marks]
source_files:
  - src/game/rts/match-defence.ts
  - src/game/rts/match-works.ts
  - src/game/rts/match-combat.ts
  - src/game/rts/match-orders.ts
  - src/game/rts/match-sites.ts
  - src/game/rts/match-step.ts
  - src/data/rts/match-kinds.ts
routes: []
models: []
test_files:
  - tests/unit/rts-defences.test.ts
data_flow: writes-existing
last_synced: 2026-12-31
status: complete
phase: 1
mdd_version: 11
tags: [rts, defences, tower-defence, walls, trenches, sandbags, bunker, mg-nest, tower, flak, repair, ground-command]
path: Game/RTS/Defences
integration_contracts: []
satisfies_contracts: []
known_issues: []
---

# RTS Defences

## Purpose
The tower-defence part the owner asked for: the commander's base must be held against growing alien waves with
fences, walls, sandbag emplacements, trenches, MG nests, bunkers, flak and towers. All are buildings an engineer puts
up (menu `DEFEND`), and all are rules in the pure match (doc 123).

## The defences
| Kind | Minerals | Time | HP | Armour | Size | Power | What it does |
|------|---------:|-----:|---:|-------:|-----:|------:|--------------|
| fence | 10 | 4 | 120 | 0 | 1 | 0 | blocks the way; cheap and quick |
| wall | 30 | 8 | 600 | 4 | 1 | 0 | blocks the way; hard to break |
| sandbags | 15 | 5 | 250 | 2 | 1 | 0 | blocks the way; cover for own infantry next to it |
| trench | 20 | 8 | — | — | 1 | 0 | units walk through it; cover for own infantry in it; cannot be attacked |
| MG nest | 100 | 25 | 500 | 2 | 2 | 0 | machine gun: 4 damage, range 7, every 0.2 s, ground only |
| bunker | 150 | 30 | 1200 | 4 | 2 | 0 | up to 4 riflemen or engineers inside, safe, shooting 1 cell further |
| cannon tower | 175 | 35 | 900 | 3 | 2 | −3 | cannon: 35 damage, range 8, every 2.4 s, splash 0.7, ground only; off without power |
| flak | 125 | 25 | 600 | 2 | 2 | −2 | 12 damage, range 9, every 0.5 s, splash 0.6, air only; off without power |

- **Lines:** fences, walls, sandbags and trenches are placed as a line: the first tap marks where it starts, the
  second where it ends (one cell per step, diagonals allowed: no unit squeezes between two diagonal cells), a tap on
  the line builds it. Every affordable cell becomes a site at once and is paid at once (at most 24 cells); the
  selected engineers build them one after another (an engineer who finishes a site goes on with the nearest
  unfinished own site within 6 cells).
- **Cover:** a ranged hit on own infantry (not tanks, not gliders) standing in a trench or within 1.5 cells of a
  sandbag does half damage. Melee is not stopped by cover.
- **Armed buildings** (MG nest, tower, flak) aim at the nearest enemy they can hit in range, fighters first; they
  never move. Enemies treat them, and a manned bunker, as fighters when choosing what to shoot.
- **Bunker:** tap it with riflemen or engineers selected and they walk in (at most 4). Inside they cannot be hit,
  shoot from the bunker's edge with 1 cell more range, and do not move. `LEAVE` (bunker selected) lets them out; when
  the bunker falls they come out alive.
- **Repairs:** tap a damaged own building with engineers selected: each mends it as fast as it was built (at least
  10 hit points a second) for a quarter of its price over the full repair, paid as it goes; it stops when the
  building is whole or the minerals run out.
- **Breaching:** a unit whose goal or target lies behind a wall it cannot get round attacks the nearest enemy wall,
  fence or sandbag in its way (within its sight + 4). When enemies choose targets on their own, walls and fences come
  last (after fighters, workers and other buildings).
  - "Cannot get round" (checked once a second while a chaser gets no closer): the target's flow field cannot be
    followed from where the unit stands, or the field's goal (the open cell nearest a building that is walled in
    tight) does not touch the building. A crowd queueing at a gap is not shut out and does not break the wall.
  - A glider's acid is made for buildings (`vsBuilding`), so it picks buildings before units.
- **Gates** are not in this wave (wave 3's open research): a gap in the wall is the way out.

## Data
- `BuildingStats` gains `power` (doc 128), `solid` (blocks cells; false for the trench), `targetable` (false for the
  trench), `weapon?`, `powered?` (fires only with full power), `cover?`, `holds?` (bunker), `line?`.
- `Building` gains `cooldown`, `target` and `aim` (an armed building's turret); `Unit` gains `inside` (the bunker
  it sits in, 0 = outside) and `born` (doc 132).
- Orders: `buildLine { ids, kind, cells }`, `enter { ids, bunker }`, `unload { id }`, `repair { ids, target }`;
  unit orders `enter { bunker }` and `repair { target }`.
- `m.cover` — a cell grid of the commander's cover, redrawn when a sandbag or trench is finished or lost.

## Test plan (`tests/unit/rts-defences.test.ts`)
- `lineCells` from (2, 2) to (6, 4) gives five cells, first and last at the ends; a line of walls is paid and placed at
  once, cells the player cannot afford are left out, engineers build them one after another.
- A trench does not block the way and cannot be targeted; a rifleman in it takes half the spitter's damage.
- An MG nest kills warriors that walk into range; a tower without power does not fire, with power it does.
- Riflemen enter a bunker, are not hit, shoot from it, and come out when it falls.
- Engineers repair a wall back to full and pay for it.
- Warriors sent at an HQ walled in on all sides break through the wall and reach it; with a gap they walk round.

## Since then
- 2026-12-31: A site nobody works on can be gone on with (doc 251), and squads man and leave a trench on an order (doc
  252).
