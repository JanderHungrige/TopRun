---
id: 262-rts-rescue
title: RTS Rescue - A Cut-off Base of Our Own that Holds Out until It Is Reached, then Joins In
edition: TopRun
depends_on: [173-rts-missions, 176-rts-mission-scene, 187-rts-height-maps]
relates: [264-rts-steppe-campaign, 263-rts-steppe-maps]
source_files:
  - src/game/rts/outpost.ts
  - src/data/rts/mission-types.ts
  - src/game/rts/mission.ts
  - src/game/rts/objectives.ts
  - src/game/rts/hive-war.ts
  - src/render/rts/minimap.ts
  - src/render/rts/held-look.ts
  - src/render/rts/ghost-look.ts
  - src/game/rts/bot-goals.ts
routes: []
models: []
test_files:
  - tests/unit/rts-outpost.test.ts
data_flow: writes-existing
last_synced: 2026-12-31
status: complete
phase: 1
mdd_version: 11
tags: [rts, mission, rescue, outpost, objective, link-up, ground-command]
path: RTS/Campaign/Rescue
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Rescue

## Purpose
Owner, 2026-12-30: *"Auch mal eine Rettungsmission, bei der man sich mit einer anderen Basis verbinden muss?"* A base of
ours has been cut off for weeks. It fights on, but it does not answer to us until we stand at its gate.

## The rule (`src/game/rts/outpost.ts`)
- A mission may name an **outpost** (`Mission.outpost`): its middle, its core building, its buildings and units, and what it
  has saved up. They stand from the start on side 0 and are **held** (`held: true`): they see, shoot, mend and die like ours,
  but cannot be selected or ordered, give no supply, no power, no unlock and no drop-off, and train nothing.
- **Contact:** an armed ground unit of ours within 5 cells of any of its buildings. From then on everything held is ours, its stores come
  on top (minerals and fuel), and its supply and power count. One event `relieved`, a radio line, a camera nudge marker on the minimap.
- Losing the core before or after contact loses the mission when the mission has the goal `keep`.
- An outpost's HQ never counts for "our last HQ" while it is held. Afterwards it does: we then have two.
- **The siege:** while the outpost is held every second attack wave of the enemy goes for its core instead of our HQ (`preyOf` in
  `hive-war.ts`), the first one always. When it begins depends on the difficulty (`SIEGE_AT`, doc 264). So it is under pressure from the start, and the player sees it on the minimap.

## Objectives
- `{ type: 'reach' }`: met at contact.
- `{ type: 'keep' }`: the core stands. Shown as a goal with a mark that turns red when its hit points fall under half; the mission is
  lost when it falls. It is met when every other goal is.

## Player's view
Held things wear the same camouflage a shade paler and a small, frayed, slate-grey pennant; the minimap shows them hollow until contact. A tap on one says
that they are cut off. The outpost's commander speaks at the start, when it is hit hard and at contact.

## Test plan
`rts-outpost.test.ts`: held things take no orders, are not selected by a box, give no supply; they shoot; contact hands all of them over at
once, adds the stores and counts supply; a flier or a worker alone is no contact; every second wave goes for the core until contact and
none after; `keep` loses the mission, `reach` is met once; a mission without an outpost is unchanged.
