---
id: 258-rts-rally-points
title: RTS Rally Points - Where a Building Sends Its Troops
edition: TopRun
depends_on: [127-rts-match-scene, 252-rts-trench-duty]
relates: [246-rts-picture-buttons, 143-rts-control]
source_files:
  - src/game/rts/rally.ts
  - src/game/rts/match-economy.ts
  - src/game/rts/match-orders.ts
  - src/render/rts/rally-look.ts
  - src/scenes/rts/match-panel.ts
  - src/scenes/rts/match-commands.ts
routes: []
models: []
test_files:
  - tests/unit/rts-rally.test.ts
  - tests/unit/rts-panel-tiles.test.ts
data_flow: mixed
last_synced: 2026-12-31
status: complete
phase: all
mdd_version: 11
tags: [rts, rally, production, controls, touch, ground-command]
path: RTS/Match/Controls
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
sister_projects: []
---

# RTS Rally Points

## Purpose
Owner, 2026-12-30: *"Der User sollte Sammelpunkte für Produktionsstätten angeben können."* It was possible with a tap on the
ground while a building was selected, but nothing said so and nothing showed it.

## Rules
- Every finished building that trains has the button **RALLY / SAMMELN**. Then a tap sets the point: on the ground, or in the
  same mode **ALL n BUILDINGS** for every building of its kind, **NO FLAG** to take it away, or **BACK**.
- While the building is selected a flag stands at the point with a dashed line from its door.
- What lies under the point counts: crawlers start to mine at minerals or a vent, infantry gets down into an own trench
  (doc 252), goes into an own bunker while there is room, and everybody else walks to the point.
- If that thing is gone when a unit comes out, the unit walks to the point.
- A plain tap on the ground with a building selected sets the point, as before.

## Test plan
- `rts-rally.test.ts`: walk, mine, man a trench, enter a bunker until it is full, all of a kind, no flag.
- In the browser: set, set for all, take away; both languages.
