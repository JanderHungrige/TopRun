---
id: 190-rts-skirmish
title: RTS Free Skirmish - Any Map, Any Family, Any Difficulty, From the Campaign Map
edition: TopRun
depends_on: [177-rts-command-map, 176-rts-mission-scene, 165-rts-maps, 154-rts-families]
relates: [187-rts-height-maps, 192-rts-units-1-balance]
source_files:
  - src/game/state.ts
  - src/game/rts/skirmish.ts
  - src/scenes/command-load.ts
  - src/scenes/rts/command-entry.ts
  - src/scenes/rts/command-map.ts
  - src/scenes/rts/command-map-view.ts
  - src/scenes/rts/skirmish-panel.ts
  - src/scenes/rts/match-scene.ts
  - src/scenes/rts/match-menu.ts
  - src/scenes/rts/match-hud.ts
  - src/i18n/ui-en-rts.ts
  - src/i18n/ui-de-rts.ts
routes: []
models: []
test_files:
  - tests/unit/rts-skirmish.test.ts
data_flow: reads-existing
last_synced: 2026-12-31
status: complete
phase: 1
mdd_version: 11
tags: [rts, skirmish, melee, maps, families, difficulty, command-map, ground-command]
path: Game/RTS/Skirmish
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Free Skirmish

A match against the AI outside the campaign, as StarCraft's melee is: the player picks the map, the enemy and the
difficulty, and plays with the whole roster. Moved forward from wave 24 so the new units of waves 14–18 can be played
as they come (initiative, later decisions).

## The choice (campaign map)
- The campaign map's top bar gets a **SKIRMISH** button (*GEFECHT*) between the title and the stars.
- It opens a panel over the map:
  - **Map:** the seven maps by name — Dunes, Salt pan, Landing zone, Pass, Vents, Glass desert, Mesas (*Dünen,
    Salzpfanne, Landezone, Pass, Schlote, Glaswüste, Tafelberge*); under the row, the picked map's size and a line on
    its ground (`rts.map.<id>.line`).
  - **Enemy:** the Warpacks, the Stewards, the Swarm (*Rotten, Aufseher, Schwarm*), with the line the difficulty
    menu shows for that family and level.
  - **Difficulty:** Easy, Normal, Hard, Brutal; the pilot's campaign difficulty is picked first.
  - **START** and **BACK**.
- The panel opens on the last choice made while the game runs (the dunes and the Warpacks the first time); the choice
  is not saved with the pilot.
- Keys: BACK (Escape) closes the panel; the buttons are taps, as on the rest of the campaign map.

## The match
- `{ to: 'commandSkirmish', map, family, level }` — a route of the COMMAND chunk (doc 177), like a mission. It opens
  the skirmish scene (`MatchScene`) with the picked difficulty: no difficulty question first.
- **Everything is open:** every building, unit and research of the commander, as in the dev match.
- The commander's camo is the pilot's scheme, or the map's world's own while nothing is picked (doc 175).
- **Pause menu:** the difficulty (it can be changed, as everywhere), RESUME, RESTART, LEAVE; LEAVE goes back to the
  campaign map, with the note *"A skirmish is not saved."* (*"Ein Gefecht wird nicht gespeichert."*).
- **End:** WON or LOST with the time, trained and lost, and two buttons — AGAIN (the same choice, a new seed) and MAP
  (back to the campaign map).
- A skirmish gives no stars and no unlocks; the pilot's save is not touched.
- The dev lab (`?lab=rts-match`) stays as it was: the question first, AGAIN only.

## Pure parts (`src/game/rts/skirmish.ts`)
- `SkirmishChoice` `{ map, family, level }` and `defaultChoice(level)`.
- `skirmishRoute(choice)` — the route to open.
- `cycle(list, current, dir)` for the arrow keys (left and right change the map).
- `SKIRMISH_FAMILIES`: the Warpacks, the Stewards, the Swarm, in the order the campaign meets them.

## Tests (`rts-skirmish.test.ts`)
- The first choice is the dunes and the Warpacks at the pilot's level; the route carries the choice; the maps step
  round both ways.
- The panel offers seven maps, three enemies and four levels, BACK and START; each button picks only its own part, the
  picked ones are marked, and no two buttons overlap.
- Every map against every family makes a match with that family's main building standing.

The scenes have no unit tests (the tests run without a canvas); they were checked in the browser (2026-12-29): the
SKIRMISH tap opens the panel, Mesas and Stewards picked by taps, START opens the match without the difficulty question
at Normal on the mesas against the Stewards, the pause menu shows LEAVE with *A skirmish is not saved*, the end screen
AGAIN and MAP, MAP goes back to the campaign map, and the pilot's stars stay as they were.
