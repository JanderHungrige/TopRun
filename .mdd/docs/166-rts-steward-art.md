---
id: 166-rts-steward-art
title: RTS Steward Art - The Stewards in Blender, the Glowing Ground, Beams, Shield Shimmer and Their Sounds
edition: TopRun
depends_on: [160-rts-stewards, 161-rts-shields, 162-rts-glow, 163-rts-rifts-renewal, 145-rts-art-sets, 151-rts-grounding]
relates: [159-rts-warpack-art, 150-rts-swarm-art, 121-rts-art-pipeline]
source_files:
  - tools/blender/rts/render.py
  - tools/blender/rts/kit/steward_figure.py
  - tools/blender/rts/kit/lumen.py
  - tools/blender/rts/assets/
  - src/assets/rts/steward/
  - src/data/rts/art.ts
  - src/render/rts/glow-layer.ts
  - src/render/rts/steward-fx.ts
  - src/render/rts/match-fx.ts
  - src/render/rts/building-look.ts
  - src/core/sfx-recipes-rts.ts
  - src/scenes/rts/match-events.ts
routes: []
models: []
test_files:
  - tests/unit/rts-art-sets.test.ts
  - tests/unit/rts-steward-sounds.test.ts
  - tests/unit/rts-building-look.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: planned
phase: 1
mdd_version: 11
tags: [rts, art, blender, stewards, glow, shields, sound, ground-command]
path: Game/RTS/Steward Art
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Steward Art

## Purpose
The Stewards rendered in Blender in the look of waves 6–8 (one light rig, shadows apart, doc 151), and the code-drawn
effects that make their mechanics readable: the glowing ground, beams and orbs, the shield shimmer, rifts and the
renewal gate's pods. Owner: *"violett-schwarz, Magenta"*.

## Look rules (report, Stardock's rules for alien units)
- **Hull:** near-black violet, glossy with a faint pearl sheen, worn only by hairline scratches (they are not "used
  future" like the commander); **one emission colour**, magenta, in thin veins, edges and the rings — never in the
  player's interface.
- **Shapes:** curves and sharp points; tall, narrow verticals; **a floating ring or orb over every unit** (the family
  mark, parts held apart by nothing); units hover, no feet — the opposite of the hunched Warpack trapezes and the
  compact human squads. Every unit must read as a black silhouette at game size.
- No Protoss gold and blue, no Necron green skeletons, no Covenant purple plasma armour, no Scrin tripods.

## Sheets (`src/assets/rts/steward/`)
- **Units, 16 directions:** gleaner (an orb with three hanging blades and a small ring; poses idle, move, work), lancer
  (a tall figure with a long lance-arm, ring over the head; idle, move, fire, down), seer (a figure with a big eye-disc
  and a ring of floating shards; idle, move, fire), caller (taller, two rings, a staff that opens rifts; idle, move,
  fire, call), skimmer (a crescent wing with an orb, `skimmer_shadow` apart like the kite), bulwark (a floating hull with
  a big shield disc and an orbiting ring; idle, move, fire).
- **Buildings, done and damaged** (sites *form*: they fade in from 30 % with a shimmer instead of a scaffold; burning
  becomes magenta sparks): beacon (a tall blade tower with a ring), chamber, spire (a thin needle with a floating
  ring), cradle, renewal gate (an arch with four pod niches, lit as the pods fill), rift (two curved blades round a
  swirl drawn in code).
- **Portraits** for the six units.
- Shadows rendered apart (doc 151); hovering units' shadows offset by their lift.

## Code-drawn effects
- **Glow layer** (`glow-layer.ts`): lit cells drawn under units as a magenta vein texture (a few tileable vein frames
  rendered in Blender, drawn with `lighter` at the cell's strength), dimmer where only explored, a slow pulse; scorched
  cells as dark burnt ground.
- **Beams:** a thin magenta line with a white core for 0.1 s; **orbs:** a glowing ball on a high arc taking 0.8 s.
- **Shield shimmer:** an ellipse of light round the bearer for 0.25 s on a `shield` event, a crack of light when it
  breaks; a violet shield bar over the health bar.
- **Rift:** a turning magenta swirl in the rift's frame, growing during its 3 s of opening; a flash at each `stepped`.
- **Renewal:** the gate's niches light one by one with its pods; a column of light on `renewed`.

- **The salt flat** (doc 165): on the salt pan a few large, pale, soft-edged ground patches over the middle ford,
  drawn in code under the props.

## Sounds (`sfx-recipes-rts.ts`, WebAudio)
`beam` (a short glassy zap, played only when seen and at most four times a second), `rift` (a rising glass chord),
`renewed` (a soft bell), `shieldBreak` (a high glass crack), `podsLost` (a falling chord). The Warpack and commander
sounds stay as they are.

## Budget
What one match loads (army + desert + one family) stays under 12 MB (doc 145); the Steward set aims at 3 MB.

## Test plan
- Every Steward unit and building kind has a sheet with its poses and shadows apart (art-sets test).
- Steward sites fade in without a scaffold and burn with sparks (building-look test).
- `soundOf` maps `rift`, `renewed`, `podsLost` and shield breaks; the beam sound is throttled.
- Per-match budget under 12 MB.
