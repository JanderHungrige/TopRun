---
id: 147-rts-vehicle-art
title: RTS Vehicle Art - Artillery and Gunship in Five Wear Levels With Camo, the Gunship's Shadow and Rotor; the Light Tank Joins the Army Set
edition: TopRun
depends_on: [145-rts-art-sets, 121-rts-art-pipeline]
relates: [146-rts-infantry-art, 135-rts-new-units, 130-rts-air]
source_files:
  - tools/blender/rts/assets/artillery.py
  - tools/blender/rts/assets/gunship.py
  - tools/blender/rts/assets/tank_light.py
  - src/assets/rts/army/
routes: []
models: []
test_files:
  - tests/unit/rts-art-sets.test.ts
data_flow: greenfield
last_synced: 2026-12-27
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, blender, vehicles, artillery, gunship, wear, camo, ground-command]
path: Game/RTS/Art/Vehicles
integration_contracts: []
satisfies_contracts: []
known_issues: []
initiative: ground-command
wave: ground-command-wave-6
wave_status: complete
---

# RTS Vehicle Art

## Purpose
The artillery and the gunship (doc 135) were code-drawn boxes. They get the light tank's treatment (doc 121): worn
hard-surface models in 16 directions, five wear levels, and the player's camo.

## Artillery (self-propelled gun)
- A six-wheeled truck chassis (three axles a side) with an armoured cab at the front, outriggers and stowage: it
  reads apart from the tracked tank at a glance.
- A turntable behind the middle with a shielded long howitzer, raised about 20°, with a muzzle brake, recoil
  cylinders and an ammunition rack. Original design.
- **Hull** and **gun** sheets, like the tank; the gun house turns on its own.
- Wear (as the tank, doc 121):
  - from experienced on: crates and camo netting;
  - from veteran on: welded patches and spare links;
  - run-down: a fender bent, an antenna snapped.
- `SCALE` puts it about 1.35 × 0.8 cells (radius 0.55 in the rules).

## Gunship (attack helicopter, "Kampfheli")
- An armoured, narrow two-seat cockpit pod (dark canopy), stub wings with a rocket pod and a missile rail each, a
  chin gun, two engine housings with exhausts, a tail boom with a shrouded tail fan and fins, and skids.
- The main rotor is **not** rendered: a hub and mast only. The game draws a blurred disc and two blades turning over
  it (doc 145), so the rotor spins at any frame rate.
- One sheet, 16 directions, five wear levels with camo masks. It faces where it aims: while it has a target the body
  turns with `turret`, else with `hull`.
- **Shadow sheet** `gunship_shadow` (16 directions, one level): the model hidden from the camera but lifted to the
  height the game draws it at (`AIR_RISE` × tan 40° ≈ 1.18 cells), so its shadow falls on the catcher where the sun
  puts it, about 1.1 cells east and 0.4 north of the point under it. The anchor stays the ground point under the
  gunship.

## The light tank
The look test's tank sheets move unchanged from `test` to `army` (`git mv`, no re-render); the look test reads them
there.

## Sheets (set `army`)
| sheet | frames |
|---|---|
| `artillery_hull_w0…4`, `artillery_gun_w0…4` | 16 each, with masks |
| `gunship_w0…4` | 16 each, with masks |
| `gunship_shadow` | 16, shadow only |
| `tank_hull_w0…4`, `tank_turret_w0…4` | 16 each, with masks (moved) |

## Business Rules
- A vehicle's wear level is doc 132's rule: shots fired plus two a minute in the field, a level every 15.
- Hull and gun are pivoted like the tank: the gun sheet's `pivotDy` places it on the hull.

## Test plan
- `rts-art-sets.test.ts`: every vehicle sheet in five levels with masks; the gunship's shadow sheet has 16 frames.
- In the browser:
  - the artillery's gun turns on its own and recoils its fire effect at range;
  - the gunship hovers over its shadow, faces its target and its rotor spins;
  - camo and wear show.
