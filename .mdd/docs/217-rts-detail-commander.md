---
id: 217-rts-detail-commander
title: RTS Detail Pass, the Commander - The Twelve Older Units Rebuilt with Gear, Stowage and Wear
edition: TopRun
depends_on: [146-rts-infantry-art, 171-rts-roles-art, 191-rts-units-1-art, 197-rts-units-2-art]
relates: [145-rts-art-sets, 150-rts-swarm-art, 151-rts-grounding]
source_files:
  - tools/blender/rts/kit/detail.py
  - tools/blender/rts/kit/gear_wear.py
  - tools/blender/rts/kit/figure.py
  - tools/blender/rts/kit/gear_detail.py
  - tools/blender/rts/assets/rifleman.py
  - tools/blender/rts/assets/rocket.py
  - tools/blender/rts/assets/engineer.py
  - tools/blender/rts/assets/medic.py
  - tools/blender/rts/assets/sniper.py
  - tools/blender/rts/assets/squad_leader.py
  - tools/blender/rts/assets/crawler.py
  - tools/blender/rts/assets/tank_light.py
  - tools/blender/rts/assets/artillery.py
  - tools/blender/rts/assets/buggy.py
  - tools/blender/rts/assets/ambulance.py
  - tools/blender/rts/assets/stomper.py
  - tools/blender/rts/assets/gunship.py
  - src/assets/rts/army/
routes: []
models: []
test_files:
  - tests/unit/rts-art-sets.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, blender, sprites, detail, wear, stowage, gear, ground-command]
path: Game/RTS/Art/DetailCommander
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Detail Pass — the Commander

## Purpose
The commander's twelve older units (waves 1–10) are clean and toy-like next to what the owner asked for in wave 1,
*detailed models* in a worn *used future*: flat panels, few small parts, no tools, no stowage, little dirt. This pass
rebuilds them in Blender at full detail (*"Gleich voller Detailgrad"*) on one shared kit, so the whole army reads as one
force that has been in the field. The rules, sizes, poses and sheet layouts stay as they are; only the pictures change.

The twelve: the engineer, the rifleman (and the squad leader), the rocket team, the medic team, the sniper team, the
mining crawler, the light tank, the artillery, the scout buggy, the ambulance, the Stomper and the gunship.

## What reads at the match's size
A figure is 25–40 px tall in a match and a tank 60–90 px; up close (pinch zoom) twice that. So the detail is chosen for
what still reads there:
- **Silhouette**: things that stick out — packs, rolls, antennas with pennants, tools on racks, rails, hoses.
- **Material contrast**: dark rubber, bare gun-metal, canvas and webbing in their own colours against the camo paint;
  small light parts (lenses, lamps, name tapes) that catch the eye.
- **Wear**: paint chipped to the metal on edges, dust and dried mud on everything low (tracks, wheels, boots, shins),
  soot at exhausts and muzzles, oil streaks under hatches — heavier on the higher wear levels where a unit has them.

## The kit
- **`kit/gear_wear.py` (figures)**, added to every figure by `figure.build` (so the wave 14–15 figures get it too):
  a Y-harness over the plate carrier; a canteen and a dump pouch on the belt; two grenades and a knife on the carrier;
  a radio handset on the left strap with its coiled cord; elbow pads; boots with pale rubber soles and gaiters; gloves
  with knuckle plates; on the helmet a cover band, goggles pushed up on its front and a counterweight pouch at the
  back; a pale name tape on the chest and a unit patch in the unit's accent colour on the left shoulder. Dust on boots
  and shins.
- **`kit/detail.py` (vehicles)**: bolt rows; grab rails; pioneer tools (shovel and pick on brackets with clamps); a
  jerrycan with its ribs and handle; ammo boxes; a tow cable along a side with its shackles; spare track links; a tarp
  roll with two straps; headlights in brush guards; periscopes; round hatches with hinge and handle; an antenna on its
  base with a small pennant in the unit's accent; an exhaust with soot; grilles; mud flaps; hazard stripes.
