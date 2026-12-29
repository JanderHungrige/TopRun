---
id: 184-rts-height-terrain
title: RTS Height Terrain - Plateaus With Ramps, Canyons, Rivers With Fords, and High Ground the Low Ground Cannot See
edition: TopRun
depends_on: [123-rts-match-core, 139-rts-fog, 140-rts-gates, 165-rts-maps, 174-rts-campaign-maps]
relates: [185-rts-bridges, 186-rts-terrain-art, 187-rts-height-maps, 142-rts-minimap, 124-rts-combat]
source_files:
  - src/data/rts/match-map.ts
  - src/game/rts/terrain-types.ts
  - src/game/rts/terrain.ts
  - src/game/rts/match.ts
  - src/game/rts/match-types.ts
  - src/game/rts/fog.ts
  - src/game/rts/match-combat.ts
  - src/game/rts/match-move.ts
  - src/game/rts/match-sites.ts
  - src/game/rts/match-step.ts
  - src/render/rts/minimap.ts
  - src/game/rts/glow.ts
routes: []
models: []
test_files:
  - tests/unit/rts-terrain.test.ts
  - tests/unit/rts-height-vision.test.ts
  - tests/unit/rts-campaign-maps.test.ts
  - tests/unit/rts-maps.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, terrain, height, plateau, ramp, cliff, canyon, river, ford, vision, fog, high-ground, ground-command]
path: Game/RTS/Map/Terrain
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Height Terrain

Owner, 2026-12-28: *"Haben wir ein optisches 3D-Gelände? Also auch Gräben, die man nicht passieren kann (nur über
Passagen oder Brücken)?"*, then for the full test *"mit den neuen Einheiten und 3D-Elementen (Schlucht, Plateau, …)"*.
Question round, 2026-12-29: the rules *"Wie StarCraft"* — plateaus with ramps as choke points, the low ground cannot
see up unless a unit of its own stands on top, a flier is over it or a flare lights it; canyons are crossed on bridges
(doc 185) and rivers at fords; every map gets it (doc 187).

Until now the ground was flat: rock rectangles were blocked cells, nothing else. This doc adds height to the rules;
doc 186 draws it.

## Data
A map may carry `terrain` (`src/game/rts/terrain-types.ts`), every rectangle inclusive like `rocks`:
- `plateaus: { rect, level }[]` — raised ground; a cell's **level** is the highest plateau over it (0 without one).
  Levels 1 and 2.
- `ramps: CellRect[]` — open cells through a plateau's cliff, from its foot to its top.
- `canyons: CellRect[]` — deep and dry; no ground unit crosses them but on a bridge.
- `rivers: CellRect[]` — water in a low bank; crossed at fords or on bridges.
- `fords: CellRect[]` — shallow cells of a river, open but slow.
- `bridges: { rect, along }[]` — the open cells across a canyon or a river while the bridge stands (doc 185); `along`
  is the way across (`'ns'` or `'ew'`).

`terrainOf(map)` (pure, `terrain.ts`) turns it into per-cell grids kept on the match as `m.ground`:
- `level` — the cell's ground level;
- `sight` — the level its cell counts as for vision (below);
- `kind` — `open`, `cliff`, `ramp`, `canyon`, `river`, `ford` or `bridge`.

## Rules
- **Cliffs.** A plateau's edge cells — those with a lower neighbour of the eight, the map's border not counting — are
  its cliff and are blocked, except where a ramp runs through. So the top joins the ground below only at its ramps: the
  flow fields need no change. A plateau must be at least five cells across (three of top inside its cliff).
- **Ramps** lie on a plateau's cliff cells and join a cell below to a cell on top; two or three cells wide, so a
  tank fits, and a short wall can close one off on top.
- **Canyons and rivers** are blocked; fords inside a river are open; bridge cells are open while their bridge stands.
- **Fords** slow a ground unit to half its pace (`FORD_PACE = 0.5`, applied in `advance` with the war cry's pace).
- **Building.** Every cell of a footprint must be open (not a cliff, canyon or river), on one level, and neither a
  ramp, a ford nor a bridge — a ramp, a ford and a bridge stay passable.

## Vision (the high ground)
- A unit sees the cells within its sight whose `sight` level is not above its own; its own is its cell's `sight`. A
  plateau's top counts as its level; its cliff and ramps count one below (the cliff face is seen from its foot; a unit
  on a ramp is still below); canyons, rivers, fords and bridges count as 0.
- A **flier** sees every level, and a **flare** lights every level (doc 169).
- A **building** sees from its footprint's level.
- **Firing gives the high ground away:** a ground unit or building that fires at a target below its own level is
  shown to the target's side for `REVEAL = 2` seconds (a disc of one cell round it, every level) — so the low ground
  can shoot back at what shoots it, as in StarCraft.
- `spotted` (orders between vision updates) uses the same level rule.
- Cover (doc 129) and damage do not change with height: the advantage is sight alone (the owner chose StarCraft's rule
  over a hit chance).

## Minimap
Plateau tops are drawn lighter by level, cliffs darker, canyons near black, rivers blue-grey, fords lighter, bridges
as planks; a blown bridge shows what lies under it (canyon or river). Built in `minimap.ts` (`groundTones`).

## Glow (doc 165)
A cliff cell glows (the Stewards' light spreads up and down a slope, so a beacon at a ramp's foot can light the
top's edge); canyon and river cells do not. Built (2026-12-29), measured in doc 187.

## Tests
- `rts-terrain.test.ts`: levels and kinds from a small map — a plateau's edge cells are cliff and blocked, ramps open,
  canyon and river blocked, fords open and slow, bridge cells open; building refused on cliffs, ramps, fords, bridges
  and across levels; a ground unit reaches the top only by the ramp; a flier flies over the cliff.
- `rts-height-vision.test.ts`: a rifleman below does not see a rifleman on top, the one on top sees it; a scout on top
  lets the one below see; a gunship and a flare light the top; firing down shows the shooter for two seconds and the
  one below fires back; a building on top is not seen from below.
- `rts-campaign-maps.test.ts` / `rts-maps.test.ts` (doc 187): every map's terrain is sound — starts, patches, vents and
  heaps on open, buildable ground; ramps on cliffs; fords in rivers; bridges across canyons or rivers; both mains
  reachable from each other with every bridge blown.
