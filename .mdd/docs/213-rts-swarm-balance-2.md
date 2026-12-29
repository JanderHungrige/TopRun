---
id: 213-rts-swarm-balance-2
title: RTS Swarm II - Counters and Bands for the Eleven
edition: TopRun
depends_on: [153-rts-balance-kit, 141-rts-difficulty, 209-rts-swarm-brood-2, 210-rts-swarm-wings-2, 211-rts-swarm-brain-2]
relates: [203-rts-warpack-balance-2, 208-rts-steward-balance-2]
source_files:
  - src/data/rts/counters.ts
  - src/data/rts/swarm-kinds.ts
  - src/data/rts/difficulty-swarm.ts
routes: []
models: []
test_files:
  - tests/unit/rts-counters.test.ts
  - tests/unit/rts-ai-balance.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, balance, counters, fight-lab, swarm, bot-playtest, ground-command]
path: Game/RTS/Balance/SwarmTwo
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Swarm II — Balance

## Counters (fight lab, doc 153)
As for the Warpacks (doc 203) and the Stewards (doc 208): the fighters among the eleven join the Swarm kinds of the
counter test and are held to the bands against the commander's six fighters (even [0.5, 2] where both can hit each
other, a counter ≥ 1.2); specialists only to their listed counters. Money test: a soft counter is turned by twice
the money in ≥ 4 of 6 runs, a hard one in ≤ 2.
- Fighters (`THEIRS` in `rts-counters.test.ts`): burster, delver, maw.
- Specialists (`SPECIALISTS`): quill and thorn (fliers only), spinner (its worth is the web), borer (anti-armour: it
  loses to everything light, by design), drifter (a ground-only flier).
- Unarmed, outside the lab: nurse, feeler, bearer.

## Measured (2026-12-29)
The commander's exchange over each of the eleven at even money (below 1 the creature wins; "—" neither can hurt the
other):

| creature | rifleman | rocket | tank | artillery | gunship | stomper |
|---|---|---|---|---|---|---|
| burster | 0.71 | 0.48 | 2.03 | 1.27 | 141 (cannot hit fliers) | 4.49 |
| quill | 209 | 177 | 187 | 158 | 0.10 | 121 |
| delver | 0.60 | 0.42 | 2.46 | 0.94 | 94 | 2.05 |
| spinner | 14.2 | 8.6 | 28.2 | 7.5 | 133 | 25.7 |
| borer | 10.5 | 5.7 | 0.72 | 0.51 | 141 | 0.44 |
| maw | 0.06 | 1.92 | 0.42 | 0.07 | 125 | 0.91 |
| thorn | 212 | 179 | — | — | 0.01 | 65 |
| drifter | 1.71 | 5.49 | 0.01 | 0.01 | — | 4.39 |

What the lab changed from the first numbers:
- **Burster**: 30 hp, 30 damage, splash 1 lost to rifles (2.22). Now 55 hp, speed 4, +45 vs infantry, splash 1.5:
  1.41 over rifles, 2.08 over rockets; tanks and stompers still answer it.
- **Delver**: 110 hp, 14 damage, splash 0.5 lost to everything (rifles 4.8). Now 140 hp, 20 damage, splash 0.8:
  1.67 over rifles, 2.4 over rockets, a fighter in the bands.
- **Borer**: +40 vs large every 1.8 s lost to tanks (0.43 over them). Now 200 hp, +75 vs large every 1.5 s: 1.39
  over tanks, 2.3 over stompers; rifles beat it hard.

The counters as they stand (`counters.ts`, "wave 18's Swarm"), with exchange and money:

| counter | kind | exchange | money |
|---|---|---|---|
| burster > rifleman | soft | 1.42 | 6/6 |
| burster > rocket | hard | 2.10 | 0/6 |
| tank > burster | soft | 2.03 | 5/6 |
| stomper > burster | hard | 4.49 | 0/6 |
| delver > rifleman | soft | 1.66 | 6/6 |
| delver > rocket | soft | 2.40 | 6/6 |
| tank > delver | soft | 2.46 | 6/6 |
| stomper > delver | soft | 2.05 | 6/6 |
| borer > tank | soft | 1.38 | 6/6 |
| borer > stomper | soft | 2.30 | 6/6 |
| borer > artillery | soft | 1.95 | 6/6 |
| rifleman > borer | hard | 10.5 | 0/6 |
| quill > gunship | hard | 9.66 | 0/6 |
| quill > strafer | hard | 8.00 | 0/6 |
| quill > lifter | hard | 237 | 0/6 |
| thorn > gunship | hard | 200 | 0/6 |
| thorn > lifter | hard | 176 | 0/6 |
| thorn > strafer | hard | 200 | 0/6 |
| drifter > tank | hard | 137 | 0/6 |
| drifter > artillery | hard | 132 | 0/6 |
| rifleman > drifter | soft | 1.71 | 6/6 |
| rocket > drifter | soft | 5.49 | 4/6 |
| stomper > drifter | soft | 4.39 | 6/6 |
| flakTank > drifter | hard | 6.56 | 0/6 |
| maw > rifleman | hard | 16.9 | 0/6 |
| maw > tank | soft | 2.39 | 6/6 |
| maw > artillery | hard | 15.1 | 0/6 |
| rocket > maw | soft | 1.92 | 6/6 |
| gunship > maw | hard | 125 | 0/6 |
| rocket > spinner | hard | 8.58 | 0/6 |

Five were planned soft and came out hard by the money test (burster > rocket, stomper > burster, maw > rifleman,
maw > artillery, rocket > spinner): twice the money does not turn them, so they are listed hard.

## The bands by bot playtest
`rts-ai-balance.test.ts` holds unchanged with the eleven in the hive's mix.
