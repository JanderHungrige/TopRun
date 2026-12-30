---
id: 242-rts-plant-life
title: RTS Plant Life - Thirty Jungle Trees, Undergrowth, Grass and Ferns, and What Grows in the Desert
edition: TopRun
depends_on: [224-rts-jungle-art, 223-rts-thickets, 240-rts-wild-ground]
relates: [151-rts-grounding, 236-rts-lasting-tracks, 239-rts-camp-life, 244-rts-land-life]
source_files:
  - src/data/rts/plants.ts
  - src/game/rts/land-plants.ts
  - src/game/rts/land-life.ts
  - src/render/rts/thicket-look.ts
  - src/render/rts/land-look.ts
  - src/render/rts/tops-layer.ts
  - src/scenes/rts/match-scenery.ts
  - tools/blender/rts/assets/trees_jungle.py
  - tools/blender/rts/assets/jungle_giants.py
  - tools/blender/rts/assets/jungle_mids.py
  - tools/blender/rts/assets/jungle_smalls.py
  - tools/blender/rts/assets/plants_jungle.py
  - tools/blender/rts/assets/jungle_brush.py
  - tools/blender/rts/assets/jungle_small.py
  - tools/blender/rts/assets/plants_desert.py
routes: []
models: []
test_files:
  - tests/unit/rts-land-plants.test.ts
  - tests/unit/rts-land-look.test.ts
  - tests/unit/rts-art-sets.test.ts
data_flow: writes-existing
last_synced: 2026-12-30
status: in_progress
phase: 1
mdd_version: 11
tags: [rts, art, blender, plants, trees, jungle, desert, ground-command]
path: RTS/Art/Plants
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Plant Life

## Purpose
Owner, 2026-12-30: *"Nur sieben Dschungel-Baumtypen?? Mach 30 draus. Was mit Büschen, Gras, Farnen … In der Wüste gibt es auch
mal einen trockenen Baum und Sträucher."*

## What grows
- **Thirty jungle trees** (`jungle/trees`): giants, palms, figs, tree ferns, bamboo, broad-leaved and flowering trees, dead and
  half-fallen ones, saplings. Every one is a tree of its own (trunk, branching, crown and leaf differ), not a new colour.
- **Undergrowth** (`jungle/plants`, 14 kinds): ferns, broad leaves, canes, tall grass, flowers, creeper mounds; stumps and
  burnt snags for what a fire leaves.
- **Small growth** (`jungle/plants`, 10 kinds): tufts, small ferns, sprouts, leaf litter, mushrooms, logs.
- **The desert** (`desert/plants`, 16 kinds): three dead trees, an umbrella thorn, columns, thorn bushes, dry grass, succulents,
  bones.

## Where it stands
`land-plants.ts` places everything from fixed cell hashes, once a match, looks only:
- a map's blocked groves carry a giant tree and something beside it (doc 243); where green stands all round, a smaller tree now
  and then, never within three cells of another, which goes see-through while a unit the commander can see stands behind it;
- a green cell has a bush and, on six of ten, a younger plant beside it. They stray up to 0.42 cells and come in sizes from half
  to one and a fifth: with less the green looked planted in rows. The ground under the green is darker, softly (doc 241);
- small growth stands thinly in the open, thicker in patches where a slow noise likes it, thickest beside cliffs, water and
  green (`DENSITY`); two tall desert plants never stand within three cells.
- **The land gives way** (`land-life.ts`): a plant goes under a building the commander has seen, where the ground is worn
  (doc 236), and tall ones where a heavy vehicle passes.

Nothing of this blocks, hides or slows anybody; the green's own rules are doc 223's.

## Checks
- `rts-land-plants.test.ts`: the same every time; never on a site, a ramp, a ford or a bridge; the counts.
- `rts-art-sets.test.ts`: thirty trees, every frame the tables name.
