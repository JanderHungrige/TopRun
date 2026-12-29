---
id: 207-rts-steward-art-2
title: RTS Stewards II Art - Eleven Beings in Blender, Portraits, the Weave and the Veil, and the New Beams
edition: TopRun
depends_on: [166-rts-steward-art, 202-rts-warpack-art-2, 204-rts-steward-chamber-2, 205-rts-steward-cradle-2]
relates: [151-rts-grounding]
source_files:
  - tools/blender/rts/assets/duelist.py
  - tools/blender/rts/assets/glint.py
  - tools/blender/rts/assets/piercer.py
  - tools/blender/rts/assets/binder.py
  - tools/blender/rts/assets/weaver.py
  - tools/blender/rts/assets/shroud.py
  - tools/blender/rts/assets/glimmer.py
  - tools/blender/rts/assets/dart.py
  - tools/blender/rts/assets/ferry.py
  - tools/blender/rts/assets/sail.py
  - tools/blender/rts/assets/luminary.py
  - tools/blender/rts/assets/portraits_steward.py
  - tools/blender/rts/render.py
  - src/data/rts/art.ts
  - src/render/rts/beam-fx.ts
  - src/render/rts/match-fx.ts
  - src/render/rts/weave-look.ts
  - src/render/rts/art-pose.ts
  - src/render/rts/standins-bodies.ts
  - src/scenes/rts/match-view.ts
  - src/scenes/rts/match-events.ts
routes: []
models: []
test_files:
  - tests/unit/rts-art-sets.test.ts
  - tests/unit/rts-steward-look.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, blender, stewards, sprites, portraits, effects, sound, ground-command]
path: Game/RTS/Art/StewardsTwo
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Stewards II — Art

## Purpose
The eleven new Steward beings at full detail (*"Gleich voller Detailgrad"*) in the family's look (doc 166): tall,
slender, glossy violet-black with magenta veins, curves and sharp points, a floating ring or orb over each — Blender
models on the Steward kit, 16 directions, 96 px a cell, portraits, shots and sounds. Original designs only.

## The models
- **Duelist**: slimmer than the lancer, leaning forward 12°, a glowing crescent blade (with a bright core edge) along
  each forearm; act0/act1 two slashes.
- **Glint**: a crown of six short prongs round its head, each tipped with light and its own flash; act0 the crown
  flares, act1 fires with the head pitched up 28°.
- **Piercer**: stacked shoulder plates and a long lance-emitter wound with coils; act0 kneels, act1 the recoil.
- **Binder**: two long hands with glowing cuffs and fingers; act0/act1 the hands wind the beam.
- **Weaver**: two raised arms of very long fingers trailing threads of light, a wide loom-ring round its middle;
  act0/act1 spinning — shown whenever it stands (`art-pose.ts` loops it as the drummer's beat).
- **Shroud**: a cloak of dark light down to the ground with nine folds laid against it and a glowing hem, a hood with
  two magenta eyes, a dim ring; it barely moves (the folds ripple).
- **Glimmer**: a single eye (iris and pupil looking forward and down) in a girdle of six floating shards; it flies
  (shadow sheet).
- **Dart**: a narrow knife-shaped body with swept vanes edged in light and twin emitters at the nose; banks as it
  turns; it flies (shadow sheet).
- **Ferry**: a wide flat body, two great crescent wings folded down round a ring of light under it (the hold); the
  wings fold further on act; it flies (shadow sheet).
- **Sail**: a broad dark-glass sail with five glowing ribs, laid flat enough to read from above, a slim body hanging
  under it and the beam's emitter at the bottom; it flies (shadow sheet).
- **Luminary**: a towering being in a long robe with glowing veins, a crown of three rings, an orb in each raised hand
  and three orbs circling it; the tallest of the family.

All eleven are in `render.py`'s `steward` set and the portrait sheet (`portraits_steward.py`, seventeen kinds). Their
stand-in bodies (`standins-bodies.ts`) carry each kind's colour for the moment before the sheets load.

## In code (`weave-look.ts`, drawn on the ground before the unit, from `match-view.ts`)
- **The weave**: a faint dashed ring of the weave's reach, and swaying threads of light from the weaver's hands to up
  to five own units within reach whose shields are not whole (hidden ones left out: a thread must not give them
  away).
- **The veil**: a slowly turning ring of violet dashes at the veil's reach under a shroud, with a haze inside.

## Shots and sounds (`beam-fx.ts`, dispatched from `match-fx.ts`)
- `blade` — two quick magenta arcs at the target (0.18 s); silent like melee.
- `lance` — a thick white-magenta beam held a moment (0.35 s); sounds as the Stewards' `beam`.
- `bind` — a wavy magenta line that winds round the target (0.4 s); silent.
- `sear` — a wide beam from the sail down to the ground with a glow at the end (0.3 s); sounds as `beam`.
- `chain` — a jagged beam from the luminary or the last target to the next (0.25 s); sounds as `beam`, once a jump.
No new sound recipes: the beam's hum already reads as the Stewards'.

## Tests
- `rts-art-sets.test.ts`: every new kind's sheets exist and parse (figures 16 × 7, fliers with shadow sheets), the
  portrait sheet has all seventeen Steward kinds.
- `rts-steward-look.test.ts`: the five shots are beam effects and short; the heavy beams sound where seen, `blade`
  and `bind` are silent; a standing weaver spins (act0/act1) while a standing lancer stands.
