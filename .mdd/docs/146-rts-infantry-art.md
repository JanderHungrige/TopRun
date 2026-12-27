---
id: 146-rts-infantry-art
title: RTS Infantry Art - A Jointed Figure Kit; Engineer, Rifleman and Rocket Team in 16 Directions and 7 Poses, in Camo
edition: TopRun
depends_on: [145-rts-art-sets, 121-rts-art-pipeline]
relates: [147-rts-vehicle-art, 150-rts-swarm-art]
source_files:
  - tools/blender/rts/kit/figure.py
  - tools/blender/rts/kit/gear.py
  - tools/blender/rts/assets/engineer.py
  - tools/blender/rts/assets/rifleman.py
  - tools/blender/rts/assets/rocket.py
  - src/assets/rts/army/engineer.json
  - src/assets/rts/army/rifleman.json
  - src/assets/rts/army/rocket.json
routes: []
models: []
test_files:
  - tests/unit/rts-art-sets.test.ts
data_flow: greenfield
last_synced: 2026-12-27
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, blender, infantry, animation, camo, ground-command]
path: Game/RTS/Art/Infantry
integration_contracts: []
satisfies_contracts: []
known_issues: []
initiative: ground-command
wave: ground-command-wave-6
wave_status: complete
---

# RTS Infantry Art

## Purpose
The commander's foot soldiers were code-drawn ovals with a stick for a gun (doc 127). This doc gives them real
figures in the look of the light tank: worn, kitted-out soldiers of a space army.
- Original designs: armour, helmets with visors and respirators, so no faces are shown.
- They walk, aim, fire and work in 16 directions.
- They wear the player's camo scheme.

## The figure kit (`kit/figure.py`, `kit/gear.py`)
- **Scale:** modelled in metres, 1.8 m tall, scaled by **0.3**, so a soldier stands about 0.54 cells tall (about 26
  px at zoom 1; the tank is 1.15 cells long). RTS proportions: infantry are larger than true scale, or they would not
  read beside a tank.
- **Joints:** pelvis, chest, head, shoulders, elbows, hips, knees. Each joint is an empty, and the body's parts hang
  on it. A pose is a table of joint angles, set before a frame is rendered. There are no armatures and no deformed
  meshes; the segments overlap at the joints the way armour plates do.
- **Body:** boots, shins with knee pads, thighs, a belt with pouches, a plate carrier over the chest, shoulder
  plates, upper arms, forearms and gloves, a neck guard, and a helmet with a dark visor and a respirator.
  - Proportions are a little heroic: broad shoulders and a larger helmet, so the shape reads at 26 px.
- **Paint:** uniform, armour and helmet use the unit paint (doc 121: neutral grey, worn level 1, camo mask, no panel
  seams). Webbing, pouches and backpacks are dark olive and keep their colour. Metal is gun metal.
  - Each kind has its own **accent**:

    | kind | accent |
    |---|---|
    | engineer | yellow helmet stripe and headlamp |
    | rifleman | green visor glint |
    | rocket team | red tube tip |

- **No wear levels** for infantry (wave 6 decision): they fall and are replaced too often for wear to show, and five
  levels would multiply the download fivefold.

## Poses (7, see doc 145)

| pose | engineer | rifleman | rocket team |
|---|---|---|---|
| `stand` | tool in hand, weight on one leg | rifle at the low ready | tube over the right shoulder |
| `walk0`–`walk3` | a stride: contact, passing, contact, passing; arms swing (a held gun stays at the ready) | ← | ← |
| `act0` | tool raised to strike / weld | rifle shouldered, aimed | kneeling, tube aimed |
| `act1` | tool down on the work, bent forward | recoil: shoulder pushed back, muzzle up | backblast: kneeling, recoil |

## The three kinds
- **Engineer** (worker): a big frame backpack with two gas bottles and a coiled hose, a heavy combination tool
  (wrench and cutter), a toolbelt, a yellow-striped helmet with a headlamp.
- **Rifleman:** a bullpup carbine with a scope, a small pack with a short antenna, grenades on the carrier.
- **Rocket team:** one soldier with a long launcher tube (sights, grip, red tip) and a rocket pack on the back.

## Sheets (set `army`)
- `engineer`, `rifleman`, `rocket`: 16 directions × 7 poses = 112 frames each, with camo masks.
- Rendered at 128 px a cell, 48 samples with the denoiser.

## Business Rules
- Turning: frame `pose × 16 + dir`; direction 0 faces north. The figure's ground point between its feet is the anchor
  in every frame.
- The muzzle flash, rocket smoke and sparks of work stay code-drawn effects (doc 132).

## Test plan
- `rts-art-sets.test.ts`: each infantry sheet exists, has 16 directions × 7 poses and a camo mask.
- In the browser:
  - a squad walks out of step;
  - riflemen aim and recoil when they fire;
  - an engineer works at a patch and a site;
  - the camo scheme tints the uniforms.
