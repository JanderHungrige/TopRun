---
id: 191-rts-units-1-art
title: RTS Commander Units I Art - Flame Team, Mortar Team, Infantry Carrier and Flak Tank in Blender, Their Shots and Sounds
edition: TopRun
depends_on: [171-rts-roles-art, 186-rts-terrain-art, 188-rts-flamers-mortars, 189-rts-carrier-flak]
relates: [145-rts-art-sets, 150-rts-portraits, 192-rts-units-1-balance]
source_files:
  - tools/blender/rts/kit/gear_fire.py
  - tools/blender/rts/assets/flamer.py
  - tools/blender/rts/assets/mortar.py
  - tools/blender/rts/assets/carrier.py
  - tools/blender/rts/assets/flak_tank.py
  - tools/blender/rts/assets/portraits_army.py
  - tools/blender/rts/render.py
  - src/assets/rts/army/
  - src/data/rts/art.ts
  - src/render/rts/fire-look.ts
  - src/render/rts/match-fx.ts
  - src/render/rts/standins-roles.ts
  - src/render/rts/standins-bodies.ts
  - src/core/sfx-recipes.ts
  - src/scenes/rts/match-events.ts
routes: []
models: []
test_files:
  - tests/unit/rts-art-sets.test.ts
  - tests/unit/rts-flamers-mortars.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, blender, sprites, portraits, flamethrower, mortar, carrier, flak, sound, budget, ground-command]
path: Game/RTS/Art/UnitsOne
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Commander Units I — Art

Wave 14's four units drawn like the rest of the army (docs 146, 171): Blender, the shared figure rig and vehicle kit,
neutral paint the game tints with the pilot's camo, 16 directions, shadows apart from the pictures (doc 151).
Original designs, no real or franchise vehicles.

## The models
- **Flame team** (`flamer.py`, gear in `kit/gear_fire.py`): two fuel tanks with yellow hazard bands and a pressure
  bottle with a gauge on a back frame, a hose round the right hip to the lance; the lance has a valve box, two grips, a
  nozzle shroud and a small orange pilot light. It fires standing, braced, the lance at the hip (act0), sweeping
  (act1). 8 poses.
- **Mortar team** (`mortar.py`): the tube on the right shoulder and the round baseplate on the back while it walks; it
  kneels, sets the plate on the sand and the tube on it at a steep angle (act0, a hand over the muzzle), and flinches
  as it fires (act1). A canvas shell bag on the hip, three shells with yellow fuzes in a chest rack. The tube and the
  plate hang on joints of the root, so a pose can set them on the ground. 8 poses.
- **Infantry carrier** (`carrier.py`): a long, low tracked box (*Schützenpanzer*) — a steep glacis with a trim vane,
  six road wheels a side under skirts, a rear ramp with hinges and a door, two roof hatches, three firing ports a side,
  smoke dischargers, stowage, a tarp, a jerrycan, the number 14, and a small MG cupola in the middle of the roof that
  turns on its own (hull and gun sheets).
- **Flak tank** (`flak_tank.py`): the tank's tracked hull with a generator box on the deck, a wide flat turret with
  twin long autocannons raised 28° on cradles, an ammo drum a side, a sight box, a search-radar dish on a mast at the
  back, the number 31 (hull and gun sheets).
- Turrets turn about the hull's middle in the game (the gun sheet is drawn at the hull's anchor plus `pivotDy`), so
  both guns sit over the middle.
- **Portraits**: the four join `army_portraits` (doc 150).

## Size
The four render at **96 px a cell** (`'px': 96`; the army's older sheets are 128, the Stomper's 112): at the sizes the
match shows them the difference cannot be seen, and a sheet's decoded memory falls to 56 %. Vehicles render once
(`WEAR = 1`, no wear levels), as the buggy and the ambulance do (doc 171).

## Until a sheet loads
Stand-ins in code (doc 171's way): the figures in their own colours (the flame team's orange head), the carrier's and
the flak tank's hulls in olive with the MG and the twin barrels (`standins-roles.ts`).

## Shots and sounds
- `flame`: tongues of fire from the nozzle that swell from yellow to orange as they fly and turn to smoke, a flicker
  where they land (0.4 s). `mortar`: a dark dot on a high, slow arc, then a burst of dirt with a flash (1.3 s). Both
  drawn in code (`fire-look.ts`), like every shot (doc 127).
- Sounds (synthesized, `sfx-recipes.ts`): `flame`, a roaring whoosh of filtered noise over a low saw; `mortar`, a
  hollow launch — a thump, a falling ringing tone and a short hiss (heavy bus) — then, quietly, the shell's falling
  whistle while it flies (0.5–1.3 s). Both only where the commander sees the
  shot, and spaced (0.25 s and 0.2 s) so a line of flamers does not drone.
- The flak tank and the carrier's MG keep the flak tower's and the MG's looks (`flak`, `mg`).

## Download budget (re-set)
What one match can load — the army, the desert, one enemy family and the largest map's terrain — was held under
12 MB (docs 159, 166, 186; 11.88 MiB at wave 13). Waves 14–18 add 8 commander units and 11 to each family, which
cannot fit: the budget is re-set to **16 MB**, because
- sheets load lazily, one when its kind first shows (SheetStore, doc 145): a match downloads the kinds that come out,
  not the whole set, and the first minutes need a handful;
- the files are content-hashed, so the browser keeps them across visits;
- the new sheets are 96 px a cell, so decoded memory grows less than the downloads (the iPad's limit is memory).

## Tests
- `rts-art-sets.test.ts`: every new sheet exists and parses (figures in 16 directions × 8 poses, vehicles hull and
  gun in 16), a portrait for each, the four at 96 px a cell, and one match's sets under 16 MB.
- `rts-flamers-mortars.test.ts`: the flame and mortar shots have an effect and a sound of their own where the
  commander sees them.
