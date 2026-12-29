---
id: 212-rts-swarm-art-2
title: RTS Swarm II Art - Eleven Creatures in Blender, Portraits, the New Shots, and the Creature Kit's Cones Put Right
edition: TopRun
depends_on: [150-rts-swarm-art, 207-rts-steward-art-2, 209-rts-swarm-brood-2, 210-rts-swarm-wings-2]
relates: [151-rts-grounding]
source_files:
  - tools/blender/rts/kit/creature.py
  - tools/blender/rts/assets/burster.py
  - tools/blender/rts/assets/quill.py
  - tools/blender/rts/assets/delver.py
  - tools/blender/rts/assets/spinner.py
  - tools/blender/rts/assets/nurse.py
  - tools/blender/rts/assets/borer.py
  - tools/blender/rts/assets/maw.py
  - tools/blender/rts/assets/feeler.py
  - tools/blender/rts/assets/thorn.py
  - tools/blender/rts/assets/bearer.py
  - tools/blender/rts/assets/drifter.py
  - tools/blender/rts/assets/portraits_hive.py
  - tools/blender/rts/render.py
  - src/data/rts/art.ts
  - src/render/rts/brood-fx.ts
  - src/render/rts/match-fx.ts
  - src/render/rts/standins-bodies.ts
  - src/scenes/rts/match-events.ts
routes: []
models: []
test_files:
  - tests/unit/rts-art-sets.test.ts
  - tests/unit/rts-swarm-look.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, blender, swarm, aliens, sprites, portraits, effects, sound, ground-command]
path: Game/RTS/Art/SwarmTwo
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Swarm II — Art

## Purpose
The eleven new Swarm creatures at full detail (*"Gleich voller Detailgrad"*) in the family's look (doc 150): glossy
oxblood and black-red chitin with bone ridges, acid green-yellow glow, wine-dark flesh, no camo or wear — beetles,
ticks, mantises and grubs of the game's own design. Blender models on the creature kit, 16 directions × 7 poses at
96 px a cell, portraits, shots and sounds.

## The models
- **Burster**: a round swollen grub on six short legs; a belly of wine flesh under four cracked plates, glowing acid
  blisters bulging between them; act0 the belly swells, act1 it crouches to burst.
- **Quill**: a low broad beetle with a fan of seven bone quills along its back, glowing at their roots, and two horns;
  act0 the fan raised, act1 the flick.
- **Delver**: a flat digger of three broad dark plates with glowing seams, forked bone shovels in front and a ring of
  eight spines; act0 half sunk with the spines up, act1 the spines thrust. Its plates are less glossy (they would
  mirror the sky).
- **Spinner**: a small body high on six long thin legs, a pale silk sac with chitin bands behind it and glowing
  spinnerets; act0 it rears, act1 the strand shot.
- **Nurse**: four short legs, a wine brood sac with glowing eggs and a pale belly, four feeding tubes with glowing
  tips; act0 the tubes reach, act1 they feed.
- **Borer**: a heavy high-backed beetle with a ridged drilling proboscis of bone and shell rings, an acid gland under
  it; act0 aimed low, act1 the squirt.
- **Maw**: the capital creature — a huge grub-beetle of four bone-crested segments on eight thick legs, the front one
  vast round mouth ringed by twelve teeth with acid glowing in the throat, a jaw with two tusks; act0 the mouth gapes,
  act1 the bite.
- **Feeler** (flier): a floating veined sac with two small wings, two long antennae with glowing tips, seven glowing
  eyes and trailing tendrils; act0/act1 the antennae sweep.
- **Thorn** (flier): a narrow winged beetle with a bone lance of a nose and a row of four thorns on its back; act0 the
  thorns raised, act1 the volley.
- **Bearer** (flier): a broad chitin back on four big wings, a swollen glowing brood pouch slung beneath in bone ribs
  and hooks; act0 the pouch opens, act1 set down.
- **Drifter** (flier): a dome-shaped bladder of wine flesh under a crown of five plates, six glowing acid sacs round
  its rim and seven tendrils dripping acid; walk frames pulse and sway.

The four fliers render without a baked shadow and get shadow sheets lifted to the fliers' height, as the glider does.
All eleven are in `render.py`'s `hive` set and the portrait sheet (`portraits_hive.py`, seventeen kinds). Their
stand-in bodies (`standins-bodies.ts`) carry each kind's colour for the moment before the sheets load.

## The creature kit's cones put right
`creature.cone(p0, p1, r0, r1)` was meant to taper from `r0` at `p0` to `r1` at `p1`, but a stray 180° turn put the
radii the wrong way round: spines and claws were thick at the tip, legs thin at the hip. Fixed in wave 18; the six
old creatures (drone, warrior, spitter, brute, bombard, glider) are rendered again with it, so the whole family and
its portraits match. The hive's buildings keep their sheets until wave 21's detail pass renders them again.

## Shots and sounds (`brood-fx.ts`, dispatched from `match-fx.ts`)
- `burst` — the burster's green blast ring with drops flung out (0.5 s); sounds as `explosionSmall`.
- `spine` — a short bone streak from the shooter to the target (0.15 s); quills, delvers and thorns; silent.
- `web` — three sagging pale strands to the target and a white knot over it (0.4 s); silent.
- `bore` — a thick acid stream held a moment, drops eating into the target (0.3 s); silent.
- `drip` — drops falling from the drifter to the ground with a small splash (0.45 s); silent.
The maw bites like the warrior (melee, silent).

## Download budget (re-set to 20 MB)
With the eleven the Swarm's set is 9.64 MiB (17 creatures with shadows, four of them fliers, three buildings): what a
Swarm match can load — the army 7.90, the desert 0.77, the hive 9.64 and the largest map's terrain 0.66 — is 18.97 MiB,
over doc 191's 16 MB (the Stewards' match 15.59, the Warpacks' 14.31). Encoding the creatures' colour at quality 80
instead of 88 saves about a fifth of each (the maw 884 → 762 KB at 82, 655 at 78) — about 1.5 MiB, not enough, and the
legs and plates soften. The budget is re-set to **20 MB** for the reasons doc 191 gives (sheets load lazily when a kind
first shows, hashed files stay cached, the late kinds come out after minute 11 if at all) and kept as a cap; the full
detail stays.

## Tests
- `rts-art-sets.test.ts`: every new kind's sheets exist and parse (16 × 7, the four fliers with shadow sheets), the
  portrait sheet has all seventeen Swarm kinds.
- `rts-swarm-look.test.ts`: the five shots are brood effects and short; the burster's blast sounds where seen, the
  rest are silent; each armed newcomer uses one of them, the maw bites like the warrior.
