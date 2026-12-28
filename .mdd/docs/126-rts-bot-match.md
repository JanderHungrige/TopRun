---
id: 126-rts-bot-match
title: RTS Bot Match - A Scripted Commander Plays Whole Matches Against the Hive in a Unit Test; First Balance Numbers
edition: TopRun
depends_on: [125-rts-hive-ai]
relates: [123-rts-match-core, 124-rts-combat, 125-rts-hive-ai]
source_files:
  - src/game/rts/bot-commander.ts
routes: []
models: []
test_files:
  - tests/unit/rts-bot-match.test.ts
data_flow: greenfield
last_synced: 2026-12-27
status: complete
phase: 1
mdd_version: 11
tags: [rts, bot, playtest, balance, headless, ground-command]
path: Game/RTS/BotMatch
integration_contracts: []
satisfies_contracts: []
known_issues: []
---

# RTS Bot Match

## Purpose
Balance needs playtests (project rule), and a real-time strategy match is too long to playtest by hand after every
change. A scripted commander plays the human side against the hive brain (doc 125), headless, in a unit test: the
match must end, the same way every run, and its length and outcome are the first balance numbers. Later waves grow
this into per-difficulty playtests (wave 5).

## The bot (`src/game/rts/bot-commander.ts`)
`commanderBot(params)` returns a brain (doc 123) that thinks once a second — a steady, average player:
- Engineers: trains them until 16, keeps idle ones mining.
- A generator whenever power left ≤ 4 and none is being built; a barracks at 150 minerals once it has 8 engineers; a
  vehicle depot when the barracks stands; a second barracks when 400 minerals pile up.
- Riflemen and tanks whenever there are minerals; the army waits in front of the HQ toward the hive.
- Defence: enemies within 14 cells of its buildings draw the whole army.
- Attack: once the army draws 24 ± 6 power (by the match's chance) it attack-moves on the hive, and every unit
  trained after that follows; when the army falls below half of that it gathers again in front of its base.
- `passive: true` — the same bot that only mines and builds generators: the hive must beat it.

## Measured (Normal)
Measured with the bot matches and kept up to date with every balance change:

| Match (2026-12-27) | Outcome | Length |
|-------|---------|--------|
| steady bot vs hive, seed 1 | won | 8.3 min |
| steady bot vs hive, seeds 2–9 | 5 won (7.1–10.3 min), 3 lost (9.6–9.9 min) | |
| passive bot vs hive | lost | 5.8 min |

The planned target was 12–20 minutes. Matches are shorter (7–10) because wave 2 has no defences and no research;
walls, towers and bunkers (wave 3) and the tech tree (wave 4) make matches longer, and wave 5 sets the length per
difficulty. Making the aliens' fighters cheaper turned it over completely (warrior 40 / spitter 65: the bot lost all eight;
45 / 70: all eight too), so the prices stay at 50 and 75. One game of the eight-seed run takes about 1 s.

## Test plan (`tests/unit/rts-bot-match.test.ts`)
- The steady bot beats the hive (`'won'`) with seed 1 in 5–25 minutes (5–15 before wave 3's defences; see doc 131),
  never in debt, and plays the first four minutes the same way twice.
- The passive bot loses (`'lost'`) in under 8 minutes.
- Over seeds 2–9 every match ends and the steady bot wins at least five.
- The whole test file runs in under 20 s (about 9 s).
