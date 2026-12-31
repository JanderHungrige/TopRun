---
id: 261-rts-two-enemies
title: RTS Two Enemies - Two Families Allied against the Commander, Each with Its Own Camp, Purse and Brain
edition: TopRun
depends_on: [154-rts-enemy-families, 126-rts-bot-match, 173-rts-missions]
relates: [263-rts-steppe-maps, 264-rts-steppe-campaign, 190-rts-skirmish]
source_files:
  - src/game/rts/allies.ts
  - src/data/rts/families.ts
  - src/game/rts/match.ts
  - src/game/rts/brain-kit.ts
  - src/game/rts/match-step.ts
  - src/game/rts/match-fuel.ts
  - src/game/rts/match-power.ts
  - src/scenes/rts/skirmish-panel.ts
routes: []
models: []
test_files:
  - tests/unit/rts-allies.test.ts
  - tests/unit/rts-skirmish.test.ts
data_flow: writes-existing
last_synced: 2026-12-31
status: complete
phase: 1
mdd_version: 11
tags: [rts, enemy, alliance, family, warpack, steward, swarm, ai, skirmish, ground-command]
path: RTS/Enemies/Two Families
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Two Enemies

## Purpose
Owner, 2026-12-30: *"Auch mal mit zwei gegnerischen Fraktionen?"* and *"Mit den zwei Gegnern, die dürfen gerne zusammen
gegen den Spieler antreten."* Two enemy families hold one map together. They share what they see and never fight each
other; each has its own main building, its own purse, its own supply and its own brain.

## The rule
- There is no third side. Both families are side 1 (`m.camps`, one entry a family; one family: no entries, everything as before).
- **A camp's own things** are told by their kind: every unit and building kind belongs to exactly one family
  (`familyOfKind`, `familyOfBuilding`). A camp counts, orders and builds only its own.
- **A camp's own purse:** minerals, fuel and mining factor. What a worker brings goes to its family's purse, the light of the
  glowing ground to the Stewards', scrap to the Warpacks'.
- **A camp's own supply**, up to 70 instead of 100: together 140 against the commander's 100.
- **Brains:** `campBrain(k, brain)` puts the camp's purse and family in place (`m.minerals[1]`, `m.fuel[1]`, `m.income[1]`,
  `m.family`), lets the family's ordinary brain think and puts them back. The three brains stay as they are.
- Between brains `m.family` is the first family; what asks "does the enemy glow, cry, scavenge" asks whether **any** camp does.
- Research levels need no split: each family's tier is a research of its own.
- **Won** when no main building of any camp stands. A camp whose main has fallen fights on with what it has left until it is gone; its
  allies do not surrender. The news line tells the first one's fall ("The Warpacks' camp has fallen. One to go").

## On the map
A map that takes two enemies names the second one's start (`MatchMap.ally`: the top-left cell of its main building), with
patches and a vent of its own. The first family starts where the only one would.

## In the skirmish
On a map with a second start a second family can be tapped on; a tap on a chosen one takes it off again (never the
last). Each camp then mines a quarter less than its table says. A line under the family buttons says what the map takes.
Records are kept for the pair (`map:warpack+steward:level`), the order of tapping does not matter.

## Test plan
- `rts-allies.test.ts`: two camps, two mains, two purses; a scav's load reaches the Warpacks' purse only; each brain orders only
  its own; over ten minutes both camps build and attack; supply is counted a camp each, 70 at most; the match is won only when both
  mains are down; with one family every number is as before (the replay hash of a seeded match is unchanged).
- `rts-skirmish.test.ts`: the second family only on maps with a second start; the record's key.
- In the browser: two bases on the minimap, both armies in one attack, 60 frames a second.
