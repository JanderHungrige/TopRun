---
id: 244-rts-land-life
title: RTS Land Life - Swaying Plants, Insects, Birds and Small Animals That Get Out of the Way
edition: TopRun
depends_on: [224-rts-jungle-art, 242-rts-plant-life]
relates: [239-rts-camp-life, 235-rts-picture-quality]
source_files:
  - src/game/rts/critters.ts
  - src/data/rts/critters.ts
  - src/render/rts/critter-look.ts
  - src/render/rts/standins-tech.ts
  - src/game/rts/land-life.ts
  - src/render/rts/land-look.ts
  - src/scenes/rts/match-core.ts
  - src/scenes/rts/match-view.ts
routes: []
models: []
test_files:
  - tests/unit/rts-critters.test.ts
  - tests/unit/rts-land-look.test.ts
data_flow: greenfield
last_synced: 2026-12-30
status: in_progress
phase: 1
mdd_version: 11
tags: [rts, atmosphere, animals, insects, sway, ground-command]
path: RTS/Art/Life
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Land Life

## Purpose
Owner, 2026-12-30: *"Bewegung im Land. Fliegen, kleine Tiere."*

## Sway
Bushes and crowns lean with a slow wind that crosses the map in gusts: each picture is sheared about its foot by a few hundredths
(trees less than grass). Shadows stay still. Reduced pictures (doc 235) stand still.

## Small animals
Drawn in code, a few pixels each, never in the way and never a target:
- **Desert**: lizards that dart from stone to stone, beetles, a bird of prey's shadow circling high up, tumbleweed, dust devils,
  flies over wrecks.
- **Jungle**: butterflies, clouds of midges over the green and the water, fireflies in the shade, frogs at the banks, bright birds
  that burst out of the green when somebody comes through or something blows up, rings on the water.
They keep to ground the commander sees, run from units and shots, and come back when it is quiet. `critters.ts` moves them from
its own random numbers and only reads the match, so replays and saves are untouched. At most forty at a time near the view.

Birds have spread feathers and a fanned tail, butterflies two pairs of round wings, the tumbleweed is bent twigs: at this size the
outline is all there is, and plain triangles read as playing-card diamonds.

## Gas over the vents
The fuel vents' steam is soft puffs that rise, widen and drift (`drawSteam`); it was three hard-edged discs, which stood out on
the new ground.

## Checks
- `rts-critters.test.ts`: the cap, flight from a unit, birds up at a blast, nothing in the match changes.
- Frame time with 300 units on the jungle map stays within doc 121's 60 fps.
