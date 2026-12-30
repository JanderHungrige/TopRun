---
id: 243-rts-ruins-and-dunes
title: RTS Ruins and Dunes - Ruins and Rock Formations as Whole Pieces, Dunes, Drifts and Ground Patches
edition: TopRun
depends_on: [151-rts-grounding, 186-rts-terrain-art, 240-rts-wild-ground]
relates: [224-rts-jungle-art, 225-rts-jungle-maps, 242-rts-plant-life]
source_files:
  - src/data/rts/ruins.ts
  - src/data/rts/plants.ts
  - src/data/rts/art.ts
  - src/game/rts/land-stands.ts
  - src/game/rts/land-plants.ts
  - src/render/rts/land-look.ts
  - src/scenes/rts/match-scenery.ts
  - tools/blender/rts/kit/rockform.py
  - tools/blender/rts/assets/rocks_desert.py
  - tools/blender/rts/assets/props_jungle.py
  - tools/blender/rts/assets/ruins_jungle.py
  - tools/blender/rts/assets/land_desert.py
  - tools/blender/rts/assets/land_jungle.py
routes: []
models: []
test_files:
  - tests/unit/rts-ruins.test.ts
  - tests/unit/rts-land-plants.test.ts
  - tests/unit/rts-art-sets.test.ts
data_flow: writes-existing
last_synced: 2026-12-31
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, blender, ruins, rocks, dunes, ground, ground-command]
path: RTS/Art/Ruins
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Ruins and Dunes

## Purpose
Owner, 2026-12-30: *"Auch mal Ruinen einfügen … und Dünen, Verwehungen … Generell bei der Vegetation und dem Boden auch mehr
Liebe zum Detail."*

## Ruins
Somebody was here before the Fleet. A ruin stands on an area the map blocks anyway, so paths, building ground, cover and the
balance stay exactly as they were; `RUINS` names, for every map, which area carries which ruin.
- **Desert**: the first settlers' station (a house of rammed earth, an arch, a dry well, a half-buried dome, a tower).
- **Jungle**: round-cornered stone blocks of unknown builders under roots and moss (a stair to nowhere, a fallen ring, a wall
  with a fig on it, columns). No signs, no letters, nothing from a real people.
Every map has at least two.

## Rock formations
A blocked area used to repeat one small rock on every cell. Now an area is cut into pieces of at most three cells a side
(`piecesOf`) and a formation as large as the piece stands on each (nine in the desert: stacks, needles, boulder fields); the
jungle's are groves, a giant tree with a mossy boulder or a second tree.

## Dunes, drifts and patches
Flat pictures with soft edges over the ground tile and under everything else (`desert/land`, `jungle/land`): crescent dunes,
ripple fields, drifts, stony and cracked patches; in the jungle moss, root mats, leaf drifts, grass, puddles, bare clay. Placed
once a match from fixed hashes, each where the land's slow noise suits it, on open ground of one level clear of sites. They also break up
the ground tile, which repeats every 32 cells.

**Puddles** come in four shapes: a few hollows run together (`_shore`), so no shore is an ellipse, with a rim of wet mud, blades
of grass and the pale sky in patches on the water. A dark smooth oval reads as a hole in the ground.

## Checks
- `rts-ruins.test.ts`: every blocked piece has something on it; every ruin names a piece of its size and a ruin of its world;
  every frame is in its sheet.
- `rts-land-plants.test.ts`: flat pieces on open ground of one level, off every site and off each other.
- `rts-art-sets.test.ts`: every named frame.

## Since then
- 2026-12-31: the crescent dunes are lower and their slip face is soft; steep, its shade read as dark strokes in the sand.
