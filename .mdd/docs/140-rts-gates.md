---
id: 140-rts-gates
title: RTS Gates - Paths per Side, a Wall Segment the Commander Passes and the Aliens Must Break
edition: TopRun
depends_on: [129-rts-defences]
relates: [129-rts-defences, 131-rts-hold-the-base]
source_files:
  - src/game/rts/paths.ts
  - src/game/rts/match-move.ts
  - src/game/rts/match.ts
  - src/data/rts/match-kinds.ts
  - src/render/rts/standins-defence.ts
routes: []
models: []
test_files:
  - tests/unit/rts-gates.test.ts
data_flow: writes-existing
last_synced: 2026-12-27
status: complete
phase: 1
mdd_version: 11
tags: [rts, gates, pathing, defences, walls, ground-command]
path: Game/RTS/Gates
integration_contracts: []
satisfies_contracts: []
known_issues: []
---

# RTS Gates

## Purpose
Wave 3 left it open (doc 129): one grid served both sides, so a gate could not be open for one side only and a gap in
the wall had to be the gate — which let the aliens in too. With paths per side a wall ring can have real gates.

## Rules
- **Gate:** a line building of the commander's DEFEND menu (after the wall): 40 minerals, 10 s, 600 hit points, armour
  4, one cell; built in lines like walls (doc 132's line placement).
- **Paths per side:** the shared grid blocks rocks, patches, vents and every solid building, gates included. Each side
  moves on its own view of it in which **its own gates are open**. Flow fields are cached per side and goal; group
  moves, slots, sliding and stepping out of blocked cells all use the mover's side.
- The aliens see a gate as wall: walled in, they break it like any wall (doc 129's rule). A gate under construction is
  already a gate.
- A building cannot be placed on a gate's cell (the shared grid has it blocked).

## Drawing
A wall segment with yellow-and-black hazard stripes, the same height as a wall.

## Test plan (`tests/unit/rts-gates.test.ts`)
- The commander's path grid has its gate open, the hive's has it blocked; the shared grid blocks it.
- A rifleman sent through a wall line with a gate walks through the gate; a warrior sent the same way either goes
  round or, walled in, breaks the gate.
- A gate costs 40 and is built in a line like a wall.
