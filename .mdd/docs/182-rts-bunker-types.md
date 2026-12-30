---
id: 182-rts-bunker-types
title: RTS Bunker Types - Four Bunkers Under Half-Draped Camo Nets, Picked by Where They Stand
edition: TopRun
depends_on: [145-rts-art-sets, 149-rts-defence-art, 152-rts-squads, 180-rts-sandbag-art]
relates: [180-rts-sandbag-art, 181-rts-trench-art, 183-rts-camo-net]
source_files:
  - tools/blender/rts/assets/bunker.py
  - tools/blender/rts/kit/nets.py
  - tools/blender/rts/kit/sacks.py
  - tools/blender/rts/kit/atlas.py
  - tools/blender/rts/kit/sheets.py
  - tools/blender/rts/assets/brute.py
  - tools/blender/rts/assets/bombard.py
  - tools/blender/rts/assets/warrior.py
  - tools/blender/rts/assets/spitter.py
  - src/render/rts/art-variant.ts
  - src/render/rts/draw-building.ts
  - src/assets/rts/army/bunker.webp
  - src/assets/rts/army/bunker.json
routes: []
models: []
test_files:
  - tests/unit/rts-art-variant.test.ts
  - tests/unit/rts-art-sets.test.ts
data_flow: writes-existing
last_synced: 2026-12-31
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, blender, bunker, camo-net, defences, variants, ground-command]
path: Game/RTS/Art/Bunker
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Bunker Types

## Purpose
Owner, 2026-12-28, looking at the bunker: *"Was hat der Bunker da oben drauf? Lass ein Tarnnetz halb drüberhängen.
Soll mega aussehen. Gerne 4 verschiedene Typen, damit nicht alle gleich aussehen."* The old bunker had a camo net
too, but spread over its round roof like a smooth cap, so it read as gravel. Now the net hangs.

## The net (`tools/blender/rts/kit/nets.py`)
Shared with the camo-net building (doc 183):
- **A cloth, not a cap:** a grid of points 0.03 cells apart over a rectangle, dropped onto the model: the height of
  whatever stands under each point comes from casting rays down through the scene (`heights`), and a relaxation in
  numpy (`drape`) lets the grid sag between what holds it up — the roof, poles with spreaders, folds — with the
  ground and the model as a floor. Its edge is ragged, a few holes are torn in (burnt holes in the damaged frames).
- **Mesh and garnish:** under the garnish the net is a dark cloth with leaf-shaped alpha holes; on it thousands of
  small cards (garnish strips), turned every way, one end lifted, each coloured by the camo blotch under it (a face
  attribute `tone`) with a little scatter, so the tufts make the pattern.
- **Colours:** one desert palette (`DESERT`: sand, brown, a dark brown and a faded olive) in large blotches; the first
  render was too even and read as gravel, so the dark and olive were deepened and the blotches made larger.
- **Ropes and poles:** where the net stands off the model, poles with spreaders and rope lines hold it.

## The four types (`tools/blender/rts/assets/bunker.py`, 2 × 2 each)
| Type | Look | The net |
|---|---|---|
| `v0` dome | the squat concrete dome with its firing slit and a row of sacks in front, a periscope | over the back and east half, hanging off the east side |
| `v1` casemate | an angular concrete prism, a wide slit under a heavy brow, a steel door, shell scars, a vent | pulled forward on two poles as a canopy over the slit, the roof left bare |
| `v2` dugout | log walls and a log roof under a mound of earth with a few sacks and stones, a stovepipe, sacks in three courses in front | over the east half of the mound, its west edge rolled back in folds |
| `v3` pillbox | a six-sided steel and concrete pillbox, a tilted steel shutter on the slit, rivets, an aerial, an arc of sacks | bunched on the roof and hanging down the back and sides |
Every type has the same footprint, the slit facing south (the camera's side), sandbags at its foot in the sacks of doc
180 and a damaged twin (cracked concrete, the net burnt and torn, sacks slumped). Frames `done`, `damaged`,
`done_v1`, `damaged_v1` … `damaged_v3`: 8 frames, each with its shadow.

## Picking the type (`art-variant.ts`, pure)
`variantOf(b.cx, b.cy, 4)` (doc 180) picks a bunker's type from where it stands — two bunkers side by side almost
always differ, and a bunker keeps its type for good. `drawBuildingArt` asks the frame `variantName(look.frame, v)`
for any building whose sheet has variants (only the bunker in this wave), and its shadow the same.

## Business Rules
- One bunker kind: the four types share the stats, holds and rules of doc 152 (`holds: 8`, size 2, sight 7).
- The building site and the fade-in use the variant's frame.

## The download budget (doc 145)
The new trench, bunker and net sheets added about 0.6 MB and took the Swarm match (army + desert + Swarm) to 13.1 MB,
over the 12 MB budget. The four big Swarm sheets (`brute`, `bombard`, `warrior`, `spitter`) carry their shadow baked
into the alpha, which lossless alpha packs badly; stored with lossy alpha (`alpha_q: 70` on their sheets, honoured
by `kit/atlas.py` and `kit/sheets.py` for a re-render) they are a third smaller with no visible change (compared crop
by crop). Measured after the wave: army 6.9 MB, desert 0.6, Swarm 3.7, Warpacks 2.3, Stewards 2.2 — the Swarm match
11.2 MB, the Warpack match 9.8, the Steward match 9.7.

## Test plan
- `rts-art-variant.test.ts`: rows of four bunkers two cells apart show three types or more in over 60 % of the rows
  (a fixed row cannot promise it: it is a hash); the frame falls back to `done` for a sheet without variants.
- `rts-art-sets.test.ts`: the bunker sheet has `done` and `damaged` in all four types; the budget test holds.
- In the browser: four bunkers side by side and in a line of sandbags and trenches; whole and damaged; at zoom 2 the
  net reads as a net (mesh, tufts, folds), not as gravel; a screenshot to the owner.

## Since then
- 2026-12-31: The bunkers show their back with the door to the camera; the four that face it are kept in
  `tools/blender/rts/later/` for a match of human against human (doc 255).
