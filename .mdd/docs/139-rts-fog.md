---
id: 139-rts-fog
title: RTS Fog of War - What Each Side Sees and Has Explored, Enemy Buildings Remembered, Fighting Only What Is Seen
edition: TopRun
depends_on: [123-rts-match-core, 124-rts-combat]
relates: [141-rts-difficulty, 142-rts-minimap]
source_files:
  - src/game/rts/fog.ts
  - src/game/rts/match.ts
  - src/game/rts/match-step.ts
  - src/game/rts/match-combat.ts
  - src/game/rts/brain-kit.ts
  - src/data/rts/match-kinds.ts
  - src/game/rts/match-defence.ts
  - src/game/rts/match-orders.ts
  - src/game/rts/match-intent.ts
  - src/scenes/rts/match-view.ts
  - src/scenes/rts/match-events.ts
  - src/render/rts/fog-layer.ts
routes: []
models: []
test_files:
  - tests/unit/rts-fog.test.ts
data_flow: writes-existing
last_synced: 2026-12-27
status: complete
phase: 1
mdd_version: 11
tags: [rts, fog-of-war, vision, scouting, ground-command]
path: Game/RTS/Fog
integration_contracts: []
satisfies_contracts: []
known_issues: []
---

# RTS Fog of War

## Purpose
"Fog of war and a minimap" (initiative, wave 5). Until now both sides saw the whole map: the hive always knew the
commander's army, artillery could shell anything in range, and there was nothing to scout. With fog, knowing becomes
part of the game — scouting, spotters, surprise.

## Rules
- Each side has three kinds of cell: **seen now**, **explored** (seen before), and **never seen**. Vision is worked out
  every 4 ticks (5 times a second) and at the start: every live unit (not one sitting in a bunker) sees a circle of its
  `sight`, every building one of its own sight (a site only 3 cells). No line of sight yet: ridges do not block it.
- Building sight: HQ and hive 10, flak 10, tower 9, airfield 8, barracks, depot, lab, MG nest, bunker and nest 7,
  generator, quarters, pump, armoury and tap 6, wall-like lines 3.
- **Remembered buildings:** each side keeps a copy of every enemy building as it last saw it. The copy stays when the
  building is out of sight, and is forgotten once the place is seen again and the building is gone. Units are never
  remembered.
- **Fighting:** a unit or armed building only picks targets its side sees now. An order to attack a unit holds while
  the unit is seen; an order to attack a building holds while it stands (it cannot walk away). Artillery (range 11,
  sight 8) and bombards (10 / 9) therefore need someone closer to spot for them.
- **Brains:** a brain's sense of danger (`threat`) only counts enemies its side sees. What the hive knows of the
  commander's army comes from scouting (doc 141); the Brutal hive sees through the fog.
- A match can be made without fog (`makeMatch(map, seed, { fog: false })`): every cell seen. Tests of other rules use it
  where fog would only get in the way.

## Drawing (scene)
- A fog layer over the ground and everything on it: never seen almost black, explored dimmed, seen clear; soft edges
  (a 64 × 64 picture of the fog drawn stretched over the map).
- Enemy units are drawn only where side 0 sees them now; enemy buildings out of sight are drawn from the remembered
  copy, without health bars. Shots and deaths in the fog are not shown.
- Taps never pick an enemy the player cannot see.

## Test plan (`tests/unit/rts-fog.test.ts`)
- At the start the commander sees round its HQ but not the hive; a rifleman walked north explores what it passed, and
  it stays explored after it has gone.
- A remembered hive stays in memory when the scout leaves and is forgotten after it fell and the place is seen again.
- Artillery does not fire at a hive building 10 cells off that no one sees; with a rifleman beside the target it fires.
- An ordered attack on a warrior is dropped when the warrior is out of sight; on a building it holds.
- Without fog every cell is seen.
