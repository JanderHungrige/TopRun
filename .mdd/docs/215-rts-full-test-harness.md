---
id: 215-rts-full-test-harness
title: RTS Full Test - Match Statistics and the Tournament of Every Family, Map and Difficulty
edition: TopRun
depends_on: [126-rts-bot-match, 144-rts-ai-balance, 153-rts-balance-kit, 154-rts-enemy-families]
relates: [214-rts-bot-roster, 216-rts-full-test-report]
source_files:
  - src/game/rts/match-stats.ts
  - src/game/rts/tourney.ts
routes: []
models: []
test_files:
  - tests/unit/rts-match-stats.test.ts
  - tests/unit/rts-tourney.test.ts
  - tests/unit/rts-tourney-report.test.ts
data_flow: reads-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, balance, bot-playtest, statistics, tournament, full-test, ground-command]
path: Game/RTS/Balance/FullTest
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Full Test — Statistics and the Tournament

## Purpose
The owner asked for a complete test of the game with all units and the 3D terrain (canyons, plateaus, bridges,
fords) — balance, fun and structure — using what makes StarCraft and its peers good (*"Bericht + Fixes direkt"*).
The research report (`reports/Echtzeitstrategie Design und Balance.md`, kept out of the repo) asks for a fixed set
of numbers from bot playtests: win share per family at the same skill, the spread of match lengths (long stalemates
show turtling), the time to the first attack, the exchange of value lost, and the use of every unit (a unit no
optimised army picks lies under the cost curve). This doc is the tooling that measures them; doc 216 holds what it
found and what was fixed.

## Match statistics (`match-stats.ts`)
Fed each tick after `tickMatch`, before the events are cleared (`recordTick`), closed at the end (`closeStats`):
- **firstShot** — when the first shot of the match is fired; **fighting** — seconds with a shot;
  **longestLull** — the longest stretch without a shot after the first one (to the end).
- Per side: **made** and **lost** units by kind, **valueLost** (minerals + fuel), **peakArmy** (supply of fighting
  units, no workers), **banked** (seconds holding 600 minerals or more: money not spent), **firstHit** (when its units
  or buildings were first attacked), **buildingsLost**, **armyAt** (the value of its fighting units at minutes 3, 6,
  10 and 15: the power windows).
- **stuck** — units on a move order, not fighting, that stood within half a cell for 20 s (sampled every 5 s), each
  counted once, by kind: pathing faults the terrain may cause.

## The tournament (`tourney.ts`)
- `playEntry({ map, family, level, seed })` — the steady commander bot (`BOT_STEADY`, doc 126) against the family's
  brain (`enemyBrain`, doc 154) on the map, to the end or 40 minutes, with its statistics. Deterministic.
- `summarize(played, [ours, theirs])` — the share won, lost and still open; the match length (lowest, median,
  highest); the medians of the first shot, the first hit on the commander and the longest lull; each side's kinds made
  in all and its fighting kinds never made; stuck units; the trade (the enemy's value lost over the commander's); and the
  power windows — at minutes 3, 6, 10 and 15 the median of the commander's army value over the enemy's, over the
  matches still running (the RTS report: who is strong early and who late, and whether it changes sides).

## The report (`rts-tourney-report.test.ts`)
Skipped unless `RTS_TOURNEY=1`. Plays every family × map × difficulty × `RTS_SEEDS` seeds (3 by default) and prints,
per family, a line per difficulty and per map on Normal, and the kinds made and never made on each side.
`RTS_TOURNEY_OUT` writes the results as JSON; `RTS_MAPS`, `RTS_FAMILIES`, `RTS_LEVELS` narrow it. A match takes about
three seconds; the whole grid (252 matches) runs in the background.

## Tests
- `rts-match-stats.test.ts`: the first shot, fighting seconds, a loss by kind and value and the side hit; the peak
  army without workers and banked seconds; the army values at minute 3; a unit held in place on a move order counts as stuck once, one that walks
  does not.
- `rts-tourney.test.ts`: an entry plays the same twice; the summary's shares, lengths, kinds made and never made,
  first shot, trade and power windows.
