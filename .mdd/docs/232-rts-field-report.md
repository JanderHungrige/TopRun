---
id: 232-rts-field-report
title: RTS Field Report - Attacks Beaten Off, Promotions, the Battle Report and Skirmish Records
edition: TopRun
depends_on: [127-rts-match-scene, 152-rts-squads, 176-rts-mission-scene, 190-rts-skirmish]
relates: [215-rts-full-test-harness, 229-rts-full-test-2]
source_files:
  - src/game/rts/field-report.ts
  - src/game/rts/assault.ts
  - src/game/rts/skirmish-records.ts
  - src/game/rts/match-combat.ts
  - src/game/rts/match-step.ts
  - src/render/rts/report-look.ts
  - src/scenes/rts/match-hud.ts
  - src/scenes/rts/mission-end.ts
  - src/scenes/rts/match-scene.ts
  - src/scenes/rts/skirmish-panel.ts
  - src/game/command-save.ts
routes: []
models: []
test_files:
  - tests/unit/rts-field-report.test.ts
  - tests/unit/rts-assault.test.ts
  - tests/unit/rts-skirmish-records.test.ts
data_flow: mixed
last_synced: 2026-12-29
status: in_progress
phase: 1
mdd_version: 11
tags: [rts, success, statistics, records, veterans, ground-command]
path: RTS/Match/Field Report
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Field Report

## Purpose
Full test 2 (doc 229): the game hid the player's successes. The end screen said what was trained and lost, never what
was beaten; a wave thrown back passed without a word; a skirmish left nothing behind. Challenge needs its answer.

## During the match
- **Attack beaten off** (`assault.ts`, pure, watched by the scene). An attack begins when `ASSAULT_FROM` = 3 enemy
  fighters stand within `ASSAULT_NEAR` = 14 cells of the commander's buildings, and is over when none has for
  `ASSAULT_OVER` = 4 s. If at least three attackers fell: *"Attack beaten off — 9 enemies down"* with a short fanfare.
  Attackers that merely wander off say nothing.
- **Promotions.** A squad reaching a rank (doc 152) raises `ranked`: gold chevrons rise over it and *"Rifle squad
  promoted: Veterans"* (Seasoned, Veterans, Elite Guard).

## The battle report
The match keeps, for both sides, units lost and their value, buildings lost, and the fighting value on the field every
`CURVE_EVERY` = 10 s; and for each unit its `kills`. The best unit of the match (most kills, then most damage) is
remembered after it falls.

The end screens — skirmish and campaign debrief — show: *enemies destroyed*, *own losses*, *value destroyed : lost*,
buildings razed, the **unit of the match** with its portrait name, kills and rank, and the **army curve**: both sides'
strength over the match, so the turning point can be seen. The unit of the match has a line of its own.

## Skirmish records
`command.records` keeps the best winning time for each map, family and difficulty. The skirmish panel shows it beside
the choice, with a medal for the hardest difficulty that map and family were beaten on (bronze Easy, silver Normal,
gold Hard, a black star Brutal) and how many of all pairs are beaten. The end screen says *NEW RECORD*.

## Stars that ask for something
A mission's *within* bonus was a gift: the average bot needed half the par. The pars are set to about 1.5 times the
casual bot's time on Normal (doc 229 has the table).
