---
id: 171-rts-roles-art
title: RTS Roles Art - Blender Art and Portraits for the Crawler, Medics, Ambulance, Buggy, Sniper and Stomper; Flare, Healing and Camouflage Looks
edition: TopRun
depends_on: [146-rts-infantry-art, 147-rts-vehicle-art, 145-rts-art-sets, 151-rts-grounding, 167-rts-crawler-pioneers, 168-rts-medics, 169-rts-recon, 170-rts-stomper]
relates: [121-rts-art-pipeline, 159-rts-warpack-art, 166-rts-steward-art]
source_files:
  - tools/blender/rts/render.py
  - tools/blender/rts/assets/
  - src/assets/rts/army/
  - src/data/rts/art.ts
  - tools/blender/rts/kit/gear.py
  - tools/blender/rts/kit/marks.py
  - src/render/rts/standins-roles.ts
  - src/render/rts/art-pose.ts
  - src/render/rts/roles-look.ts
  - src/render/rts/match-fx.ts
  - src/core/sfx-recipes.ts
  - src/scenes/rts/match-events.ts
  - src/scenes/rts/match-scene.ts
  - src/scenes/rts/match-view.ts
routes: []
models: []
test_files:
  - tests/unit/rts-art-sets.test.ts
  - tests/unit/rts-roles-look.test.ts
  - tests/unit/rts-art-pose.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, blender, army, portraits, sound, ground-command]
path: Game/RTS/Roles Art
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Roles Art

## Purpose
The new commander units in the army set's look (doc 146/147: worn "used future", the camo masks and wear levels of
wave 1, shadows apart, doc 151), so each role reads at game size by its silhouette.

## Look rules
- **Mining crawler:** a squat tracked hauler with a big ore hopper and a front grinder drum; no gun. Hazard stripes.
- **Pioneer team:** the engineer figure (doc 146) as three figures; its sheet gains the fallen pose (`down`, doc 152),
  since a team falls figure by figure.
- **Medic team:** an infantry figure with a big backpack and a **white cross on a green square** (the first-aid
  sign, ISO 7010 E003) on helmet and pack — never a red cross or red crescent (protected emblems).
- **Ambulance:** a six-wheeled armoured box with the same first-aid marking, a roof light bar; no gun.
- **Scout buggy:** an open, long-travel frame on four big wheels, a gunner's MG on a ring, a flare tube; sand-camo.
- **Sniper team:** a figure under a frayed camo cape with a long rifle; a ghillie hood breaks the outline.
- **Stomper:** a two-legged walker, a hunched armoured cockpit hull, an autocannon on the right, a box of rocket pods
  on the left shoulder; walks with heavy steps on wide flat feet (no hover, no backward-kneed alien legs, and square
  army plate and pistons, not the Warpack walker's welded scrap).
  Its name and look are our own (no "MechWarrior", no Atlas/Thor/Goliath/Titan/Mammoth).

## Sheets (`src/assets/rts/army/`)
Rendered with `render.py -- crawler ambulance buggy medic sniper engineer stomper portraits_army`; sizes are image +
camo mask + shadow + manifest:

| Sheet | Frames | Size |
|---|---|---|
| `crawler` | 16 dirs, masked | 139 KB |
| `ambulance` | 16 dirs, masked | 127 KB |
| `buggy_hull` + `buggy_gun` | 16 dirs each, masked, the gun turns on its own | 114 + 44 KB |
| `medic` | 16 dirs × 8 poses (act0 kneels to treat, act1 presses, down) | 229 KB |
| `sniper` | 16 dirs × 8 poses (act0 kneels to aim, act1 recoil) | 244 KB |
| `engineer` (pioneer team) | 16 dirs × 8 poses, the new `down` pose | 272 KB |
| `stomper` | 16 dirs × 7 poses (stand, walk0–3, act0 braced, act1 recoil), 112 px a cell | 703 KB |
| `army_portraits` | every side-0 kind, the six new ones included | 60 KB |

- **Budget:** one match loads the army, the desert and one enemy family, under 12 MB (`rts-art-sets`): with the Swarm
  11.93 MB, the Warpacks 9.21 MB, the Stewards 9.15 MB. The Swarm match is the tight one, about 70 KB left: new art for
  it or the army needs room made first.
- **No wear levels** for the four new vehicles (`wear: false` in `src/data/rts/art.ts`): five levels each would not
  fit the budget. They are painted at the figures' medium weathering (`WEAR = 1`), which also packs smaller.
- **The Stomper at 112 px a cell**, not 128: the largest army sheet, it brings the Swarm match under the budget. The
  game scales every sheet by its own `pxPerCell` (`sheetScale`), so it stands at the right size, a little softer only
  at the closest zoom.
- The healer's working pose is its `act` pose while it heals (`heals ≠ 0`, `art-pose.ts`).
- The code stand-ins stay the fallback while a sheet loads or if it fails (doc 127).

## Code effects
- **Flare:** a bright point falling slowly with a soft white-yellow glow over the lit circle while it burns; its
  height is foreshortened by the view's pitch, like every height in the oblique view.
- **Healing:** a thin white-green line from healer to target while it heals; a small plus rising when a figure comes
  back.
- **Camouflage:** an own hidden sniper is drawn at 45 % opacity; hidden enemy units are not drawn at all.
- **Sounds:** `flare` (a pop and a hiss), `healed` (a soft two-note chime), `stomp` (footfalls, on the walker's steps,
  rate-limited), the Stomper's rockets use `rocket`.

## Tests
- `rts-art-sets.test.ts`: every new kind has a sheet in the army set (shadows apart); a posed body has its poses, a
  vehicle without poses 16 frames; the new vehicles are masked; the 12 MB budget.
- `rts-roles-look.test.ts`: hidden alpha, the flare's height and light, the role effects from events, heal lines,
  the healer's working pose, the flare and heal sounds, the rate-limited stomp.
- `rts-art-pose.test.ts`: the pose picker with the `heals` field.
- `rts-roles-look.test.ts`: the flare's light, the heal line and the camouflage opacity.
