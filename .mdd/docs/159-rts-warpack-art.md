---
id: 159-rts-warpack-art
title: RTS Warpack Art - Blender Renders of the Warpacks, Their Buildings and the Wrecks, the War-Cry Meter and Roar
edition: TopRun
depends_on: [145-rts-art-sets, 146-rts-infantry-art, 151-rts-grounding, 155-rts-warpacks, 156-rts-war-cry, 157-rts-wrecks]
relates: [150-rts-swarm-art, 152-rts-squads]
source_files:
  - tools/blender/rts/render.py
  - tools/blender/rts/kit/brute_figure.py
  - tools/blender/rts/assets/scav.py
  - tools/blender/rts/assets/brawler.py
  - tools/blender/rts/assets/lobber.py
  - tools/blender/rts/assets/sapper.py
  - tools/blender/rts/assets/ringleader.py
  - tools/blender/rts/assets/kite.py
  - tools/blender/rts/assets/walker.py
  - tools/blender/rts/assets/camp.py
  - tools/blender/rts/assets/pit.py
  - tools/blender/rts/assets/yard.py
  - tools/blender/rts/assets/wrecks.py
  - tools/blender/rts/assets/portraits_warpack.py
  - tools/blender/rts/kit/scrap.py
  - tools/blender/rts/kit/sheets.py
  - src/data/rts/art.ts
  - src/render/rts/match-art.ts
  - src/render/rts/draw-wreck.ts
  - src/render/rts/war-cry-look.ts
  - src/scenes/rts/match-scenery.ts
  - src/scenes/rts/match-events.ts
  - src/scenes/rts/match-scene.ts
  - src/core/sfx-recipes.ts
  - src/assets/rts/warpack/
  - src/assets/rts/desert/wrecks.json
routes: []
models: []
test_files:
  - tests/unit/rts-art-sets.test.ts
  - tests/unit/rts-warpack-sounds.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, blender, warpacks, wrecks, sound, ground-command]
path: Game/RTS/Warpack art
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Warpack Art

## Purpose
The Warpacks in the look of the army set (docs 145–152): pre-rendered in Blender under the same sun and camera, with
their shadows rendered apart for the one shadow layer (doc 151). A new art set `warpack`, loaded only for a match
against the Warpacks.

## Look
- Doc 155's look: ash-grey-brown, scarred, near-human but huge in shoulders, hands and feet, stooped; scrap armour of
  dark iron with bone-white paint marks, rust as an accent; no green, no tusks. Every unit a broad stooped trapezoid.
- A shared **brute figure** in the kit (`kit/brute_figure.py`): the human figure kit's rig with Warpack proportions
  (shoulders ×1.5, hands and feet ×1.4, a forward hunch, a heavy head), so the infantry poses of doc 146 (stand,
  walk 0–3, act 0–1, down) come for free.
  - **scav:** small pack of scrap on the back, a hook pole.
  - **brawler:** shoulder plates, a club or a chain-wrapped fist; five per squad, two looks mixed.
  - **lobber:** a sling bag of glowing charges, throwing arm in act 0–1.
  - **sapper:** a barrel with a blinking red lamp held over the head.
  - **ringleader:** a head taller, a bone-white mask, a trophy pole with scrap trophies and a ragged bone-white banner
    with the family's sigil (three slash marks over a broken ring, the game's own).
