---
id: 150-rts-swarm-art
title: RTS Swarm Art - The Aliens' Look; Drone, Warrior, Spitter, Brute, Bombard Beetle and Glider Animated in 16 Directions; Hive, Nest and Tap; Portraits
edition: TopRun
depends_on: [145-rts-art-sets, 121-rts-art-pipeline]
relates: [146-rts-infantry-art, 125-rts-hive-ai, 136-rts-alien-tiers]
source_files:
  - tools/blender/rts/kit/creature.py
  - tools/blender/rts/kit/organic.py
  - tools/blender/rts/assets/drone.py
  - tools/blender/rts/assets/warrior.py
  - tools/blender/rts/assets/spitter.py
  - tools/blender/rts/assets/brute.py
  - tools/blender/rts/assets/bombard.py
  - tools/blender/rts/assets/glider.py
  - tools/blender/rts/assets/hive.py
  - tools/blender/rts/assets/nest.py
  - tools/blender/rts/assets/tap.py
  - tools/blender/rts/kit/portraits.py
  - tools/blender/rts/assets/portraits_army.py
  - tools/blender/rts/assets/portraits_hive.py
  - src/assets/rts/hive/
routes: []
models: []
test_files:
  - tests/unit/rts-art-sets.test.ts
data_flow: greenfield
last_synced: 2026-12-27
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, blender, aliens, swarm, animation, hive, portraits, ground-command]
path: Game/RTS/Art/Swarm
integration_contracts: []
satisfies_contracts: []
known_issues: []
initiative: ground-command
wave: ground-command-wave-6
wave_status: complete
---

# RTS Swarm Art

## Purpose
The initiative left "the aliens' look and concept pictures" to this wave. The Swarm (German *der Schwarm*; the names
of waves 2–5 stay, they read well in both languages) were beetles drawn in code. This doc settles their look and
renders them.

## The look (original)
- **Kind:** armoured, many-legged beetle creatures that grow from a hive. Their shells are heavy and glossy, and
  their soft parts glow.
- **Shell:** glossy chitin in deep oxblood and black-red, with paler bone-coloured ridges, spines and claw tips. A
  wet sheen catches the sun.
- **Glow:** acid green-yellow in their eyes, the seams between plates, acid sacs and the hive's pores. This is the
  Swarm's colour against the army's olive, and it reads against the desert sand.
- **Flesh:** dark wine-coloured, translucent, under the plates and in the hive's walls.
- **Growths:** the hive, nests and taps are mounds of resin and chitin ribs. They have glowing pores and openings,
  and roots that spread over the ground.
- Nothing is copied from any film or game. Shapes are built from segmented shells, jointed legs and mandibles, like
  real beetles, mantises and ticks.

## The creature kit (`kit/creature.py`, `kit/organic.py`)
- **Bodies:** shell segments from smoothed ellipsoids with a ridge displacement and plate seams.
- **Legs:** jointed cones with knobbly joints. Each leg is a chain of empties (hip, knee, foot), posed like the
  figure kit.
- **Gait:** six legs walk in alternating tripods over the 4 walk frames; four-legged kinds walk diagonal pairs.
- **Materials:**
  - `chitin` (glossy, a clear coat, bone on the edges by curvature);
  - `flesh` (subsurface wine);
  - `glow` (emission);
  - `membrane` (translucent, veined).
- No camo, no wear: aliens are not tinted.

## The creatures (set `hive`)
| kind | size (cells) | look | act0 / act1 |
|---|---|---|---|
| drone | 0.5 long | a small tick-like worker, a round back shell, short mandibles, a glowing gather sac | mandibles open / dig in |
| warrior | 0.75 | a fast, low mantis-beetle with two scythe forelimbs and four running legs | scythes raised / slash |
| spitter | 0.75 | a beetle with a swollen glowing acid sac on its back and a long neck tube | rear up, sac swells / spit |
| brute | 1.15 | a heavy armoured six-legged ram with a wide head shield and tusks, plated like a tank | head down / ram |
| bombard | 1.05 | a broad beetle carrying a pulsing mortar sac and a spout, legs braced | sac swollen / lob |
| glider | 1.0 wing span | a flying beetle with two pairs of translucent veined wings and dangling claws | wings back, claws out / strike |

- **Poses:** each has 7 poses × 16 directions (doc 145).
- **The glider** hovers by beating its wings through the walk frames; its stand pose is the wings spread. Like the
  gunship it has a shadow sheet, lifted to the height the game draws fliers at.

## The growths (set `hive`)
| kind | size | look |
|---|---|---|
| `hive` | 3 | a tall mound of ribbed chitin and resin with a glowing mouth, three spires, pores breathing green, and roots over the ground |
| `nest` | 2 | a cluster of egg pods round a split dome, membranes, a glowing slit |
| `tap` | 2 | a swollen bulb rooted into the fuel vent, with a proboscis down into the crack and sacs pumping |

- Each has `done` and `damaged` frames: cracked shell, oozing wounds that glow, broken spires.
- In the game they **breathe**: a soft green light over the render waxes and wanes, each growth on its own beat
  (`drawPulse` in `render/rts/burning.ts`, drawn additively).
- In the game they grow while they are built and ooze when low (doc 145).

## Portraits and concept pictures
- `hive/hive_portraits` and `army/army_portraits` hold one close render per unit kind: the unit turned three-quarters
  toward the camera (145°) under the same sun, standing, with no ground. Each side has its own script
  (`assets/portraits_army.py`, `assets/portraits_hive.py`) on `kit/portraits.py`, which builds each unit's model, poses
  it and scales it to the frame. The commander's sheet has a camo mask. The panel shows them (doc 145).
- The owner's report gets them as the aliens' concept pictures.

## Business Rules
- Sizes follow the rules' radii (doc 123): a creature's body fits about 2 × radius cells.
- The acid, spit and blood effects stay code-drawn (doc 132).

## Test plan
- `rts-art-sets.test.ts`:
  - each creature sheet has 16 × 7 frames;
  - the glider has its shadow sheet;
  - hive, nest and tap have `done` and `damaged`;
  - the portrait sheets have one frame per unit kind of their side.
- In the browser: the Swarm crawls out of step, strikes, and the glider flaps over its shadow.
