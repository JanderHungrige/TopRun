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
  - src/render/rts/art-variant.ts
  - src/render/rts/draw-building.ts
  - src/assets/rts/army/bunker.png
  - src/assets/rts/army/bunker.json
routes: []
models: []
test_files:
  - tests/unit/rts-art-variant.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: draft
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
- **A cloth, not a cap:** a subdivided grid dropped over the model as a cloth draped by hand in code — pinned where it
  rests on the roof, its free half sagging over one side and hanging down to the ground in folds, its edge uneven.
- **Mesh and garnish:** the net itself is a dark knotted mesh (alpha holes from a square cell texture); on it hundreds
  of small cloth strips (garnish) in three or four colours of the scheme, tied in tufts, some hanging loose at the edge.
  Tufts are instanced cards, so they cost the render, not the game.
- **Colours:** the desert scheme's sand, tan and dark brown with a little faded olive (the bunker belongs to no pilot's
  scheme; the building net of doc 183 follows the pilot's).
- **Weight and wear:** dust settled on the top, a torn hole, a pole propping one corner, rope pegs on the ground.

## The four types (`tools/blender/rts/assets/bunker.py`, 2 × 2 each)
| Type | Look | The net |
|---|---|---|
| `v0` dome | the old squat concrete dome with its firing slit and sandbag front, a periscope, the entry pit at the back | thrown over the back half, hanging off the east side to the ground |
| `v1` casemate | angular cast concrete, a wide slit under a heavy brow, steel door at the side, shell scars | pulled forward over the brow on two poles as a canopy over the slit |
| `v2` dugout | timber and earth: log walls behind sandbags, a log roof under a mound of earth and sacks, a stovepipe | over the whole mound, its west half lifted off and folded back |
| `v3` pillbox | a six-sided steel and concrete pillbox, a steel shutter on the slit, rivets, an aerial | half pulled off, bunched on the roof and hanging down the north side |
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

## Test plan
- `rts-art-variant.test.ts`: four bunkers in a row get at least three types; the frame falls back to `done` for a
  sheet without variants.
- In the browser: four bunkers side by side and in a line of sandbags and trenches; whole and damaged; at zoom 2 the
  net reads as a net (mesh, tufts, folds), not as gravel; a screenshot to the owner.
