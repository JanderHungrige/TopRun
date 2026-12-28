---
id: 165-rts-maps
title: RTS Maps - A Map Table, the Salt Pan as the Stewards' Map, and the Map Choosing Its Family
edition: TopRun
depends_on: [123-rts-match-core, 154-rts-enemy-families, 160-rts-stewards]
relates: [127-rts-match-scene, 164-rts-steward-ai, 166-rts-steward-art]
source_files:
  - src/data/rts/match-map.ts
  - src/data/rts/maps.ts
  - src/data/rts/saltpan-map.ts
  - src/game/rts/match.ts
  - src/game/rts/match-types.ts
  - src/scenes/rts/match-scene.ts
  - src/scenes/rts/match-scenery.ts
  - src/scenes/rts/match-view.ts
  - src/game/rts/fight-lab.ts
  - src/main.ts
routes: []
models: []
test_files:
  - tests/unit/rts-maps.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: complete
phase: 1
mdd_version: 11
tags: [rts, maps, salt-pan, skirmish, stewards, ground-command]
path: Game/RTS/Maps
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Maps

## Purpose
Wave 9's *"a test map"*: until now every match was played on the one desert map of wave 2. The Stewards get a map of
their own — **the salt pan** (*Salzpfanne*) — and from here a map names the family that holds it (owner: *"Auf einer
Karte jeweils nur eine"*). The campaign's missions (wave 11) will each be such a map.

## Table (`maps.ts`)
- `MapId = 'dunes' | 'saltpan'`; `MAPS: Record<MapId, MatchMap>`. The wave-2 map is `dunes` (its export
  `SKIRMISH_MAP` stays for the tests) and holds the Warpacks; the salt pan holds the Stewards.
- `MatchMap` gets `id` and `family` (the default for side 1); `makeMatch` keeps `Match.map` (the id) so the scene draws
  the right rocks. A match may still be made with another family (`opts.family`). The dunes name no family: a match
  made there without one is the Swarm's (as every test since wave 2 expects), the dev skirmish's the Warpacks'.
- Dev URL: `?lab=rts-match&map=saltpan`; `&family=` overrides the map's family (`swarm`, `warpack`, `steward`).
  `matchFromQuery` in `match-scene.ts` reads both, so the parsing loads with the RTS chunk, not with the game.

## The salt pan (`saltpan-map.ts`)
64 × 64 cells, turned about the middle like the dunes (fair for both sides): the commander in the west-south-west,
the Stewards in the east-north-east.
- **A dry river bed** runs from the north-west to the south-east corner as broken rock banks (two cells thick, three
  where it bulges); three fords cross it — a wide one in the middle (the salt flat, open ground where the glow and the
  long beams want to fight) and a narrow one, three cells wide, on each flank near the corners (the long way round).
- Each side: eight patches at home in an arc behind its main building, two fuel vents at home; a **contested field**
  of six patches and a vent on its own side of the middle ford (expanding means coming out into the open).
- Four scrap heaps (doc 157), so salvaging engineers have work: two by the middle ford, one by each narrow ford.
- Five workers and 200 minerals at the start, as on the dunes.

## Scene
`match-scenery.ts` builds its rocks (and their footprints) from the match's own map, not from the dunes; the minimap
and the fog take the map's size from the match as before. The ground is the desert's (no new ground art in this
wave); the paler salt flat is drawn with the Steward art (doc 166).

## Test plan
- `MAPS` holds both maps; each is turned about its middle (rocks, patches, vents; the salt pan's heaps too — the
  dunes' lie mostly by the Warpacks, doc 157), every start stands on free cells and every patch and vent can be
  reached from both starts; the river makes the way between the bases longer than the straight line.
- `makeMatch(MAPS.saltpan, seed)` makes a Steward match; with `{ family: 'warpack' }` a Warpack match on the salt pan.
- The steady bot plays six minutes on the salt pan against the Stewards (the whole match is doc 164's sweep).
