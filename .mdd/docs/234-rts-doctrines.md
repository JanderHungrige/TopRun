---
id: 234-rts-doctrines
title: RTS Doctrines - A Small Advantage Picked for Each Mission, Opened by Stars across the Worlds
edition: TopRun
depends_on: [173-rts-missions, 175-rts-command-save, 177-rts-command-map]
relates: [179-rts-campaign-balance, 229-rts-full-test-2]
source_files:
  - src/data/rts/doctrines.ts
  - src/game/rts/doctrine.ts
  - src/game/rts/mission.ts
  - src/game/rts/match-options.ts
  - src/game/rts/match.ts
  - src/game/command-save.ts
  - src/scenes/rts/command-map.ts
  - src/scenes/rts/doctrine-panel.ts
  - src/scenes/rts/mission-end.ts
  - src/i18n/doctrines.ts
routes: []
models: []
test_files:
  - tests/unit/rts-doctrines.test.ts
  - tests/unit/rts-command-save.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: in_progress
phase: 1
mdd_version: 11
tags: [rts, campaign, progression, stars, doctrine, ground-command]
path: RTS/Campaign/Doctrines
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Doctrines

## Purpose
Full test 2 (doc 229): stars opened only paint. Every world began from nothing, and nothing a commander had earned came
along. A doctrine is a small, lasting reward that is also a decision: many are open, **one** goes on a mission.

## The doctrines
| Doctrine | Opens at | What it does |
|---|---|---|
| Blind-Eye Quartermaster | 2 stars | +150 minerals at the start |
| Old Hands | 4 | one more rifle squad at the start, already Seasoned |
| Fuel Convoy | 7 | +120 fuel at the start |
| Sandbag Diploma | 10 | pioneers build a quarter faster |
| Stretcher Drill | 14 | healers heal 40 % more; refilling a squad costs half |
| Short Basic Training | 18 | the barracks trains 15 % faster |
| Paper Reconnaissance | 23 | the enemy's main base is on the map from the start |
| Scrap Contract | 28 | a quarter of a lost unit's minerals comes back |

Totals count over all worlds (36 stars so far). None is needed: the campaign is balanced without one (doc 229).

## Use
- The campaign map has a DOCTRINE button on the map picture's upper left corner, naming the pick; a panel shows all eight with what they do, the locked ones with
  the stars they need. The pick is kept per pilot and applies to every mission until changed.
- The debrief names a doctrine the new stars opened.
- The mission takes the doctrine picked when it starts and keeps it, also when continued: the saved play carries it.
- The skirmish knows no doctrines, so its records stay comparable.

## Rules
`Match.doctrine` (null = none) is read by the few places it changes: the start (`mission.ts`), build and train pace, heal
rate and refill price, the burial of the dead. Side 0 only.
