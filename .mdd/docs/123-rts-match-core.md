---
id: 123-rts-match-core
title: RTS Match Core - The Pure 20 Hz Match, Map, Orders, Movement, Mining, Building, Production, Power, Win and Loss
edition: TopRun
depends_on: [122-rts-look-test]
relates: [124-rts-combat, 125-rts-hive-ai, 126-rts-bot-match, 127-rts-match-scene]
source_files:
  - src/game/rts/match.ts
  - src/game/rts/match-move.ts
  - src/game/rts/match-orders.ts
  - src/game/rts/match-economy.ts
  - src/game/rts/match-sites.ts
  - src/game/rts/match-step.ts
  - src/game/rts/spatial.ts
  - src/data/rts/match-kinds.ts
  - src/data/rts/match-map.ts
routes: []
models: []
test_files:
  - tests/unit/rts-match-core.test.ts
data_flow: greenfield
last_synced: 2026-12-27
status: complete
phase: 1
mdd_version: 11
tags: [rts, match, simulation, economy, minerals, building, production, supply, power, pathing, ground-command]
path: Game/RTS/Match
integration_contracts: []
satisfies_contracts: []
known_issues: []
---

# RTS Match Core

## Purpose
The rules of one Ground Command match (initiative ground-command, wave 2): two sides on one map, the commander (the
player) and the hive (the aliens). The owner: *"Das Wichtigste ist ja erstmal das Grundspiel, die Mechanik,
Balance"*. Everything that decides what happens is here, pure and deterministic, so a bot can play whole matches in a
unit test (doc 126) and the scene (doc 127) only draws and turns taps into orders. Combat is doc 124, the alien AI
doc 125.

## Time and determinism
- One tick is `DT = 0.05` s (20 ticks a second). `stepMatch(m)` advances one tick; the scene runs ticks on a fixed
  clock and draws units between their last two positions (`px, py` → `x, y`).
- `tickMatch(m, brains)` first lets each brain (an AI or the bot, `(m) => void`) give orders, then steps.
- No clock and no `Math.random`: the match has a seeded generator (`core/rng`) that only brains use. Lists are walked
  in a fixed order. Same seed, same orders → the same match, tick for tick.
- `m.events` collects what happened this tick for the scene (shots, deaths, finished buildings, trained units, power
  shortages, attacks on a base). `tickMatch` empties it at the start of every tick; `stepMatch` alone keeps adding,
  so a test can read a whole run.

## The map (`src/data/rts/match-map.ts`)
- 64 × 64 cells of desert. Rocks are blocked rectangles; a ridge across the middle has three gaps.
- The commander starts south-west: HQ at cells (8, 51), five engineers, 200 minerals. The hive starts north-east:
  hive at (53, 10), five drones, 200 minerals. Two more mineral fields lie half-way along the west and east edges.
- A **mineral patch** is one blocked cell with 1500 minerals (1000 in the far fields); eight patches by each base.
- Buildings block their cells while they stand; rocks and patches always. A depleted patch is gone and its cell opens.

## Kinds (`src/data/rts/match-kinds.ts`)
Working names; the faction's real names and looks come with the art pass (wave 6).

| Kind | Side | Cost | Time s | Power | Footprint | Made by |
|------|------|------|--------|-------|-----------|---------|
| engineer | commander | 50 | 12 | 1 | — | hq |
| rifleman | commander | 50 | 18 | 1 | — | barracks |
| tank (the light tank) | commander | 150 | 30 | 3 | — | depot |
| hq (command HQ) | commander | 400 | 90 | +10 | 3 × 3 | engineer |
| generator | commander | 100 | 20 | +8 | 2 × 2 | engineer |
| barracks | commander | 150 | 40 | — | 3 × 3 | engineer |
| depot (vehicle depot) | commander | 200 | 45 | — | 3 × 3 | engineer |
| drone | hive | 50 | 12 | 1 | — | hive |
| warrior | hive | 50 | 16 | 1 | — | nest |
| spitter | hive | 75 | 20 | 2 | — | nest |
| hive | hive | 400 | 90 | +10 | 3 × 3 | drone |
| nest (brood nest) | hive | 150 | 35 | +8 | 2 × 2 | drone |

Hit points, armour, speed, size and weapons are doc 124's table, in the same file.

