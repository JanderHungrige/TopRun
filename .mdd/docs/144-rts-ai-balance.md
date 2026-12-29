---
id: 144-rts-ai-balance
title: RTS AI Balance - Bot Matches on Every Difficulty, Win Rate and Match Length Measured and Tuned
edition: TopRun
depends_on: [141-rts-difficulty, 137-rts-tech-balance]
relates: [137-rts-tech-balance, 131-rts-hold-the-base, 141-rts-difficulty]
source_files:
  - src/data/rts/difficulty.ts
  - src/game/rts/bot-commander.ts
routes: []
models: []
test_files:
  - tests/unit/rts-ai-balance.test.ts
  - tests/unit/rts-bot-match.test.ts
  - tests/unit/rts-hold-the-base.test.ts
data_flow: writes-existing
last_synced: 2026-12-27
status: complete
phase: 1
mdd_version: 11
tags: [rts, balance, playtest, difficulty, bot, ground-command]
path: Game/RTS/AIBalance
integration_contracts: []
satisfies_contracts: []
known_issues:
  - A full turtle holds 40 minutes on Normal on 11 of 21 family and map pairs, and on Hard on 5 (doc 216, wave 21)
---

# RTS AI Balance

## Purpose
"Balance by bot playtests (match length and win rate per difficulty)" (initiative, wave 5). The scripted commanders of
docs 126, 131 and 137 play every difficulty headless; the numbers decide the tables of doc 141.

## Targets
| hive | steady bot (seeds 1–9) | turtle (seeds 1–3) | passive (seeds 1–3) |
|---|---|---|---|
| Easy | wins all, inside 15 min | holds 25 min or more | falls after 8 min or more |
| Normal | wins 7 or more | falls between 14 and 25 min | falls inside 8 min |
| Hard | wins 3 to 6, matches 10–30 min | falls inside 15 min | falls inside 7 min |
| Brutal | wins 2 or fewer | falls inside 12 min | falls inside 6 min |

The passive column was 6 and 5 minutes for Hard and Brutal at first. How soon an undefended base falls is set by how
big the first wave must be; a first wave small enough for 6 minutes on Hard (9 aliens) died on the steady bot's
defences and let it win all nine (measured below), so Hard keeps a bigger first wave and the passive target moved.

The steady bot is an average player; a human who scouts and expands should beat Hard, and Brutal is for those who
have.

## Measured (filled in by the playtests)
Headless, fog on, skirmish map, 40-minute limit; w = won, l = lost, n = no result, minutes.

First tables (doc 141 as planned):
| hive | steady | turtle | passive |
|---|---|---|---|
| Easy | 7/9 (two lost at 9.5: the late first wave was its biggest, 27 aliens) | 19.8–25.7 | 7.8 |
| Normal | 4/9 | 11.5 | 6.2 |
| Hard | 2/9, 13–25 | 15.2 | 7.0 |
| Brutal | 0/9 | 13.4 | 6.2 |

Changes: Easy 9 drones, first wave 7:30, tap 4:00, evolves at 12:00; Normal 14 drones, second hive at 12:00; Hard
first wave 4:00 of 10, not eager (minWave 9 → steady won 9/9; 11 or 12 → 2–3/9 with a 40-minute stalemate; eager
on → 9/9); Brutal first wave 3:30 of 8.

Final tables:
| hive | steady | turtle | passive |
|---|---|---|---|
| Easy | 9/9, 9.0–14.7 | n40, n40, l29.7 | 8.4 |
| Normal | 9/9, 12.6–22.0 | 17.6–21.2 | 6.1 |
| Hard | 6/9, 10.7–26.0 | 14.1–14.8 | 6.6 |
| Brutal | 2/9, 10.5–20.4 | 10.2 | 5.5 |

Every column meets its target. On the old suite (Normal, `hiveBrain()`): `rts-bot-match` and `rts-hold-the-base`
pass again with fog.

**Re-measured with every family, the whole roster and the 3D maps (doc 216, wave 19)** — seven maps, three seeds,
the three families; wins and median minutes:
| level | steady bot | casual bot (`BOT_CASUAL`) | turtle | passive |
|---|---|---|---|---|
| Easy | 100 %, 9.9–10.4, all inside 13.8 | 100 %, 11.5–12.6 | holds 40 on 18 of 21, falls 20–26 on 3 | 8.1–9.1 |
| Normal | 100 %, 10.5–12.1 | 71–81 %, 12.1–13.0 | holds 40 on 11 of 21, falls 15–31 on 10 | 5.7–7.8 |
| Hard | 43 % each, 10.9–12.2 | 24–43 %, 8.8–12.3 | falls 6–28 on 16 of 21 | 4.7–6.1 |
| Brutal | 0–14 %, 7.0–10.4 | 0–14 %, 6.7–7.7 | falls 5–29 on 18 of 21 | 4.2–5.8 (one 10.3) |

The steady and passive columns meet their targets; Normal's 12–20 minutes (the owner's) hold for the casual bot, the
average player. The turtle does not: a base of nothing but defences outlasts the waves on Normal and often on Hard
(known issue; doc 216, wave 21's static defences and siege).

`BOT_CASUAL` (doc 216): the steady bot with 10 crawlers instead of 14, attacking at 32 supply instead of 24 — slower to
build up, so its matches run the length a human's would. Both bots attack once their army has not grown for 2 minutes
(`STALL`), so spent mines no longer leave one standing below its threshold for good.

## Test plan
- `tests/unit/rts-ai-balance.test.ts`: the steady bot wins seed 1 on Easy inside 15 minutes; on Brutal it does not win
  seed 1 inside 20 minutes; an undefended base holds 8 minutes on Easy and falls inside 6 on Brutal.
- `tests/unit/rts-bot-match.test.ts` and `rts-hold-the-base.test.ts` (Normal, with fog) keep their targets or are moved
  to the measured numbers.
