---
id: 251-rts-site-help
title: RTS Site Help - Going On With a Building Site That Was Left
edition: TopRun
depends_on: [127-rts-match-scene, 249-rts-building-sites]
relates: [143-rts-control, 246-rts-picture-buttons]
source_files:
  - src/game/rts/site-help.ts
  - src/game/rts/match-works.ts
  - src/game/rts/match-intent.ts
  - src/scenes/rts/match-panel.ts
  - src/scenes/rts/match-commands.ts
  - src/render/rts/site-fx.ts
routes: []
models: []
test_files:
  - tests/unit/rts-site-help.test.ts
data_flow: mixed
last_synced: 2026-12-31
status: complete
phase: all
mdd_version: 11
tags: [rts, building, engineer, controls, bug, ground-command]
path: RTS/Match/Buildings
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
sister_projects: []
---

# RTS Site Help

## Purpose
Owner, 2026-12-30: *"Fehler: abgebrochene Bauten können nicht fortgesetzt werden."* When the engineer of a site fell or was
sent elsewhere, its site stood there for good: nothing the player could do took the work up again.

## Rules
- **Tap it with engineers selected:** they go on with it. A tap counts on the site's footprint and on the cell above it,
  where its walls are drawn.
- **Tap the site alone:** its panel has the button **GO ON / WEITERBAUEN**. It sends the nearest engineer with nothing to
  do, else the nearest one that mends or mines; one that builds something else is left to it. Without any engineer the
  message says so.
- The button is not there while somebody has the order to build the site.
- What was paid stays paid, and the progress stays: work goes on where it stopped. Several engineers on one site do not make
  it faster (doc 127).
- **A hammer sign** pulses over an own site nobody works on, so it is seen (doc 249).

## Test plan
- `rts-site-help.test.ts`: attended or not, who is sent, the site under a tap, going on from where it stopped, the refusal
  without an engineer.
- In the browser: stop the engineer, tap the site, go on.
