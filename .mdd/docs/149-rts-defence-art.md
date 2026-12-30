---
id: 149-rts-defence-art
title: RTS Defence Art - Fence, Wall, Sandbags and Trench as Joining Pieces, Gates That Open, MG Nest, Bunker, Cannon Tower and Flak With Turning Guns
edition: TopRun
depends_on: [145-rts-art-sets, 121-rts-art-pipeline]
relates: [148-rts-base-art, 129-rts-defences, 140-rts-gates]
source_files:
  - tools/blender/rts/kit/pieces.py
  - tools/blender/rts/assets/lines.py
  - tools/blender/rts/assets/trench.py
  - tools/blender/rts/assets/gate.py
  - tools/blender/rts/assets/mg.py
  - tools/blender/rts/assets/bunker.py
  - tools/blender/rts/assets/tower.py
  - tools/blender/rts/assets/flak.py
  - src/assets/rts/army/
routes: []
models: []
test_files:
  - tests/unit/rts-art-sets.test.ts
  - tests/unit/rts-line-pieces.test.ts
data_flow: greenfield
last_synced: 2026-12-31
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, blender, defences, walls, trench, gate, turrets, ground-command]
path: Game/RTS/Art/Defences
integration_contracts: []
satisfies_contracts: []
known_issues: []
initiative: ground-command
wave: ground-command-wave-6
wave_status: complete
---

# RTS Defence Art

## Purpose
The tower-defence half of the game (doc 129): fences, walls, gates, sandbags, trenches, MG nests, bunkers, cannon
towers and flak. Lines of these ring a base, so their pieces must join cleanly in every direction, and the guns must
turn to what they shoot.

## Line pieces (`kit/pieces.py`)
- A fence, wall or sandbag cell is drawn from up to five pieces (doc 145): `post` (the cell's middle) and the arms `n`,
  `e`, `s`, `w`, each running from the middle to the cell's edge. Two neighbours' arms meet at the shared edge, and
  their profiles match there. A straight run leaves the post out.
- All three come from one script, `assets/lines.py` (sheets `fence`, `wall`, `sandbags`), built by `kit/pieces.py`.
- Rendered **without a shadow catcher**. The game draws one shadow path for every line piece (doc 145).
- Every piece has a damaged twin (`post_dmg`, `n_dmg` …).

| kind | piece look | damaged |
|---|---|---|
| fence | steel posts with a chain-link panel and a barbed-wire top (0.62 cells high); the post is a thicker corner post | panel torn and sagging, a post leaning |
| wall | concrete blocks (0.75 cells high, battered sides, leaning in) with a cap, bolted plates and a hazard stripe; the post is a pillar with a lamp | chunks blown out, rebar showing, scorch |
| sandbags | three courses of sacks; the post is a round of sacks | sacks burst and spilled |
| trench | a channel dug below the ground (planked sides, sandbag lips, a duckboard floor) | collapsed sides |

- **The trench** (`assets/trench.py`) is a hole, so it is not built from pieces: each of its 32 frames is a whole cell,
  `m0` … `m15` for the way it joins (n = 1, e = 2, s = 4, w = 8) plus `_dmg`. The channel is cut along the joining
  sides from a grid of squares; the seen ground is a holdout cut to the cell (so only the pit and its lips are drawn),
  and a second, unseen ground along the whole channel catches the shadows of its walls, so joined cells meet without a
  seam. The game draws trenches under everything else (doc 132).

## Gates (`assets/gate.py`)
- A heavy two-leaf steel gate between two wall-high posts, with hazard stripes and a warning lamp.
- Frames: `ew`, `ns` (axis), each `closed` and `open` (the leaves swung back 95° on their hinges), and damaged twins of
  all four: eight frames, `{ew,ns}_{closed,open}[_dmg]`. No shadow catcher, like the line pieces.
- The gate's posts match the wall's profile, so a gate sits in a wall line or a fence line.

## Turreted defences (base + turret, like a tank)
| kind | base | turret (16 directions) |
|---|---|---|
| `mg` | a ring of sandbags round a dug-in floor, ammo boxes | a heavy machine gun on a tripod with a shield and a belt |
| `tower` | a concrete tower on a square plinth, ladder, vision slits, power cable | a boxy cannon turret with a long barrel |
| `flak` | an octagonal concrete platform with railings and ammo racks | twin rapid-fire barrels on an open mount with seats and sights |
| `bunker` | a squat concrete bunker, its firing slit facing south, sandbagged, camo net | — |

- Bases have `done` and `damaged` frames; turrets have one sheet (`<kind>_gun`) with `pivotDy`, built by
  `kit/build.py`'s `turret()`. The base is a shadow catcher when the turret renders, so the turret's shadow falls on
  its base; the tower's gun sits high above its plinth and renders without one (its shadow would land far off the
  tower). Gun frames share the base's anchor.

## Business Rules
- A piece's anchor is its cell's middle on the ground; a turret's pivot is over the base's middle.
- Defence paint: concrete, sand-coloured sandbags, gun metal, worn olive (building paint, not camo).

## Test plan
- `rts-line-pieces.test.ts` covers the joining (doc 145).
- `rts-art-sets.test.ts`: every line kind has the five pieces and their damaged twins; the gate has its eight frames;
  the turrets have 16 directions and a pivot.
- In the browser:
  - a wall ring with a gate joins at every corner and T;
  - the gate opens for a rifleman;
  - the turrets follow their targets.

## Since then
- 2026-12-31: Our MG nest, flak and tower are seen from behind, their guns pointing away from the camera (doc 255).
