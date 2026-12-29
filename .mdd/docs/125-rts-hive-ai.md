---
id: 125-rts-hive-ai
title: RTS Hive AI - The Alien Side Mines, Grows Nests, Trains Warriors and Spitters, Defends and Attacks in Waves
edition: TopRun
depends_on: [124-rts-combat]
relates: [123-rts-match-core, 124-rts-combat, 126-rts-bot-match]
source_files:
  - src/game/rts/hive-ai.ts
  - src/game/rts/brain-kit.ts
routes: []
models: []
test_files:
  - tests/unit/rts-hive-ai.test.ts
data_flow: greenfield
last_synced: 2026-12-27
status: complete
phase: 1
mdd_version: 11
tags: [rts, ai, hive, aliens, waves, difficulty, ground-command]
path: Game/RTS/HiveAI
integration_contracts: []
satisfies_contracts: []
known_issues: []
---

# RTS Hive AI

## Purpose
The aliens' side of a match (doc 123): a brain that plays the hive with the same orders a player has, no cheating
(it pays the same, waits for the same power, sees the whole map — fog of war is wave 5). It must be a threat that
grows over time and attacks in waves, so the commander has to defend and then strike. Difficulty levels are wave 5;
wave 2 plays **Normal**, and every number sits in one table so the levels can change it.

## The brain (`src/game/rts/hive-ai.ts`)
`hiveBrain(params)` returns a `(m) => void` that thinks once a second (every 20 ticks) and gives orders through
`issue` (doc 123). Shared helpers for brains (idle workers, army, enemies near the base) are in `brain-kit.ts`.

| Normal | Value |
|--------|-------|
| drones wanted | 16 |
| first nest | at 8 drones and 150 minerals |
| more nests | when power left ≤ 4 and none is growing, and a second nest from 6:00 |
| army mix | two warriors to one spitter; one to one when the commander has a tank for every three riflemen or fewer |
| first wave | from 5:00, with 10 units or more and at least 0.9 of the commander's army strength (power drawn) |
| next waves | every 150 ± 20 s, each waiting for 3 more units than the last |
| a wave | the units that set out with it (doc 216): gathers 24 cells out toward the commander (25 s at most, or once 80 % are there), then attack-moves on the nearest HQ; falls back home when down to half its size (30 % until wave 19) |
| defence | enemies within 14 cells of a hive building: the units at home go for them, while a wave is out too (doc 216; before, only while no wave was out) |

The first version sent every wave straight from wherever its units stood: the fast warriors arrived alone and died,
the spitters after them, and the steady bot won in 7 minutes. Gathering first, and moving groups at their slowest
member's speed (doc 123), made the waves count.

- Idle drones mine the nearest patch with minerals.
- The hive trains drones (two queued at most) until it has enough; while it has too few it keeps 50 minerals for them.
- Nests train warriors and spitters (two queued each) whenever there are minerals.
- Between waves the army waits in front of the hive, toward the commander's base. A wave is an attack-move on the
  commander's nearest HQ; units that join later go after it.
- A lost nest is built again when there are minerals; a lost last hive cannot be rebuilt in wave 2 (it is the loss).

## Test plan (`tests/unit/rts-hive-ai.test.ts`)
- Against a commander who only mines, after 290 s the hive has 16 drones, at least one nest and an army of 10 or more,
  and never had negative minerals or more power drawn than its cap.
- Its first wave leaves after five minutes and reaches the commander's HQ.
- An enemy sent into its base is killed within 2 s, and the army closes in on it.
- The same seed gives the same orders.
