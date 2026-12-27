---
id: 136-rts-alien-tiers
title: RTS Alien Tiers - The Hive Evolves Twice, Carapace Armour, Brutes and Gliders at Tier 2, Bombards at Tier 3, the Hive Brain Taps Fuel
edition: TopRun
depends_on: [135-rts-new-units, 125-rts-hive-ai]
relates: [125-rts-hive-ai, 131-rts-hold-the-base, 137-rts-tech-balance]
source_files:
  - src/data/rts/match-kinds.ts
  - src/data/rts/research.ts
  - src/game/rts/hive-ai.ts
  - src/game/rts/match-tech.ts
routes: []
models: []
test_files:
  - tests/unit/rts-alien-tiers.test.ts
  - tests/unit/rts-hive-ai.test.ts
data_flow: writes-existing
last_synced: 2026-12-27
status: complete
phase: 1
mdd_version: 11
tags: [rts, aliens, hive, tiers, evolution, ai, ground-command]
path: Game/RTS/AlienTiers
integration_contracts: []
satisfies_contracts: []
known_issues: []
---

# RTS Alien Tiers

## Purpose
"The aliens get tiers of their own" (initiative, wave 4). The hive does not research like the commander; it
**evolves**: twice per match, each step hardening every alien and opening new kinds. Wave 3 measured the gap this
closes: a base that only builds defences held all 40 minutes, because the hive's waves never grew stronger.

## Evolution
- `evolution` is research at the hive with two levels (doc 134: 150 + 100 fuel, 60 s; 200 + 150 fuel, 90 s). The
  hive keeps training drones while it evolves.
- Every level gives every alien +1 armour (carapace), drones included.
- Level 1 opens the **glider** (wave 3's, no longer bound to minute 7) and the **brute**; level 2 the **bombard**.

## New aliens (from nests)
| alien | needs | price | time | supply | hp | armour | speed | weapon |
|---|---|---|---|---|---|---|---|---|
| brute | evolution 1 | 150 + 75 fuel | 30 s | 4 | 400 | 3 | 2.0 | melee 30, +20 vs buildings, every 1.5 s; large |
| bombard | evolution 2 | 175 + 125 fuel | 35 s | 4 | 160 | 1 | 1.6 | acid 30, +30 vs buildings, range 10, minimum 3, every 4 s, splash 1.0; large; ground only |

- The bombard outranges the cannon tower (8, 9 with ballistics) and picks buildings first (its weapon is made for
  them, doc 129's rule); the commander's answers are artillery (11), gunships and a sortie.

## The hive's brain (Normal)
- Taps: after its first nest the hive turns a drone into a tap on the nearest free vent, a second at minute 5; it
  wants three more drones for each tap (16 + 3 a tap).
- Evolves to 1 from minute 5 and to 2 from minute 11, when it can pay (it saves fuel for it).
- Its mix: from level 1 one glider for every four other fighters and one brute for every five; from level 2 one
  bombard for every five; the rest warriors and spitters as before.
- Waves, mustering and defence as in doc 125.

## Test plan (`tests/unit/rts-alien-tiers.test.ts`)
- A nest refuses a brute (`locked`) before evolution 1 and trains one after; the bombard needs level 2.
- After evolution 2 a warrior has armour 3 and takes 2 less from a rifleman.
- A bombard shells a cannon tower from 10 cells and the tower cannot answer; artillery reaches the bombard.
- Against a passive commander the hive taps fuel, evolves twice and fields brutes, gliders and bombards by minute 15.
