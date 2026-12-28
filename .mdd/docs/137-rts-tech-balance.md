---
id: 137-rts-tech-balance
title: RTS Tech Balance - The Bot Commander Pumps Fuel, Researches and Trains the New Units, Measured Matches, the Turtle Falls
edition: TopRun
depends_on: [136-rts-alien-tiers, 131-rts-hold-the-base]
relates: [126-rts-bot-match, 131-rts-hold-the-base, 136-rts-alien-tiers]
source_files:
  - src/game/rts/bot-commander.ts
  - src/game/rts/bot-tech.ts
  - src/game/rts/bot-fortify.ts
  - src/game/rts/brain-kit.ts
routes: []
models: []
test_files:
  - tests/unit/rts-bot-match.test.ts
  - tests/unit/rts-hold-the-base.test.ts
data_flow: writes-existing
last_synced: 2026-12-27
status: complete
phase: 1
mdd_version: 11
tags: [rts, bot, balance, playtest, research, tech, ground-command]
path: Game/RTS/TechBalance
integration_contracts: []
satisfies_contracts: []
known_issues: []
---

# RTS Tech Balance

## Purpose
Prove with headless matches that the tech tree keeps the game whole: the steady bot climbs it and still wins most
matches against the evolving hive, and doc 131's open gap closes (a base with only defences falls).

## The bot commander
- Builds a pump on a home vent once its barracks stands and a second when the depot stands; wants 16 engineers on
  minerals plus three a pump.
- `tech` (a new setting, on for `BOT_STEADY`): an armoury after the depot, a lab when it has 300 minerals and 100
  fuel to spare; researches vehicle weapons, infantry weapons, then the armours, ballistics and fusion cells as it
  can pay; trains one rocket trooper for every three riflemen, one artillery for every three tanks once the lab
  stands. An airfield and two gunships when it is rich (500 minerals, 300 fuel).
- The fortifying of doc 131 builds the armoury first where a tower or flak needs it.
- `BOT_PASSIVE` and `BOT_TURTLE` do no research and train no army, as before.

## Targets (Normal, skirmish map)
- The steady bot wins at least five of eight seeds; matches last 12–25 minutes.
- The passive bot still loses within 8 minutes.
- The turtle falls after the hive's second evolution: within 40 minutes, and later than minute 12.

## Measured (filled in by the playtests)
Headless matches on `SKIRMISH_MAP`, hive on normal, 2026-12-27 (after the final values above: pump 2.4 s a trip,
brutes one in 8, brute vsBuilding 10, the turtle's guns growing with time).

| Bot | Seeds | Result | Notes |
|---|---|---|---|
| passive | 1–2 | lost at 6.1 min | the first warrior waves are enough |
| turtle | 1–4 | lost at 17.4 / 18.0 / 17.8 / 16.1 min | hive evolved at 6.3 and 12.5 min; bombards (evolution 2) out-range the towers |
| steady | 1–9 | won all 9 in 10.6–16.4 min | mostly level-1 armoury research; seeds 6 and 9 also ballistics or fusion; trains rockets, artillery and gunships seldom because matches end early |

No match ran into debt of minerals or fuel. Experiments on the way (turtle): without evolution it held 40 min;
without brutes 17–21 min; without gliders 22–25 min; with brutes one in 4 and vsBuilding 20 it fell at about 11 min —
too early, hence brutesPer 8 and vsBuilding 10. A pump trip of 1.5 s gave 152 fuel a minute — too much, hence 2.4 s
(about 100 a minute with three engineers).

## Test plan
- `tests/unit/rts-bot-match.test.ts`: the steady bot wins seed 1 within 5–30 minutes, never in debt of minerals or
  fuel, and at least five of seeds 2–9; it researched something and trained a new unit kind.
- `tests/unit/rts-hold-the-base.test.ts`: the passive bot falls within 8 minutes; the turtle holds more than twice
  as long but falls within 40 minutes once bombards come.
