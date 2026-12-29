---
id: 211-rts-swarm-brain-2
title: RTS Swarm II - The Hive Brain Grows the Eleven by Shares, Nurses Follow, Bearers Carry, Delvers Lie in Wait
edition: TopRun
depends_on: [125-rts-hive-ai, 136-rts-alien-tiers, 141-rts-difficulty, 201-rts-pack-brain-2, 206-rts-steward-brain-2, 209-rts-swarm-brood-2, 210-rts-swarm-wings-2]
relates: [213-rts-swarm-balance-2]
source_files:
  - src/data/rts/difficulty.ts
  - src/data/rts/difficulty-swarm.ts
  - src/game/rts/swarm-mix.ts
  - src/game/rts/hive-tiers.ts
  - src/game/rts/hive-ai.ts
  - src/game/rts/pack-support.ts
routes: []
models: []
test_files:
  - tests/unit/rts-swarm-brain-2.test.ts
  - tests/unit/rts-ai-balance.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, ai, swarm, hive, enemy-brain, difficulty, unit-mix, transport, healer, ambush, ground-command]
path: Game/RTS/Swarm/BrainTwo
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Swarm II — The Brain

## Purpose
The hive brain (docs 125, 136, 141) grows wave 18's eleven for a reason, as the Warpack brain (doc 201) and the
Steward brain (doc 206) do: each by a share of what it answers, read from what the brain already reads.

## The mix (`difficulty-swarm.ts`, `swarm-mix.ts`)
`HiveParams` gains `mix: SwarmMix` (`Share` and `NEVER_SHARE` from `difficulty-packs.ts`). The measure of each:

| kind | measure |
|---|---|
| burster, delver | the commander's infantry (not workers) |
| quill, thorn | the commander's fliers |
| spinner, borer, drifter | the commander's ground vehicles |
| nurse, maw | the Swarm's line: warriors, spitters, bursters, delvers, quills, borers |
| feeler | the commander's units that can hide and its nets, + 1 from evolution 1 |
| bearer | the line, when the commander's base stands behind walls (hard points ≥ 6) |

- **The nest** (`nestKind` in `hive-tiers.ts`): first the anti-armour — borer, spinner — by its share (against three
  tanks a borer comes before a brute), then the evolutions' brutes, bombards and gliders as before (doc 136), then the
  rest — maw, drifter, delver, burster, quill, thorn, nurse, feeler, bearer — the first short of its share and allowed
  by evolution, else warriors and spitters as before.
- `swarmShare` skips a kind whose evolution is still missing.

## Support (`pack-support.ts`, `SWARM_KIT`)
- **Nurses and feelers follow the brood** as patchers do (doc 201), out of the waves' orders (`followerIds`).
- **Bearers** (the carrier): at home an empty idle bearer takes the nearest idle warriors, bursters and spitters
  within 8 cells; on the attack it sets them down near a seen enemy or at half health.
- **Delvers** (the lurker): between waves they go to wait 16 cells out toward the commander, where they sink into the
  sand.

## The tables (per / max; changes from the playtests in doc 213)
| kind | Easy | Normal | Hard | Brutal |
|---|---|---|---|---|
| burster | 3/2 | 2/4 | 2/6 | 2/6 |
| quill | 1/2 | 1/3 | 1/4 | 1/4 |
| delver | 0/0 | 4/2 | 3/3 | 3/3 |
| spinner | 0/0 | 3/2 | 2/3 | 2/3 |
| nurse | 8/1 | 6/2 | 5/3 | 5/3 |
| borer | 3/1 | 2/3 | 2/4 | 2/4 |
| maw | 0/0 | 14/1 | 12/1 | 10/2 |
| feeler | 0/0 | 1/1 | 1/2 | 1/2 |
| thorn | 2/1 | 1/3 | 1/4 | 1/4 |
| bearer | 0/0 | 10/1 | 8/2 | 8/2 |
| drifter | 0/0 | 2/2 | 2/3 | 2/3 |

## The campaign
World 1 has no Swarm missions; the Swarm's lessons come with the jungle (wave 22). The skirmish uses the difficulty's
table unchanged.

## Tests (`rts-swarm-brain-2.test.ts`, and the balance tests)
- At evolution 0 against rifle squads and a gunship the nest grows warriors, spitters, bursters and quills only.
- At evolution 1 against three commander tanks it grows a borer before a brute.
- Easy grows none of the late ones; Normal and up may grow all eleven.
- A bearer at home takes two idle warriors aboard and on the attack sets them down near the commander.
- A nurse follows the brood.
- The hive's bands (`rts-ai-balance.test.ts`) hold.
