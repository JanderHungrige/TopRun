---
id: 131-rts-hold-the-base
title: RTS Hold the Base - Growing Alien Waves with Gliders, the Bot Building Supply, Power and Defences, Hold-Out Test and Balance
edition: TopRun
depends_on: [130-rts-air, 126-rts-bot-match]
relates: [125-rts-hive-ai, 126-rts-bot-match, 129-rts-defences]
source_files:
  - src/game/rts/hive-ai.ts
  - src/game/rts/bot-commander.ts
  - src/game/rts/bot-fortify.ts
  - src/game/rts/brain-kit.ts
routes: []
models: []
test_files:
  - tests/unit/rts-hold-the-base.test.ts
  - tests/unit/rts-bot-match.test.ts
  - tests/unit/rts-hive-ai.test.ts
data_flow: writes-existing
last_synced: 2026-12-27
status: complete
phase: 1
mdd_version: 11
tags: [rts, ai, hive, waves, bot, balance, defences, playtest, ground-command]
path: Game/RTS/HoldTheBase
integration_contracts: []
satisfies_contracts: []
known_issues: []
---

# RTS Hold the Base

## Purpose
Prove with headless matches that the defences matter and that both brains still play a whole game under the new
rules (doc 128's supply and power, doc 129's defences, doc 130's gliders).

## The hive
- Waves grow as before (each waits for 3 more fighters than the last).
- From minute 7 a nest also trains gliders: one for every four warriors and spitters; gliders go with the waves
  and pick buildings first.

## The bot commander
- Builds quarters when its supply is 4 from full, a generator before anything that would draw more power than it
  makes.
- `fortify` (a new setting): an MG nest and a sandbag line in front of the base after the barracks, a cannon tower
  after the depot, flak once it has seen a glider, and repairs damaged buildings with one engineer.
- `BOT_STEADY` fortifies; `BOT_PASSIVE` only mines; `BOT_TURTLE` mines, builds supply, power and defences but no
  army (`fortify` 2: three MG nests, three towers, two flak).
- The fortifying lives in `bot-fortify.ts`; `brain-kit.ts` has `spare()` and `powerFor()`, which start a generator
  when a building would draw more power than is left.

## Measured (headless playtests, 2026-12-27, Normal, skirmish map)
| match | result | time | lost (commander / hive) |
|---|---|---|---|
| steady bot, seeds 1–9 | 8 won, 1 lost (seed 2) | won 11.9–22.4 min (median 13.2), lost 18.1 | 44–137 / 85–212 |
| passive bot (no defences, no army), seeds 1–3 | lost | 5.8 min | 16 / 0 |
| turtle (defences, no army), seeds 1–3 | held to the 40-minute limit | 40 min | 1–11 / 235–246 |

- The steady bot builds quarters, a generator, an MG nest, a sandbag line, a cannon tower and flak on its own and
  never runs short of power (0 s at a share below 1). Matches are longer than in wave 2 (7–10 min) and inside the
  12–20 minute target in six of nine seeds.
- The MG nest first had range 7 and won every fight against warriors before they could reach it; at range 6 a pack of
  three still dies to one nest in about 20 s, and the steady bot loses one seed in nine.
- The turtle holds far longer than twice the passive bot: the hive's waves do not grow past about 30 supply, and a
  defended base outlasts them. That is wanted for Normal (defending the base is the point of the tower-defence
  part), but the hive does not yet escalate; research (wave 4) and the difficulty levels (wave 5) must make late
  waves strong enough to break a base that only builds defences.
- A whole match takes 1.3–2.6 s headless (turtle 4.5 s for 40 minutes); in the browser, with the bot playing the
  commander's side, VICTORY came at 13.1 min, drawing 0.19 ms a frame.

## Test plan
- `tests/unit/rts-hold-the-base.test.ts`: the turtle (defences, no army) holds out at least twice as long as the
  passive bot (no defences); the hive's waves bring gliders after minute 7.
- `tests/unit/rts-bot-match.test.ts` and `rts-hive-ai.test.ts` keep passing under the new rules (whole matches end,
  nobody goes below 0 minerals). The steady bot's window for seed 1 is now 5–25 minutes (seed 7 takes 22), and
  "the same way twice" compares the first four minutes, so the slower matches keep the test file fast.
