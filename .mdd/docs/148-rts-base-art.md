---
id: 148-rts-base-art
title: RTS Base Art - HQ, Generator, Quarters, Pump, Barracks, Depot, Armoury, Lab and Airfield, Whole and Damaged; Mineral Patches and the Fuel Vent
edition: TopRun
depends_on: [145-rts-art-sets, 121-rts-art-pipeline]
relates: [149-rts-defence-art, 133-rts-fuel, 128-rts-supply-power]
source_files:
  - tools/blender/rts/kit/build.py
  - tools/blender/rts/assets/hq.py
  - tools/blender/rts/assets/generator.py
  - tools/blender/rts/assets/quarters.py
  - tools/blender/rts/assets/pump.py
  - tools/blender/rts/assets/barracks.py
  - tools/blender/rts/assets/depot.py
  - tools/blender/rts/assets/armoury.py
  - tools/blender/rts/assets/lab.py
  - tools/blender/rts/assets/airfield.py
  - tools/blender/rts/assets/resources.py
  - src/assets/rts/army/
  - src/assets/rts/desert/
routes: []
models: []
test_files:
  - tests/unit/rts-art-sets.test.ts
data_flow: greenfield
last_synced: 2026-12-27
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, blender, buildings, base, minerals, fuel, ground-command]
path: Game/RTS/Art/Base
integration_contracts: []
satisfies_contracts: []
known_issues: []
initiative: ground-command
wave: ground-command-wave-6
wave_status: complete
---

# RTS Base Art

## Purpose
The commander's base buildings were angled boxes (docs 127, 128, 133, 134). Each gets a Blender model in the HQ's
look (doc 121): sloped and stepped armoured walls on concrete pads, bolted panels, pipes, cables, lights, sandbags
and stencils. Each building reads at a glance by its silhouette and one sign: the generator's glowing core, the
barracks' flag, the depot's big door, the lab's dish and dome, the airfield's pad.

## Common rules (`kit/build.py`)
- **Footprint:** a building is modelled inside its footprint (size × size cells, from doc 123's table), centred on
  the origin. Since doc 237 there is no concrete pad: what is not building is transparent; only antennas, masts and the
  shadow reach beyond the footprint.
- **Facing:** buildings face the camera (south), with their doors and signs on the front.
- **Paint:** buildings use the worn building paint (`paint.worn_paint`, olive drab and sand). They are not
  camo-tinted, so the base reads as one army.
- **Damaged** frame for every building, for below half health:
  - soot and scorch patches over the paint (a burn mask);
  - a broken antenna or a dish knocked askew;
  - a buckled panel, a broken railing;
  - rubble, a fallen sandbag and scattered debris on the pad.
- **Anchor:** the footprint's centre on the ground. The game draws it at the building's middle at scale 1, and the
  look test's 0.72 fudge is gone (it hid an anchor bug, doc 145). The HQ, modelled larger in wave 1, is scaled by 0.65
  in the scene so it fits its 3 × 3 footprint.

## The buildings (set `army`)
| kind | size | look |
|---|---|---|
| `hq` | 3 | the look test's command block, rebuilt to fit 3 × 3: armoured block with buttresses, command cabin with a window band, vehicle bay, radar dish, mast with a red light, "CMD-01" |
| `generator` | 2 | a squat reactor housing with cooling fins, a glowing amber core window and vents on top, cables to junction boxes, a warning-striped hatch |
| `quarters` | 2 | two stacked habitat containers with ladders, windows with warm light, air units, laundry line, water tank |
| `pump` | 2 | a fuel derrick over the vent: a rocking pump beam on an A-frame, two fuel tanks, pipes and a valve wheel, hazard stripes. It stands on the vent, so the vent is not drawn under a finished pump |
| `barracks` | 3 | a half-round hut (corrugated, sandbagged) with a front annex, a flag pole with the army's flag, a firing-range target board, crates |
| `depot` | 3 | a vehicle hangar: tall sloped walls, a wide roll door with hazard stripes, a gantry crane, oil drums, a tyre stack, floodlights |
| `armoury` | 2 | a reinforced workshop: armoured shutters, an ammunition crate stack, a test barrel rack, a crane arm, red warning lights |
| `lab` | 2 | a white-grey research dome with a lit ring of windows, a satellite dish and antennas, cooling tanks, cable runs |
| `airfield` | 3 | a landing pad with markings (H in a circle, edge lights), a small control tower, a fuel bowser, windsock |

## Map resources (set `desert`)
- **Mineral patch:** a cluster of teal-green crystal shards growing from dark basalt rock, with glints. Frames
  `minerals_full`, `minerals_half` and `minerals_low` by what is left:
  - full above 2/3 of a patch's start (a patch remembers its `start`; `patchFrame` in `render/rts/building-look.ts`);
  - half above 1/3;
  - low below that.
- **Fuel vent:** a cracked crater in the hardpan, crusted yellow-white with sulphur, with a dark mouth. The steam
  stays code-drawn so it moves.
- **Rocks and ground:** the look test's `props` and `ground_desert` move to `desert` unchanged.

## Sheets
- Every building: `<kind>` with frames `done` and `damaged` (an items sheet, each frame cropped to itself).
- `desert/resources` with the three mineral frames and `vent`.

## Business Rules
- Site and burning states are drawn by the game from these frames (doc 145); no extra renders.
- Paint and lights stay inside the HQ's palette (olive drab, sand, concrete, gun metal, amber and red lights).

## Test plan
- `rts-art-sets.test.ts`: each base building's sheet has `done` and `damaged`; the resources sheet has its four
  frames.
- In the browser:
  - every building sits on its footprint, and the selection ring and health bar fit it;
  - a site rises as a blueprint;
  - damage and fire show;
  - mineral patches shrink as they are mined.
