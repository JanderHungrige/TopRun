---
id: 197-rts-units-2-art
title: RTS Commander Units II Art - Commando Team, Minelayer, Transport Helicopter and Ground-Attack Plane in Blender, Mines and Charges on the Ground
edition: TopRun
depends_on: [191-rts-units-1-art, 193-rts-lifter, 194-rts-strafer, 195-rts-mines, 196-rts-commando]
relates: [145-rts-art-sets, 150-rts-portraits, 198-rts-units-2-balance]
source_files:
  - tools/blender/rts/kit/gear_raid.py
  - tools/blender/rts/kit/sheets.py
  - src/assets/rts/warpack/kite_shadow.json
  - src/assets/rts/steward/skimmer_shadow.json
  - tools/blender/rts/assets/commando.py
  - tools/blender/rts/assets/minelayer.py
  - tools/blender/rts/assets/lifter.py
  - tools/blender/rts/assets/strafer.py
  - tools/blender/rts/assets/portraits_army.py
  - tools/blender/rts/render.py
  - src/assets/rts/army/
  - src/data/rts/art.ts
  - src/render/rts/rotor-look.ts
  - src/render/rts/draw-unit.ts
  - src/render/rts/mine-look.ts
  - src/render/rts/flight-look.ts
  - src/render/rts/fire-look.ts
  - src/render/rts/match-fx.ts
  - src/render/rts/standins-tech.ts
  - src/render/rts/standins-roles.ts
  - src/render/rts/standins-bodies.ts
  - src/scenes/rts/match-view.ts
  - src/scenes/rts/match-events.ts
routes: []
models: []
test_files:
  - tests/unit/rts-art-sets.test.ts
  - tests/unit/rts-lifter-strafer.test.ts
  - tests/unit/rts-mines-commando.test.ts
data_flow: greenfield
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, blender, sprites, commando, minelayer, helicopter, plane, mines, ground-command]
path: Game/RTS/Art/UnitsTwo
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Commander Units II — Art

Wave 15's four units in the same Blender kit as the rest of the army (docs 145, 171, 191): original designs, worn
"used future" paint, camo-tinted masks, 16 directions, 96 px a cell like wave 14. Nothing is downloaded; every part is
built from the kit's boxes, cylinders and spheres.

## The models
- **Commando team** (`commando`, a figure sheet, 8 poses): a figure in dark webbing under a knitted watch cap with
  night goggles pushed up on it (no helmet), a face scarf, a long **suppressed carbine**, a **satchel charge** on the
  hip with a coil of detonating cord, a fighting knife on the chest. It walks crouched (a lower stride than the
  rifleman), kneels to fire and to set a charge. The squad of two shows two figures (doc 152).
- **Minelayer** (`minelayer`, one sheet): a low tracked hull with a boxy crew cab at the front (glazed slits, a
  hatch), behind it an open bed with **racks of disc mines** (three rows) under a folded tarp bow, a sloping
  **chute** out of the back with a guide plough, a marker-flag box, jerry cans, the stencil number "52". No turret.
- **Transport helicopter** (`lifter` + `lifter_shadow`): an original twin-rotor transport — a long boxy fuselage with
  a faceted armoured cockpit, a low front rotor pylon and a tall rear one, **both engines in one hump along the spine**
  between them (not hung on the rear pylon's flanks, so it reads as its own machine and not a real one), stub wings
  with drop tanks, square windows, four wheeled legs, the rear loading ramp, a winch arm. Both rotors are **drawn in code** so they
  spin (doc 147), the model carries their hubs. It renders without ground; the shadow sheet is its shadow alone,
  lifted to the flying height.
- **Ground-attack plane** (`strafer` + `strafer_shadow`): an original straight-winged single-seater — a slab-sided
  armoured fuselage with a bubble canopy well forward, one engine buried in the tail with two side intakes, a single
  tall fin over a straight tailplane, a nose cannon, **four rocket pods** under the wings, wingtip fences. It flies a
  circle while it waits (doc 194, `flight-look.ts`), drawn only.

## Rotors
`art.ts`'s `rotor` names the rotor layout: `'single'` (the gunship) or `'tandem'` (the lifter). `rotor-look.ts` draws
them: a tandem rotor puts one disc forward and one aft along the heading (0.62 cells each way, the rear one higher),
three blades each, turning against each other.

## Mines and charges on the ground
`mine-look.ts` draws the commander's own mines (the enemy never sees them, doc 195): a dark disc half sunk in the
sand with a pressure plate. A charge on a building (doc 196) is a small olive block with two straps and a red light that
blinks faster as its fuse burns down (2 a second at the start, 10 at the end). A mine going off and a charge's blast
show the explosion and a mine leaves a crater (doc 175's ground marks).

## Shots and sounds
- The plane's salvo: four rocket trails from the plane to the target, then four bursts (`fire-look.ts`, `salvo`, 0.75 s),
  with the game's rocket launch sound (`match-events.ts`).
- A charge set: a radio click and *"Charge set – 5 seconds!"*; its blast: the large explosion. A mine: the small
  explosion and a crater.
- No engine loops: the gunship has none either, and over a battle they would only drone; the rotors and the circling
  show that the fliers are working.

## Until a sheet loads
The stand-ins (doc 145): the commando as a dark figure, the minelayer as a role machine in drab, the lifter and the
plane as a flier with a rotor disc.

## Flier shadows (fixed in passing)
The first render left `lifter_shadow` and `strafer_shadow` empty (3 × 3 px frames), and so were the Warpacks' kite and
the Stewards' skimmer shadows from the start (waves 8 and 9): a shadow-only sheet set the ground catcher to *bounce* (the beauty pass's
mode since doc 151), which shows no shadow. `kit/sheets.py` now puts it in *catch* mode for a shadow-only sheet, the
four sheets are rendered again, and the art test checks that every flier's shadow frames are real.

## Download budget
The four sheets add about 1 MB to the army set; the whole stays under the 16 MB budget (doc 191).

## Tests
- `rts-art-sets.test.ts`: every new sheet exists with its 16 directions (the commando's 8 poses), the fliers have their
  shadow sheets apart, every wave-15 sheet is at 96 px a cell, a portrait for each, and the budget holds.
- `rts-lifter-strafer.test.ts`: the waiting plane's circle (radius and heading).