- **Wear**: the unit paint (`kit/paint.py`, doc 121) already chips, rusts, streaks and dusts by its five levels and is
  kept as it is; the kit adds what paint cannot show — caked mud on tracks, tyres, feet and sills (thicker on the
  higher levels where a unit has them), soot at exhausts, oil stains on engine decks, rubber mud flaps.

## The twelve
- **Rifleman** (and squad leader): the carbine gains a rail with an optic, a foregrip and a sling; the pack a
  sleeping-mat roll and a folding shovel; the squad leader a map case and a second antenna.
- **Rocket team**: the launcher gains a sight box with a lens, a carry handle, a front grip and hazard bands at its
  blast end; two spare rockets in a carrier on the back.
- **Engineer**: the frame pack gains gauges, hoses and a cable reel; a tool belt (wrench, hammer); a welding visor
  flipped up on the helmet.
- **Medic team**: the aid case gains straps and side pockets, a rolled stretcher on the pack, a pouch of white
  dressings, shears on the chest and a green first-aid armband (doc 171's sign — never a red cross).
- **Sniper team**: the long rifle gains a big scope with caps, a suppressor and a folded bipod; the cape strips of
  burlap in two tones on the shoulders and hood; a rangefinder on the chest.
- **Mining crawler**: the hopper gains ribs and wear plates, the arm hydraulic rams and hoses, hazard stripes, a caged
  beacon, a ladder and hand rails, exhaust stacks with soot, mud-caked tracks.
- **Light tank** (wave 1's approved look, kept): a tool rack on the fender, tow cables along the hull, spare track
  links on the glacis, jerrycans at the back, periscopes and a pintle MG at the commander's hatch, smoke dischargers,
  bolts on the mantlet, guarded headlights, a pennant on the antenna.
- **Artillery**: outriggers with pads, recoil cylinders and a muzzle brake on the gun, a shell rack, a camo-net roll, a
  spare wheel, mirrors and a roof hatch on the cab.
- **Scout buggy**: lamps on the roll cage, a spare wheel, jerrycans, a pennant on the whip antenna, sandbags on the
  floor, mud on the tyres.
- **Ambulance** (green signs kept): a roof light bar, a stretcher rack on the side, rear doors with handles and
  windows, a step, mirrors, a bull bar, a spare wheel.
- **Stomper**: hydraulic rams and cables on the legs, toe claws, vision slits, bolted armour plates, an ammo belt from
  its box to the gun, a searchlight, hazard stripes, ladder rungs.
- **Gunship**: a sensor ball under the nose, rocket pods with their tubes on the stub wings, a chin gun with its ammo
  chute, exhausts with soot shields, a framed tandem canopy, steps on the skids, a tail-rotor gearbox and warning
  stripes, panel lines and rivets.

## Size and budget
The rebuilt sheets render at **96 px a cell**, like waves 14–15's (doc 191): the old 128 px sheets cost a third more
decoded memory for a difference the match does not show. The tank, the artillery and the gunship keep their five wear
levels; the rest render once. One match's sets stay under doc 212's 20 MB.

Measured after the renders: the army set went from 7.90 MB to **6.72 MB** with all the new detail, the 96 px cells
more than paying for it. The Stomper, the biggest sheet, drops from 112 px to 96 px with the rest.

## What was checked
- Previews of each of the twelve beside its old picture (front and back three-quarter), then the full sheets.
- In a skirmish on the dunes (dev server) all twenty commander kinds at the match's zoom and at 2.6×: camo, masks
  and shadows line up, the detail reads as stowage and wear rather than noise, 60 fps, no console errors.
- `rts-art-sets` (16 tests, one new: the twelve's sheets are 96 px a cell), the full suite, typecheck and build.

## Portraits
`army_portraits` is rendered again from the rebuilt models (`kit/portraits.py`, doc 150).

## Test plan
- `tests/unit/rts-art-sets.test.ts`: every rebuilt sheet exists and parses with its directions, poses and levels; the
  rebuilt units are 96 px a cell; one match's sets under 20 MB.
- In the game (dev server, skirmish): every rebuilt unit seen in the match at the normal zoom and pinched in, in two
  camo schemes, with its shadow and its mask lining up; no frame cut off at a cell's edge.
