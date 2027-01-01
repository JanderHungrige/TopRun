---
id: 268-rts-ice
title: RTS Ice - Frozen Lakes as Short Cuts, Heavy Tracks and Shells Break Them, Holes Freeze Over
edition: TopRun
depends_on: [184-rts-height-terrain, 140-rts-gates]
relates: [267-rts-cold, 270-rts-winter-maps, 273-rts-winter-art]
source_files:
  - src/game/rts/ice.ts
  - src/game/rts/terrain.ts
  - src/game/rts/paths.ts
  - src/render/rts/ice-look.ts
routes: []
models: []
test_files:
  - tests/unit/rts-ice.test.ts
data_flow: writes-existing
last_synced: 2027-01-01
status: in_progress
phase: 1
mdd_version: 11
tags: [rts, winter, ice, terrain, paths, ground-command]
path: RTS/Terrain/Ice
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Ice

## Purpose
Frozen lakes lie across the winter's maps: the short way for everybody on foot, a bad idea for tanks, a trap for whoever brings mortars.

## The ground
`Terrain.lakes` (rectangles that wander like rivers, doc 240) become the new ground kind `ice`: open to walk, no building ground. Each cell has a strength of 0 … 100 (`m.cold.ice`):

| what | does |
|---|---|
| a heavy unit on it (large vehicles and large creatures) | −45 a second; the Stomper −90 |
| a light vehicle | −8 a second |
| squads, hovering Stewards, fliers | nothing |
| a hit with a splash | −(20 + half its damage) in the cells of its splash |
| heat on the cell (doc 267) | −4 a second |
| nobody on it, no heat | +4 a second up to 100 |

One tank crossing leaves about three quarters of each cell; four in one line, or one that stops for two seconds, go through.

**At nought the cell breaks:** it is open water, blocked like a river. What was on it: heavy things sink (a `sunk` event; a death like any other, without a wreck), everybody else loses 40 % of their
health, is soaked (warmth nought) and climbs out to the nearest firm cell. After 75 s the hole has frozen over again at a strength of 50.

## The way round
**Heavy units plan their way round the ice by themselves** (a path lane of their own, doc 140; a group with one heavy unit stays together and goes round too). They drive onto it only when the
tapped goal itself lies on the ice. So nobody loses a tank to a tap on the far shore. The enemy's heavies do the same.

## What one sees
Pale blue-green ice with snow drifted over it; cracks at 70 (fine) and at 35 (white, wide), then black water with floes; the crack is heard, and Ortega warns once a mission (*"The ice, {callsign}!"*).
On the minimap ice is pale blue.

## Tests
`rts-ice.test.ts`: lakes only from the map's data; strength falls and heals by the table; four tanks in a line break it, infantry never; a shell breaks it under a squad, which is hurt, cold and out on firm ground;
a tank sinks without a wreck; the hole blocks and freezes again; a tank sent across the lake goes round, a squad straight over; sent onto it, the tank goes onto it; the enemy alike; the same seed the same match.
