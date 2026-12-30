---
id: 253-worlds-8-and-9
title: Worlds 8 and 9 - the Ground Command on the Campaign Globe
edition: TopRun
depends_on: [177-rts-command-map, 226-rts-jungle-campaign]
relates: [143-rts-control, 220-rts-field-base, 227-rts-jungle-cinema]
source_files:
  - src/game/field-worlds.ts
  - src/scenes/map.ts
  - src/scenes/map-globe.ts
  - src/scenes/map-top.ts
  - src/scenes/routes.ts
  - src/scenes/rts/command-map.ts
  - src/scenes/rts/command-map-view.ts
  - src/scenes/rts/command-map-panels.ts
  - src/scenes/rts/command-entry.ts
  - src/scenes/rts/doctrine-panel.ts
routes: []
models: []
test_files:
  - tests/unit/field-worlds.test.ts
data_flow: mixed
last_synced: 2026-12-31
status: complete
phase: all
mdd_version: 11
tags: [rts, campaign, globe, map, progress, unlock, ground-command]
path: Campaign/Worlds
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
sister_projects: []
---

# Worlds 8 and 9

## Purpose
Owner, 2026-12-30: *"Der Echtzeit-Teil sind neue Welten, wie vorher jede Welt. Du hast sie als Unterwelten angelegt, zu
erreichen per Radio. Das sind einfach Welt 8 (Wüste), 9 (Dschungel) …"* The Ground Command is no game beside the campaign
any more but its next worlds.

## Rules
- The globe (picker of the campaign map) has **world 8, the desert** and **world 9, the jungle** after the seven flown ones.
  The steppe comes as world 10.
- Their missions are numbered on from the campaign's last: 211–216 in the desert, 217–222 in the jungle. Inside the code
  the Ground Command keeps its own count (`fieldNo`).
- **Opening:** world 8 after the last mission of world 7, world 9 when every desert mission has a star. Whoever had begun the
  Ground Command before this change keeps it open. The admin has everything.
- On such a world the campaign map shows its field map with the missions, the difficulty, the doctrine and the way into the
  field camp. A pilot whose newest world is a field world lands there.
- The way in through the base, a radio in the command post, is gone, with its room. The newsreels are on the tape shelf with
  the other films.

## Test plan
- `field-worlds.test.ts`: numbering, the unlock order, a pilot who had begun early, the admin.
- In the browser: globe with 8 and 9, launch a mission from each, the camp and back.