## Power (the supply limit)
- Every unit draws power (the table's column); HQs and generators (hives and nests) give it once finished. The cap is
  the sum, at most 100. Shown as `POWER 14/26` (`STROM 14/26`).
- A unit draws power from the moment its training starts. A building whose next unit would go over the cap waits and
  raises a `power` event once (the scene says "Build a generator"). Wave 3 makes power real for buildings too.

## Orders (`src/game/rts/match-orders.ts`)
`issue(m, side, order)` checks and applies one order and returns `null` or the reason it was refused
(`'cost' | 'place' | 'queue' | 'kind'`). Orders for the other side's things are ignored. Short power does not refuse
a training order: the unit waits in the queue (below).

| Order | Effect |
|-------|--------|
| `move` ids → point | The units drive there as one group, each to its own slot (look test's formation, doc 122) |
| `attackMove` ids → point | As move, but they fight whatever they meet on the way (doc 124) |
| `attack` ids → target | They chase and fight that unit or building |
| `stop` ids | They stand; armed units still fight what comes into range |
| `gather` ids → patch | Workers mine it (other units just move there) |
| `build` worker → kind, cell | Pays at once; the worker walks there and starts the site (refused: `cost`, `place`) |
| `resume` workers → site | Engineers go on building an unfinished site |
| `train` building → kind | Pays at once, up to five in the queue (refused: `cost`, `queue`, `kind`) |
| `cancel` building | Takes the last unit out of the queue and pays it back |
| `rally` building → point or patch | New units go there (workers sent to a patch mine it) |

A new order replaces the old one. A worker that is sent elsewhere before it reached its building site gets the
cost back.

## Movement (`src/game/rts/match-move.ts`)
- Pathing as in the look test: a flow field to the goal; straight at the goal once within 3 cells **and nothing blocks
  the straight line** (without that check, workers walked straight at a patch behind another patch and stuck there:
  income was 425 a minute for sixteen engineers instead of 750). Fields are cached by goal cell (64 at most, oldest
  out) and thrown away when a building goes up or comes down.
- A group moves at its slowest member's speed, so warriors and spitters arrive together.
- Units push each other apart (centres `r₁ + r₂` apart, a moving unit takes 80 % of a push against a standing one) and
  slide along blocked cells. Workers busy mining pass through each other, so the mining lanes never jam.
- A unit that finds itself in a blocked cell (a building went up on it) is moved to the nearest open cell.
- Vehicles turn their hull (and aim their turret); infantry and aliens face where they go.

## Mining
- A worker walks to its patch, mines 2.5 s, carries 5 minerals to the nearest finished drop-off (HQ for engineers,
  hive for drones) and goes back. One worker mines a patch at a time; one that finds its patch busy takes the
  nearest free patch within 6 cells, or waits by it.
- A worker sent to a depleted patch goes to the nearest patch with minerals left, else stands.

## Building (`src/game/rts/match-economy.ts`, `match-sites.ts`)
- A site must lie inside the map on open cells (no rock, patch or building) with no enemy unit on it; own units on it
  are moved off when it starts.
- **Engineers build** (the commander): the site appears with 10 % of its hit points when the engineer arrives; it
  grows while an engineer stands next to it and pauses when none does. More engineers do not build faster.
- **Drones become the building** (the hive): the drone walks there and is used up; the site grows by itself.
- A finished building gives power and can train; an unfinished one can be attacked and lost (no refund).
- `findSite(m, side, kind, x, y)` — for brains: the nearest open spot in rings around a point that keeps one free cell
  around the building and two cells from any patch.

## Production
- A building trains its queue one unit at a time. When a unit is done it appears on the nearest open cell around the
  building (toward the rally point) and goes to the rally point; workers rallied to a patch start mining.

## Win and loss
After each tick: a side without any HQ (the commander) or hive (the hive), finished or not, has lost. `m.result` is
`'won'` (the hive fell), `'lost'` (the commander's last HQ fell) or `null`.

## Test plan (`tests/unit/rts-match-core.test.ts`)
- The start: both bases, workers and minerals as above; power 5/10 for both.
- Mining: one engineer brings 5 minerals in a trip, and with eight patches and sixteen engineers the income in a
  minute lands between 500 and 900; a busy patch sends a worker to the next; a depleted patch opens its cell.
- Building: a generator costs 100, its site appears when the engineer arrives, grows only while an engineer is
  there, then raises power by 8; a site on a rock or a patch is refused (`place`); a drone is used up by its nest.
- Production: training pays and queues at most five; cancel pays back; a unit waits when power is short and raises one
  `power` event; trained units walk to the rally point.
- Orders for the other side's units are ignored; a worker sent away before its site started gets the cost back.
- Movement: a group's units reach their slots without overlapping; a unit caught under a new building is moved out.
- The same seed and orders give the same state after 2 000 ticks (compared field by field).
- Win and loss: destroying the hive gives `'won'`, the last HQ `'lost'`.
