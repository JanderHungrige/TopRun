---
id: 208-rts-steward-balance-2
title: RTS Stewards II Balance - Counters in the Fight Lab and the Bands by Bot Playtests
edition: TopRun
depends_on: [204-rts-steward-chamber-2, 205-rts-steward-cradle-2, 206-rts-steward-brain-2, 153-rts-balance-kit, 164-rts-steward-ai]
relates: [179-rts-campaign-balance, 203-rts-warpack-balance-2]
source_files:
  - src/data/rts/counters.ts
  - src/data/rts/steward-kinds.ts
  - src/data/rts/difficulty-stewards.ts
routes: []
models: []
test_files:
  - tests/unit/rts-counters.test.ts
  - tests/unit/rts-steward-balance.test.ts
  - tests/unit/rts-campaign-balance.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, balance, counters, fight-lab, stewards, bot-playtest, ground-command]
path: Game/RTS/Balance/StewardsTwo
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Stewards II — Balance

## Counters (fight lab, doc 153)
As for the Warpacks in wave 16 (doc 203): the fighters among the eleven join the Steward kinds of the counter test and
are held to the bands against the commander's six fighters (even [0.5, 2], a counter ≥ 1.2); specialists are held only
to their listed counters. The money test: a soft counter is turned by twice the money in ≥ 4 of 6 runs, a hard one
in ≤ 2.
- Fighters (`STEWARDS` in `rts-counters.test.ts`): duelist, luminary.
- Specialists (`SPECIALISTS`): glint and dart (fliers only), piercer (anti-armour: it loses to everything light, by
  design), binder (its worth is the snare), sail (a ground-only flier).
- Unarmed, outside the lab: weaver, shroud, glimmer, ferry.

The counters as they stand (`counters.ts`, "wave 17's Stewards"):
- hard: `duelist > artillery`, `rifleman > piercer`, `glint > gunship`, `glint > strafer`, `dart > gunship`,
  `dart > lifter`, `flakTank > sail`.
- soft: `duelist > rocket`, `piercer > tank`, `piercer > stomper`, `rocket > sail`, `rifleman > sail`,
  `stomper > sail`, `luminary > artillery`, `luminary > gunship`, `stomper > luminary`.

## The bands by bot playtest
The brain's new mix keeps doc 164's ends and doc 179's campaign (missions 5 and 6): `rts-steward-balance.test.ts` and
`rts-campaign-balance.test.ts` hold unchanged with the eleven in the mix.

## Measured (2026-12-29)
Exchange of the first named over the second (fight lab, even money), and the money test:

| counter | kind | exchange | turned by twice the money |
|---|---|---|---|
| duelist > artillery | hard | 264.6 | 0/6 |
| duelist > rocket | soft | 3.17 | 6/6 |
| piercer > tank | soft | 2.11 | 6/6 |
| piercer > stomper | soft | 2.88 | 6/6 |
| rifleman > piercer | hard | 6.76 | 0/6 |
| glint > gunship | hard | 102.9 | 0/6 |
| glint > strafer | hard | 56.3 | 0/6 |
| dart > gunship | hard | 200.0 | 0/6 |
| dart > lifter | hard | 176.4 | 0/6 |
| rocket > sail | soft | 2.90 | 6/6 |
| rifleman > sail | soft | 3.07 | 6/6 |
| stomper > sail | soft | 2.84 | 6/6 |
| flakTank > sail | hard | 5.45 | 0/6 |
| luminary > artillery | soft | 100.0 | 6/6 |
| luminary > gunship | soft | 7.83 | 6/6 |
| stomper > luminary | soft | 2.55 | 6/6 |

The fighters against the commander's six (the commander's exchange over the being; below 1 the being wins):

| being | rifleman | rocket | tank | artillery | gunship | stomper |
|---|---|---|---|---|---|---|
| duelist | 1.12 | 0.32 | 0.87 | 0.00 | 141 (it cannot hit fliers) | 0.67 |
| luminary | 1.67 | 1.97 | 1.06 | 0.01 | 0.13 | 2.55 |

What the lab changed:
- **Piercer**: its first numbers (90 hp, 80 shield, +30 vs large every 2.0 s) lost to a tank at even money (1.08).
  Now 100 hp, 90 shield, +44 vs large every 1.6 s: 2.11 over the tank, 2.88 over the stomper. Its base damage 10
  stays low on purpose, so rifles still beat it (6.76, money 0/6: hard) — at first `rifleman > piercer` was turned
  in 3/6 runs, in neither band.
- **Duelist > artillery** came out hard (money 0/6): artillery cannot hit a being that closes in, as designed.
- **Luminary > artillery** and **> gunship** came out soft (money 6/6): twice the money does bring the luminary down —
  a capital being, not an invincible one; its listed answer is the stomper (2.55).

The brain (doc 206), by playtest:
- Against three commander tanks at ascension 1 a seer came before a piercer → the anti-armour goes before the seers.
- The renewal gate stood only at 690 s in the turtle test once the light-paid beings were trained → `buildSaving`;
  now at 489 s, and the test's `renewed` event comes.
