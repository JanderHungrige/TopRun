---
id: 157-rts-wrecks
title: RTS Wrecks and Scrap - Battle Wrecks and Scrap Heaps, Looted by the Warpacks and Salvaged by Engineers
edition: TopRun
depends_on: [123-rts-match-core, 133-rts-fuel, 155-rts-warpacks]
relates: [158-rts-warpack-ai, 159-rts-warpack-art, 132-rts-battle-marks]
source_files:
  - src/game/rts/wrecks.ts
  - src/game/rts/match.ts
  - src/game/rts/match-step.ts
  - src/game/rts/match-economy.ts
  - src/game/rts/match-orders.ts
  - src/data/rts/match-map.ts
  - src/scenes/rts/match-view.ts
  - src/render/rts/draw-wreck.ts
  - src/scenes/rts/match-panel.ts
  - src/game/rts/match-types.ts
  - src/game/rts/match-intent.ts
  - src/scenes/rts/match-scenery.ts
  - src/data/rts/warpack-kinds.ts
routes: []
models: []
test_files:
  - tests/unit/rts-wrecks.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: complete
phase: 1
mdd_version: 11
tags: [rts, wrecks, scrap, looting, salvage, economy, warpacks, ground-command]
path: Game/RTS/Wrecks
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Wrecks and Scrap

## Purpose
The Warpacks are scavengers: they loot wrecks, the commander's too, and weld their walkers from them (research
report: "Rotten plündern Wracks – auch menschliche – und schweißen daraus Schrott-Läufer zusammen, sodass Spieler und
Gegner um dieselben Wracks konkurrieren"). Wrecks also give the battlefield a memory.

## Rules
- A **wreck** is a thing on the map (`cat: 'wreck'`) with an amount of scrap. It does not block movement.
  - **Battle wrecks:** a vehicle, a gunship or a walker that dies leaves one with **40 %** of its price (minerals +
    fuel, rounded); a building that dies (not a line piece) leaves rubble with **25 %**. The wreck keeps the dead
    thing's look and facing.
  - **Scrap heaps:** old wrecks placed with the map; the desert skirmish map has two near the north-east start and
    three on the way between the bases, 400 scrap each.
- Workers gather from a wreck as from a mineral patch (go, work 2.5 s, carry home), carrying 5; several may work one
  wreck at once:
  - a **scav** brings it home as **scrap**, the Warpacks' second resource; they pay every `fuel` price in scrap and do
    not pump the fuel vents;
  - an **engineer** salvages it for **minerals** (the commander contests the same wrecks);
  - the Swarm's drones leave wrecks alone (refused: `kind`).
- A wreck is gone when it is empty. At most 60 wrecks lie on the map; a new one takes the place of the oldest battle
  wreck.
- **The scrapyard presses** 1.25 scrap a second while it stands (the yard's own salvage, `presses` in the building
  table): heaps run dry after ten minutes or so and a walled-in commander leaves no wrecks, so without it the
  Warpacks starved (the bot playtests of doc 158: 4000 minerals and no scrap against a turtle).
- Wrecks take their ids from a counter of their own (−1, −2, …): taking them from the units' counter shifted every
  later unit's id, which alone turned the Swarm's bot matches (the steady bot won 4 of 8 seeds instead of 6).
- The player sends engineers to a wreck by tapping it (like a patch); the panel shows a wreck's scrap.

## Look (doc 159)
- Battle wrecks are drawn from the dead unit's own sheet in a burnt-out wreck pose where it has one, else a heap;
  rubble and heaps from the wreck sheet, in four variants, under the units and over the ground marks. A wreck darkens
  as it empties.

## Test plan
- A dead tank leaves a wreck with 40 % of its price; a dead rifle squad none; a dead barracks rubble with 25 %.
- A scav looting a wreck brings scrap to the camp; an engineer brings minerals to the HQ; a drone is refused.
- An empty wreck is removed; the 61st wreck replaces the oldest.
- The skirmish map's heaps are in the match at the start.
