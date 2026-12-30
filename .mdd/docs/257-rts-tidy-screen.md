---
id: 257-rts-tidy-screen
title: RTS Tidy Screen - Goals That Fold Away and Groups by a Tap
edition: TopRun
depends_on: [143-rts-control, 176-rts-mission-scene]
relates: [246-rts-picture-buttons]
source_files:
  - src/scenes/rts/mission-hud.ts
  - src/scenes/rts/mission-scene.ts
  - src/scenes/rts/match-groups.ts
  - src/game/rts/control-groups.ts
  - src/game/settings.ts
routes: []
models: []
test_files:
  - tests/unit/rts-control-groups.test.ts
  - tests/unit/profiles.test.ts
data_flow: mixed
last_synced: 2026-12-31
status: complete
phase: all
mdd_version: 11
tags: [rts, hud, touch, controls, goals, groups, ground-command]
path: RTS/Match/Controls
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
sister_projects: []
---

# RTS Tidy Screen

## Purpose
Owner, 2026-12-30: *"Ziele sollte man ausblenden können. Wie werden Gruppen gebildet (auf dem Tablet)?"* The goals took a
quarter of the screen for a whole mission, and storing a group needed a long press nobody was told about.

## Rules
- **Goals:** the panel has *hide ×* at its top right; a tap on its head folds it to a small tag **GOALS 1/4 ▸**, which
  opens it again. The choice is a setting of the device (`goalsHidden`) and holds for the next missions. A goal that is
  reached still shows its message.
- **Groups:** while own units are selected, every empty slot of the strip shows a **+** and a plain tap stores the selection
  there. A tap on a full slot selects the group, a second one soon after goes there, a long press stores anew, as before.
- Keys as before (doc 143).

## Test plan
- `rts-control-groups.test.ts`: which slot takes a selection. `profiles.test.ts`: the setting survives.
- In the browser with touch: fold and unfold, store and recall three groups.
