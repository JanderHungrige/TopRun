---
id: 141-rts-difficulty
title: RTS Difficulty - Easy, Normal, Hard and Brutal Hives That Scout, Expand, Time Their Attacks and Raid
edition: TopRun
depends_on: [125-rts-hive-ai, 136-rts-alien-tiers, 139-rts-fog]
relates: [125-rts-hive-ai, 144-rts-ai-balance, 143-rts-control]
source_files:
  - src/data/rts/difficulty.ts
  - src/game/rts/hive-ai.ts
  - src/game/rts/hive-tiers.ts
  - src/game/rts/hive-intel.ts
  - src/game/rts/hive-expand.ts
  - src/game/rts/hive-raids.ts
  - src/game/rts/hive-war.ts
  - src/game/rts/match-fuel.ts
  - src/game/rts/match.ts
routes: []
models: []
test_files:
  - tests/unit/rts-difficulty.test.ts
  - tests/unit/rts-hive-ai.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: complete
phase: 1
mdd_version: 11
tags: [rts, difficulty, ai, hive, scouting, expansion, ground-command]
path: Game/RTS/Difficulty
integration_contracts: []
satisfies_contracts: []
known_issues: []
---

# RTS Difficulty

## Purpose
The owner (initiative): *"Hier kann man verschiedene Schwierigkeitsstufen bei Beginn der Welt wählen und im Menü
einstellen."* and *"Mit einfacherem Start zum Reinkommen."* Wave 5 settles what each level changes: the hive plays
better, not just bigger — it scouts, expands, times its attacks and raids — and only Brutal cheats, openly.

## The four hives
| | Easy | Normal | Hard | Brutal |
|---|---|---|---|---|
| first wave | 8:00 | 5:00 | 4:45 (Warpacks 5:00, Stewards 5:30) | 3:30 |
| between waves | 210 s | 150 s (Warpacks 165) | 130 s | 120 s |
| smallest wave / grows by | 5 / 2 | 9 / 2 (Warpacks 5 / 2) | 8 / 5 (Warpacks and Stewards 6 / 3) | 8 / 4 |
| dares to attack with (share of the commander's known army) | always | 0.9 | 0.8 | 0.7 |
| drones | 9 | 14 | 17 | 20 |
| taps | 4:00 | 0:00, 5:00 | 0:00, 4:00 | 0:00, 3:30 |
| evolves | 12:00 (once) | 5:40, 11:30 | 4:30, 9:30 | 4:00, 8:00 |
| second hive | never | 12:00 | 7:00 | 6:00 |
| scouts | never | a drone at 1:30, then every 3 min | a drone at 1:30, then every 2 min (a glider once it has one) | sees through the fog |
| times its attacks | by the clock | by the clock, and straight after evolving | by the clock, and straight after evolving | whenever it is strong enough (at most once a minute), and after evolving |
| glider raids on the miners | — | — | 4 gliders every 2 min | 5 gliders every 2 min |
| mining (doc 229) | ×0.85 (Warpacks and Stewards ×0.9) | ×0.9 | ×1.3 (Warpacks ×1.25, Stewards ×1.35) | ×1.6 (Warpacks ×1.8) |
| a due wave not strong enough goes anyway after | — (never waits) | 2 min | 3 min | never: it waits (doc 216) |
| further hives when its fields run dry, on its own side only (doc 229) | — | yes | yes | yes |
| bled dry (no fields, under 200 minerals) | storms with all it has (doc 229) | the same | the same | the same |

The numbers are doc 144's measured ones (the first tables made Easy's late first wave its biggest, Normal too hard
for the steady bot with fog, and Hard easier than Normal with small eager waves).

The tables live in `src/data/rts/difficulty.ts` (`HIVES`, with `HiveParams`); `HIVE_NORMAL` is `HIVES.normal`. The
brain takes its table or a function returning it (`hiveBrain(() => HIVES[level])`), so a change in the MENU applies at
the next think. The brain is split by job: `hive-ai.ts` (economy, nests, troops), `hive-tiers.ts` (taps, evolution,
drones wanted), `hive-intel.ts` (scouting, what it knows), `hive-expand.ts`, `hive-raids.ts` and `hive-war.ts` (waves).

## Scouting and what the hive knows
- The hive knows where the commander's HQ stands (the start), not its army. It keeps the strongest commander army
  (supply of its fighters) it has seen in the last three minutes; before it has seen any it guesses one supply a
  minute.
- A scout is a drone (or a glider on Hard) sent to the commander's HQ; it turns back once it has seen the HQ or after 40
  seconds and goes back to work. Whatever it sees counts like any other sighting.
- The Brutal hive uses the true numbers.

## Expanding
- From its time the nests save the 400 minerals too; once it can pay them on top of what it saves, the hive sends a
  drone to build a second hive at the nearest mineral field no drop-off serves (the middle of the patches within 6 cells
  of the nearest free patch; on the skirmish map the field half-way up its edge). It then wants 8 more drones per extra
  hive, and every hive trains them. The commander wins only when every hive has fallen (doc 123's rule: all main buildings).

## Timing
- After each evolution the hive starts its next wave at once if the wave is big enough (Normal and up).
- Brutal does not wait for the clock: it checks once a minute and goes when big and strong enough (`eager`). Hard did
  too in the first table; its small waves fed the steady bot (doc 144), so Hard keeps the clock.
- A wave leaves without its scout and raiders.
- Raids: Hard and Brutal send their gliders (4 or 5, not those mustered for a wave) at the commander's miners every
  two minutes; the raid turns home when half the gliders are lost.

## Defences
From wave 21 every family's brain builds its own ground gun and anti-air gun (doc 218): none on Easy, one ground gun
from the sixth minute on Normal, more and earlier on Hard and Brutal, anti-air once a commander flier has been seen. The
Swarm builds fewer and later (each costs it a drone).

## Mining bonus
`Match.income` is each side's mining factor (1 by default); Brutal sets the hive's to 1.6 and Hard to 1.4 (1.15 until wave 19) — every
trip delivers that much more minerals and fuel. Until wave 10 it was 1.25 on Brutal and 1 on Hard; the commander's new
roles (crawlers, pioneers, medics, the Stomper, doc 172) made the steady bot win 8 of 9 on Brutal and Hard, so both got
more (each family's own factor is in its table: Warpacks 1.2 / 1.45, Stewards 1.02 / 1.25). Later balance waves set
Brutal to 1.6 for all three without this paragraph or the difficulty lines following. The full test (doc 216) set Hard
to 1.4 (the Warpacks 1.3: at 1.4 they won Hard by the eighth minute, under doc 144's 10–30) — at 1.15 / 1.2 / 1.02 the
steady bot won Hard 86 % of the time, the Swarm and the Stewards every match — and the Warpacks' Brutal to 1.8 (the steady bot won 43 % at 1.6). Every Hard and Brutal line now names its
bonus (`rts.d.hardLine` … `rts.d.brutalGlow`): difficulty is behaviour first, then an open bonus.

## Test plan (`tests/unit/rts-difficulty.test.ts`)
- The tables get harder from Easy to Brutal (earlier first wave, more drones, earlier evolution).
- Against the turtle: Easy evolves once by minute 15 and stays on one hive; a hive due to expand early builds its
  second hive and drones mine there.
- Normal sends a scout to the commander's HQ by 3:00.
- Hard's raid: four gliders fly at the commander's mineral line and turn home at half losses; Normal does not raid.
- Before any sighting the hive guesses a supply a minute; Brutal knows the true army.
- Brutal's income: a drone's trip brings 6.25 minerals, and a difficulty changed mid-match applies at the next think.
