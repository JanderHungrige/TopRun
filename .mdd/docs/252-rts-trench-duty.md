---
id: 252-rts-trench-duty
title: RTS Trench Duty - Manning a Trench and Climbing Out
edition: TopRun
depends_on: [129-rts-defences, 181-rts-trench-art]
relates: [256-rts-trench-poses, 258-rts-rally-points]
source_files:
  - src/game/rts/trench-duty.ts
  - src/game/rts/match-orders.ts
  - src/game/rts/match-combat.ts
  - src/game/rts/match-move.ts
  - src/scenes/rts/match-panel-squad.ts
  - src/scenes/rts/match-commands.ts
routes: []
models: []
test_files:
  - tests/unit/rts-trench-duty.test.ts
data_flow: mixed
last_synced: 2026-12-31
status: complete
phase: all
mdd_version: 11
tags: [rts, trench, infantry, cover, orders, controls, ground-command]
path: RTS/Match/Defences
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
sister_projects: []
---

# RTS Trench Duty

## Purpose
Owner, 2026-12-30: *"Truppen sollten Schützengräben beziehen können oder verlassen."* Until now infantry had to be steered
into a trench by hand, and ran out of it after the first enemy.

## Rules
- **Into the trench:** tap an own finished trench with infantry selected, or press **INTO THE TRENCH / IN DEN GRABEN**,
  which takes the nearest trench within `TRENCH_NEAR` = 14 cells. The squads spread over the cells of that line, one a
  cell, the nearest free ones first; who finds none left takes up its place beside it.
- **Dug in** a squad stays down, fires over the edge and runs after nobody. It takes 0.4 of a ranged hit (`DUG_COVER`);
  just standing in a trench stays at half (doc 129).
- **Out again:** any move order, or **LEAVE THE TRENCH / GRABEN VERLASSEN**: it climbs out on the side it came from.
- When its trench cell is destroyed, the squad stands in the open and is free again.
- Vehicles, fliers and the big walkers do not fit.
- Buildings can send their troops straight into a trench (doc 258).

## Test plan
- `rts-trench-duty.test.ts`: who fits, one squad a cell, holding, cover, climbing out, a lost trench.
- In the browser: man an east–west and a north–south line, leave it, both languages.
