---
id: 177-rts-command-map
title: RTS Command Map - The Way In from the Base, the Campaign Map with Six Missions, Briefings, the Opening, Difficulty and Camo
edition: TopRun
depends_on: [173-rts-missions, 175-rts-command-save, 176-rts-mission-scene, 30-hangar-base]
relates: [179-rts-campaign-balance]
source_files:
  - src/scenes/command-load.ts
  - src/scenes/rts/command-entry.ts
  - src/scenes/rts/command-map.ts
  - src/scenes/rts/command-map-view.ts
  - src/scenes/rts/command-map-panels.ts
  - src/game/command-map.ts
  - src/game/state.ts
  - src/scenes/routes.ts
  - src/data/base-areas.ts
  - src/data/base-docks.ts
  - src/game/base-hangar.ts
  - src/scenes/hangar-base.ts
  - src/render/base/command-post.ts
  - src/render/base/dock.ts
  - src/render/base/index.ts
  - src/i18n/ui-en-command.ts
  - src/i18n/ui-de-command.ts
  - src/i18n/ui-en-jungle.ts
  - src/i18n/ui-de-jungle.ts
routes: []
models: []
test_files:
  - tests/unit/rts-command-map.test.ts
  - tests/unit/base-docks.test.ts
  - tests/unit/base-hangar.test.ts
data_flow: writes-existing
last_synced: 2026-12-31
status: complete
phase: 1
mdd_version: 11
tags: [rts, campaign, map, briefing, difficulty, camo, base, routes, lazy-loading, ground-command]
path: RTS/Campaign/Map
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Command Map

## Purpose
COMMAND is a campaign of its own, reachable from the home base at once (initiative). This doc is the way in, the map
of world 1's six missions with their briefings, the opening on the first visit, the difficulty and the camo scheme.

## The way in
**The command post** (`src/render/base/command-post.ts`): on every one of the six base looks a code-drawn field post
stands on a free piece of floor — a field radio with a flickering green display and a handset on an olive crate with
a stencilled star, a whip antenna with a blinking red lamp, outlined like the base's other props. Where it stands
(`post`: centre, floor line and size against the pilot) is part of each look's layout: front left in the carrier
lounge, the helicopter base and the space dock, front right by the lockers in the sea dock, on the path in the jungle
camp, between the map table and the TV in the steppe tent; the code-drawn hangar has it front left too (`HANGAR_POST`).
It is the base's area `command` (row `floor`), first in the left-to-right order (so ← from the rec room reaches it),
with a name plate (COMMAND) and a hint like every other area, reached by the arrows, a click or a tap;
`areaRoute('command')` is `{ to: 'command' }`.

**Routes** (`src/game/state.ts`): `{ to: 'command'; select?: MissionId }` (the map, a mission selected) and
`{ to: 'commandMission'; mission }` (doc 176). Both open `CommandLoadScene` (`src/scenes/command-load.ts`, in the main
bundle): it loads the COMMAND chunk (`src/scenes/rts/command-entry.ts`: the map, the missions, the simulation, the
art) on first use, shows LOADING meanwhile, then runs the scene inside it (update, render, focus loss pass through).
If the chunk does not load (offline), it says so and a tap goes back to the base.

## The campaign map (`command-map.ts`)
A code-drawn tactical map of the desert world — sand, contour lines, a grid, the landing zone — with the six missions
as numbered nodes along a dashed route. A node is `locked` (grey, a padlock), `open` (white), `done` (gold, its best
stars under it) or `playing` (a mission left half-way: a pulsing CONTINUE tag). Worlds 2–5 sit as locked tabs along
the top (Jungle, Steppe, Winter, City — "later").

Top bar: BACK (the base), the total stars, the difficulty (opens the chooser), the camo scheme worn in this
world (opens the picker: *World's own* first, which follows the world, then the seven schemes of doc 175).

**The briefing** (right-hand panel) for the selected node: the mission's number and name, Major Brennan's portrait with
the brief, the goals and the bonus objectives, what the mission brings in (NEW: its unlocks' names), the par on the
difficulty; LAUNCH — or CONTINUE and NEW START when it was left half-way (a play of another mission is replaced by a
launch here, the panel says so).

**Selection** starts on `select` from the route, else on the mission with a play, else `nextMission` (doc 175). A tap
on a node selects it; a locked node only says it opens with a star on the one before.

## The opening (first visit)
While `command.opened` is false: the admiral (*the Fleet has set down a ground force*), then Brennan (*this is your
command post*), each in the speech box; then the difficulty chooser (the four of doc 141 with their lines for the
Warpacks), the map dimmed behind every overlay. The choice is stored; `opened` turns true. After that the chooser opens from the top bar; a change counts
for missions started after it.

## Camo (owner: three open, four by stars)
The picker shows the seven schemes as swatches in their pattern and colours, in the order they open (desert, olive,
sand, then steppe, jungle, city, winter); open ones can be picked (stored in the save, doc 175), locked ones show the
stars they need (3, 6, 10, 14).

## Pure parts (`src/game/command-map.ts`)
- `nodeState(command, id)`: locked / open / done / playing.
- `firstSelected(command, select)`: the selection rule above.
- `NODES`: the nodes' places on the map.
- `briefingActions(command, id)`: `launch` | `continue` + `restart` | none (locked).

## Tests
- `rts-command-map.test.ts`: node states for a fresh pilot, after stars, with a play; the first selection; the
  briefing actions; every node on the map and none overlapping.
- `base-docks.test.ts` / `base-hangar.test.ts`: every look (and the code-drawn hangar) has the command post, its
  hotspot overlaps no other area's, the post stands inside it, the arrows reach it, and its route is the map.

## Since then
- 2026-12-31: The command post on the bases is gone: the ground worlds are worlds 8 and 9 on the globe of the campaign
  map, and each world's own map lists its six missions as 211–216 and 217–222 (doc 253).
