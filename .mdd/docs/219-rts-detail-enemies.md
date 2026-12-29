---
id: 219-rts-detail-enemies
title: RTS Detail Pass, the Enemies - The Nineteen Older Enemy Units Given Wear, Scars and Inlays at 96 px
edition: TopRun
depends_on: [217-rts-detail-commander, 150-rts-swarm-art, 159-rts-warpack-art, 166-rts-steward-art]
relates: [218-rts-enemy-defences, 145-rts-art-sets, 151-rts-grounding]
source_files:
  - tools/blender/rts/kit/hive_wear.py
  - tools/blender/rts/kit/pack_wear.py
  - tools/blender/rts/kit/lumen_wear.py
  - tools/blender/rts/assets/drone.py
  - tools/blender/rts/assets/warrior.py
  - tools/blender/rts/assets/spitter.py
  - tools/blender/rts/assets/glider.py
  - tools/blender/rts/assets/brute.py
  - tools/blender/rts/assets/bombard.py
  - tools/blender/rts/assets/scav.py
  - tools/blender/rts/assets/brawler.py
  - tools/blender/rts/assets/lobber.py
  - tools/blender/rts/assets/sapper.py
  - tools/blender/rts/assets/ringleader.py
  - tools/blender/rts/assets/kite.py
  - tools/blender/rts/assets/walker.py
  - tools/blender/rts/assets/gleaner.py
  - tools/blender/rts/assets/lancer.py
  - tools/blender/rts/assets/seer.py
  - tools/blender/rts/assets/caller.py
  - tools/blender/rts/assets/skimmer.py
  - tools/blender/rts/assets/bulwark.py
  - src/assets/rts/hive/
  - src/assets/rts/warpack/
  - src/assets/rts/steward/
routes: []
models: []
test_files:
  - tests/unit/rts-art-sets.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, blender, sprites, detail, wear, swarm, warpacks, stewards, ground-command]
path: Game/RTS/Art/DetailEnemies
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Detail Pass — the Enemies

## Purpose
Wave 20 rebuilt the commander's twelve older units in full detail (doc 217). The owner's answer for wave 21 was
*"Auch alle Gegner"*: the three alien families' nineteen units from waves 2–10 — clean, smooth and toy-like next to the
later ones — get the same treatment, so friend and foe read as one worn world. Rules, sizes, poses and sheet layouts
stay; only the pictures change, and every sheet moves to 96 px a cell like the commander's (doc 217).

The nineteen:
- **Swarm** — drone, warrior, spitter, glider, brute, bombard
- **Warpacks** — scav, brawler, lobber, sapper, ringleader, kite, walker
- **Stewards** — gleaner, lancer, seer, caller, skimmer, bulwark

## The three kits
Each family's detail comes from its own small kit; every part is parented to the joint it moves with, so it follows
every pose (walk, act, the fliers' beat).
- **`kit/hive_wear.py` (the Swarm)** — overlapping chitin `scutes` along flanks and abdomens; acid-green `veins`
  feeding the sacs; glowing `pores`; bone `barbs` on crests, scythes, shield rims and tails; pale `scars`; acid
  `drool` hanging from mouths and spouts as thin strands that start on the lip (none floats); `ring_of` for barbs and
  pores round a ring.
- **`kit/pack_wear.py` (the Warpacks)** — `add(j, mat)` on the brute figure's joints: rivet rows on the hump, the
  bracers and the knee plates; a rust streak down the hump; stitched scars on chest and belly; slug cartridges along
  the strap; a cord of bone charms, a hide pouch and a rag at the belt; a rag at the bracer; foot straps. Plus
  `rivets`, `stitches` (for upright surfaces), `charms`, `rag`, `pouch`, `streak` and `soot` for the gear, and the
  family's three slash marks on pauldrons, shields and banners.
- **`kit/lumen_wear.py` (the Stewards)** — magenta `inlay` lines in the violet-black hulls, `studs`, raised `panels`,
  trim `fins` and floating crystal `shards` (floating on purpose: the family's rings and shards hover).

## The nineteen
- **Drone:** flank scutes, two pores, two veins to the sac, scars, a barb crest, drool.
- **Warrior:** scutes on thorax and abdomen, barbs along the scythe arms, pores, veins, scars.
- **Spitter:** barbs down the neck and on the sac, thorax scutes, pores, scars, drool from the spout.
- **Glider:** overlapping abdomen scutes, short veins, pores, spurs on the front wings' leading edges, a ring of tail
  barbs. Its rear wings' roots moved in onto the thorax (x 0.045, y −0.06, z 0.05, length 0.46): they hung about 5 px
  off the body in every frame.
- **Brute:** flank scutes, scars, three pores, veins, barbs on the shield rim, drool; its back spines seated on their
  plates (they stood up to 4 px proud).
- **Bombard:** flank scutes, pores, veins feeding the sac, head scars, a barbed spout lip, drool.
- **Scav, brawler, lobber, sapper, ringleader:** the pack kit, the slash marks, pauldron rivets and rivets on each one's
  gear, rust, rags and charms; the scav's hook seated on its pole's tip (it floated beside it).
- **Kite:** the kit on the rider; rivets, rust, a stitched cloth seam, slashes on the wings, soot, streamers at the
  wing tips.
- **Walker:** the kit on the rider; rivets on the lip, glacis, slab and thighs; rust; soot at the stack and the muzzle
  brake; rags and slashes on the slab; charms on the gun.
- **Gleaner, lancer, seer, caller, skimmer, bulwark:** inlays, studs, panels, fins and shards fitted to each body.

## Checks
- Every pose of every unit was measured for parts standing off the model: only the Stewards' shards (on purpose) are
  more than 0.6 px away after the fixes above (the kit's hump rivets, hump rust and chest scar were moved onto the
  body).
- The montage of all nineteen and the single previews were looked at side by side with the wave 20 army.
- `rts-art-sets.test.ts`: all nineteen sheets (and the glider's, kite's and skimmer's shadow sheets) are at 96 px a
  cell.