- **kite:** a scrap glider — a patched wing on a tube engine, a rider, an exhaust glow; air units cast their shadow
  apart (like the gunship's).
- **walker:** a two-legged scrap walker welded from tank parts (a turret ring for a chest, a cannon arm), a rider in
  an open cockpit; poses stand, walk 0–3, act 0–1 and down (collapsed: also its wreck).
- **Buildings:** camp (a palisade of scrap plates round a big tent hall with trophy poles and a fire pit), pit (a
  sunken ring of scrap with a cage gate), yard (a crane, piled wrecks and a welding glow); each with blueprint,
  damaged and burning states like the army's buildings, footprints and sand drift (doc 151).
- **Wrecks:** a wreck sheet with four heaps and rubble, plus burnt-out wrecks of the tank, artillery and gunship in 8
  directions (the walker uses its down pose).
- 16 directions for units. The budget is what one match loads (the sets load lazily, the enemy family's only when
  it is the one faced): the army, the desert and one enemy family together at most 12 MB.

## As built (2026-12-28)
- `kit/brute_figure.py`: the soldier's joint names and leg lengths, so `figure.apply` and `figure.down` pose it; the
  hunch is a base pose (`HUNCH`: chest 16° forward, head up again); `walk` swings the arms wide of the body. Scale
  0.34 (the soldier 0.3); the scav 0.82 of that, the lobber 0.94, the barrel runner 0.86, the ringleader 1.2. Skin is
  an ash-brown mottle with thin pale scars; the family's mark — three bone-white slashes — is painted on every chest.
- One look per squad (the plan's two mixed looks are left out: the sheets would double).
- The kite's rider sits astride the tube engine behind a low patched wing (a rider lying along the tube hid the
  glider); the walker's rider sits in the open turret ring. Muzzle flashes show only in `act1`.
- Buildings come from `kit/scrap.py`: (until doc 237 an earth pad with drifted sand; now bare ground) plates, banner staffs with the
  sigil on both sides, fire pits, heaps; damaged as the army's (`build.damage`). Crane and banner staffs are not
  named as fragile, so they stand in the damaged frame instead of floating apart.
- The wreck sheet `desert/wrecks` (map art, both families' matches): `heap0–3`, `rubble0–1`, and `tank_d`,
  `artillery_d`, `gunship_d`, `walker_d` for d = 0–7, built from the units' own models in scorched metal (stencils
  burnt off, the walker folded over its legs). A heap or rubble is picked by the wreck's id, a battle wreck by its
  facing; its shadow goes into the shadow layer; as it is looted it is drawn a second time over itself, multiplied,
  up to 70 % — it darkens. Until the sheet loads, the code-drawn pile stays.
- Portraits: `warpack/warpack_portraits`; `portraitSheet(kind)` picks the commander's or the kind's family's sheet,
  and a match fetches the army's and its own family's.
- Dev options for `render.py` previews: `--angle DEG` (the turn) and `--zoom N` (render larger).

## In the match
- Stand-ins (simple shapes in the family's colours) draw anything whose sheet is missing, as before.
- The war-cry meter (doc 156) in the HUD: a bar with the sigil, pulsing from 80, a storm banner, the storm's orange
  glow round each Warpack unit, the *"!"* over breaking squads.
- **Sound** (synthesised, WebAudio, through the game's sfx voices): the storm's roar (`roar`, heard wherever the
  storm is), a ringleader's fall shout (`shout`) and the barrel blast (`barrel`), both only where the commander sees
  them (`soundOf` in `match-events.ts`). The first sounds of the RTS; volume follows the settings. Roar and blast
  carry a bass thump on the impact bus like the other heavy sounds.

## Test plan
- The art-set manifest lists every Warpack sheet with its shadow file (except buildings' line pieces).
- Every Warpack unit and building maps to a sheet of the `warpack` set; wrecks map to the wreck sheet.
- What one match loads stays under 12 MB: army + desert + hive, army + desert + warpack.
- The wreck sheet has four heaps, two rubbles and the tank, artillery, gunship and walker in 8 directions, with its
  shadow apart; Warpack sheets keep their shadows apart (not the kite's, which has a shadow sheet, nor portraits).
- The storm roars wherever it is; the fall shout and the barrel blast sound only where seen.

## Wave 16 (2026-12-29)
The eleven new kinds' models, sheets, portraits, shots and sounds, the snare chain and the beat ring: doc 202.
