---
id: 202-rts-warpack-art-2
title: RTS Warpacks II Art - Eleven Units in Blender, Portraits, Snares, the Beat, and the New Shots
edition: TopRun
depends_on: [159-rts-warpack-art, 197-rts-units-2-art, 199-rts-warpack-pit-2, 200-rts-warpack-yard-2]
relates: [151-rts-grounding, 171-rts-roles-art]
source_files:
  - tools/blender/rts/assets/gunner.py
  - tools/blender/rts/assets/torch.py
  - tools/blender/rts/assets/harpooner.py
  - tools/blender/rts/assets/skulker.py
  - tools/blender/rts/assets/patcher.py
  - tools/blender/rts/assets/drummer.py
  - tools/blender/rts/assets/racer.py
  - tools/blender/rts/assets/rattler.py
  - tools/blender/rts/assets/hauler.py
  - tools/blender/rts/assets/blimp.py
  - tools/blender/rts/assets/hurler.py
  - tools/blender/rts/assets/portraits_warpack.py
  - tools/blender/rts/kit/gear_pack.py
  - tools/blender/rts/kit/scrap_ride.py
  - tools/blender/rts/render.py
  - src/data/rts/art.ts
  - src/render/rts/match-fx.ts
  - src/render/rts/pack-fx.ts
  - src/render/rts/pack-look.ts
  - src/render/rts/art-pose.ts
  - src/scenes/rts/match-view.ts
  - src/scenes/rts/match-events.ts
routes: []
models: []
test_files:
  - tests/unit/rts-art-sets.test.ts
  - tests/unit/rts-warpack-sounds.test.ts
  - tests/unit/rts-warpacks-2.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, blender, warpacks, sprites, portraits, effects, sound, ground-command]
path: Game/RTS/Art/WarpacksTwo
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Warpacks II — Art

## Purpose
The eleven new Warpack units at the standard the owner asked for (*"Gleich voller Detailgrad"*): Blender models on
the Warpack figure (`kit/brute_figure.py`) and the scrap kit, 16 directions, the poses their sheet needs, at 96 px a
cell like waves 14 and 15 (doc 197), with portraits and their shots and sounds. Original designs only: welded junk,
ash-grey-brown hide, bone-white marks, an orange glow (doc 155) — no copies of any game's units.

## The models
New gear lives in `kit/gear_pack.py` (pipe gun, scatter gun, flame lance and fuel drum, harpoon gun and chain, rag
sack, war drum and mallets, scrap sheet); the vehicles' parts — spoked wheels that turn over the walk frames, girders,
the seated brute crews — in `kit/scrap_ride.py`.
- **Pipe gunners** (squad 4): a long pipe gun with a welded box breech and a strap, a slug pouch; stand / walk ×4 /
  aim / recoil / down.
- **Torchers** (team 2): a fuel drum on the back with a hose to a flame lance, a mask of scrap glass; the lance's
  pilot flame glows.
- **Harpooners** (squad 3): a stubby harpoon gun with a barb in the muzzle and a coil of chain at the hip; aim / fire.
- **Skulkers** (squad 3): crouched under a bent sheet of scrap like a shell on the back, a short scatter gun; they
  kneel (the sheet hides most of them), aim, fire.
- **Patchers** (team 2): a rag sack, a wire coil and a staple tool; act0/act1 kneel and patch.
- **The drummer** (one): a big drum on a frame on his back, a mallet in each hand over his shoulders; act0/act1 are
  the two beats, drawn in a loop whenever he stands (his beat is always on, doc 199).
- **Dust racer**: a three-wheeled trike of pipe and plate, a driver hunched over the bars, twin slug pipes welded to
  the fork, a tub of junk with a spare wheel over the rear axle, a rag flag; the wheels' spokes turn over the walk
  frames. No turret sheet: the whole trike turns to shoot (doc 171). (A gunner in a sidecar was tried first: at this
  size his gun pointed through the driver.)
- **Rattler**: a four-wheeled flatbed with a drum of six pipes on a ring mount (a turret sheet: the drum turns on its
  own), sandbag-like scrap around the gunner's seat.
- **Scrap hauler**: a long six-wheeled truck, a ram plough of girders, plates over the cab, a bed with high scrap
  sides and a ladder at the back, a brute on an MG in a nest of plates over the middle of the bed (a turret sheet —
  a turret is drawn at the unit's centre, so the nest sits there and not on the cab roof).
- **Bomb blimp**: a patched gasbag (sewn panels of hide and rag laid on its surface, seams, the three slash marks),
  ropes to a scrap gondola with a brute crewman, two pusher propellers on outriggers and a rack of barrels; the
  propellers are baked into the sheet and turn over the walk frames (a flier never stands); act0 tips the nose, act1
  shows a barrel falling. A shadow sheet like every flier.
- **Scrap hurler**: a four-wheeled girder frame with a throwing arm on an axle — the sling with a burning chunk
  behind, the counterweight box in front — a bed of chunks at the back and a crewman on a seat at the front; act0
  the arm cocked down, act1 thrown up and over (the chunk is in the air). No turret sheet.

## In code
- **The snare** (`pack-look.ts`): a snared unit has a short chain line drawn from it toward the harpooner who hit it
  (the last one), fading as the snare runs out.
- **The beat** (`pack-look.ts`, `art-pose.ts`): a standing drummer plays act0/act1 in a loop, and a faint dashed ring of
  the beat's reach (5 cells) pulses under him twice a second, so the player sees where the packs shoot faster.
- Both are drawn on the ground under the unit, before its sprite (`match-view.ts`).

## Shots and sounds
Drawn in `pack-fx.ts`; only the heavy ones sound (rifles and MGs are silent in the match, doc 159):
- `slug` — a short, thick orange tracer; silent.
- `harpoon` — a dark barb flying out on a dashed chain line that stays a moment after it struck; silent.
- `bomb` — a barrel tumbling down from the gondola to the target, then a burst of fire and dirt; sound `barrel`.
- `hurl` — a burning chunk on a high, slow arc with sparks behind, then a burst; sound `mortar`.

## Until a sheet loads
As for every unit (doc 145): the stand-in drawing until the sheet is there.

## Download budget
The Warpack set grows by eleven sheets at 96 px. It loads only for a match against the Warpacks (per family). Measured
in the Built section.

## Built (2026-12-29)
Eleven asset scripts on `kit/gear_pack.py` and `kit/scrap_ride.py`, in render.py's `warpack` set, rendered at 96 px:
the six pit kinds and the drummer as posed figure sheets, racer, hurler and blimp as posed machine sheets (the blimp
with its shadow sheet), rattler and hauler as hull and gun sheets; the portraits sheet has all eighteen. Previewed
from several sides and fixed where they read wrong (the racer's gunner, the hurler's arm turned the wrong way round, the
harpoon's barb parented off the gun, the blimp's patches floating over the bag). `pack-look.ts` draws the beat ring and
the snare chain; `art-pose.ts` loops a standing drummer's beats.

## Tests
- `rts-art-sets.test.ts`: every new kind's sheets exist and parse with their frames (figures 16 × 8, the drummer,
  racer, hurler and blimp 16 × 7, the rattler's and hauler's hull and gun 16 each), the blimp has its shadow sheet,
  and the portrait sheet has all eighteen Warpack kinds.
- `rts-warpack-sounds.test.ts`: the bomb sounds like the barrel runner's blast and the hurl like a mortar, where seen;
  slugs and harpoons are silent.
