---
id: 154-rts-enemy-families
title: RTS Enemy Families - One Enemy Family per Map, the Swarm Kept as One of Them
edition: TopRun
depends_on: [123-rts-match-core, 125-rts-hive-ai, 136-rts-alien-tiers, 141-rts-difficulty]
relates: [155-rts-warpacks, 158-rts-warpack-ai, 145-rts-art-sets]
source_files:
  - src/data/rts/families.ts
  - src/data/rts/match-kinds.ts
  - src/game/rts/match.ts
  - src/game/rts/match-step.ts
  - src/game/rts/match-orders.ts
  - src/game/rts/match-works-orders.ts
  - src/game/rts/match-economy.ts
  - src/game/rts/brain-kit.ts
  - src/game/rts/enemy-brain.ts
  - src/scenes/rts/match-scene.ts
  - src/scenes/rts/match-session.ts
  - src/data/rts/kind-helpers.ts
  - src/game/rts/match-types.ts
  - src/scenes/rts/match-menu.ts
  - src/main.ts
  - src/render/rts/standins.ts
  - src/render/rts/standins-bodies.ts
  - src/data/rts/art.ts
routes: []
models: []
test_files:
  - tests/unit/rts-families.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: complete
phase: 1
mdd_version: 11
tags: [rts, enemy-families, swarm, warpacks, ground-command]
path: Game/RTS/Enemy families
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Enemy Families

## Purpose
Owner (2026-12-27): *"Das sind zwei Gegnerfamilien. Auf einer Karte jeweils nur eine."* Until wave 7 side 1 was
always the insect Swarm. From wave 8 a match is played against **one enemy family**, chosen per map: the orc-like
**Warpacks** (*Rotten*, docs 155–159) or the **Swarm** of waves 2–6. Wave 9 adds the high-tech family. Owner
(2026-12-28): the Swarm is **kept as a third family** ("Als dritte Familie behalten"), for later maps or a skirmish.

## Rules
- `Family = 'swarm' | 'warpack'` (`src/data/rts/families.ts`). Each family names its main building, its worker, what
  its workers may build, the units it fields, its tier research and whether its sites grow by themselves:

  | Family | main | worker | builds | tier research | sites |
  |---|---|---|---|---|---|
  | swarm | hive | drone | nest, tap, hive | evolution | grow by themselves; the drone becomes the building |
  | warpack | camp | scav | pit, yard, camp | renown | a scav hammers them up, like an engineer |

- A match carries its family (`Match.family`). `makeMatch(map, seed, { family })` places that family's main building
  and workers; the default stays `swarm`, so every match and test of waves 2–7 plays as before.
- The main building of a side is `mainKind(m, side)`: the HQ for the commander, the family's main for side 1. Losing
  every main building loses the match, as before (doc 123).
- A worker of side 1 may only start buildings its family builds (`buildsOf(m, side)`); other kinds are refused
  (`kind`).
- One family per map: units and buildings of the other families are never trained in that match.
- The brain for side 1 comes from the family (`enemyBrain(family, params)`): the hive brain (docs 125, 141) for the
  Swarm, the pack brain (doc 158) for the Warpacks. Each family has its own table for the four difficulties.
- The dev match `?lab=rts-match` plays the desert's family, the Warpacks; `&family=swarm` plays the Swarm. The
  campaign (wave 11) sets the family per mission.
- Every player-visible name of a family and its units goes through `t()` (keys `rts.family.*`, `rts.unit.*`).

## Not in this doc
- The Warpacks themselves: units and buildings (doc 155), the war cry and ringleaders (doc 156), wrecks and scrap
  (doc 157), their brain (doc 158), their art (doc 159).

## Test plan
- A match made with `family: 'warpack'` has a camp and scavs for side 1; with no family a hive and drones.
- `mainKind` gives camp / hive / hq; destroying the camp wins a Warpack match.
- A scav may start a pit but not a nest; a drone may start a nest but not a pit.
- `enemyBrain('swarm', …)` and `enemyBrain('warpack', …)` both play a whole headless match against the steady bot.
