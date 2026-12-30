---
id: 249-rts-building-sites
title: RTS Building Sites - Scaffolding, a Steel Frame and a Crane Instead of a Blue Shadow
edition: TopRun
depends_on: [145-rts-art-sets, 237-rts-living-buildings]
relates: [151-rts-grounding, 159-rts-warpack-art]
source_files:
  - tools/blender/rts/assets/site.py
  - src/game/rts/site-stage.ts
  - src/render/rts/site-look.ts
  - src/render/rts/site-crane.ts
  - src/render/rts/site-fx.ts
  - src/data/rts/site-art.ts
  - src/render/rts/draw-building.ts
  - src/assets/rts/army/site.json
routes: []
models: []
test_files:
  - tests/unit/rts-site-stage.test.ts
data_flow: reads-existing
last_synced: 2026-12-31
status: complete
phase: all
mdd_version: 11
tags: [rts, art, blender, buildings, construction, animation, ground-command]
path: RTS/Match/Buildings
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
sister_projects: []
---

# RTS Building Sites

## Purpose
Owner, 2026-12-30: *"Schönere Bau-Animationen."* A building used to fill up as a blue drawing behind yellow lines. Now it is
built.

## The stages (`siteStage`, pure, by progress)
1. **Ground** (from the start): dug earth and a slab with pegs and rope, timber, steel and sacks laid ready, dust.
2. **Frame** (5–60 %): the building's own outline as a steel frame grows storey by storey, a scaffold tier round it
   for each.
3. **Walls** (25–100 %): the finished building closes in behind the scaffold from the ground up, bay by bay, not along one
   straight line. A welder's light flickers where the walls grow and sparks fall from it.
4. **Done:** the scaffold drops away in a cloud of dust and the building stands there.

A crane swings steel from the pile to the building at the commander's big sites (3 × 3). Crane, welding and dust only move while
somebody builds; a site left alone stands still. Low works (MG nest, bunker, flak, camo net) get no scaffold: they rise out of dug
earth and dust. Lines (fence, wall, sandbags) rise from the ground instead of fading in; a trench is dug, so it still fades in, in dust.

The Warpacks hammer theirs up the same way without a crane; the Swarm's growth and the Stewards' forming of light keep their
own looks (docs 150, 166). The bar under the site stays. A hammer pulses over an own site nobody works on (doc 251).

## The pictures
`site` (one sheet from Blender): the ground for 2 × 2 and 3 × 3, a scaffold tier's back and front for each and the crane's
mast; `site_crane`: its arm in 25 steps of 3° and the steel that hangs on it. The steel frame is made from the building's own picture in code.

## Test plan
- `rts-site-stage.test.ts`: each stage's share by progress, tiers by the building's height, which kinds get a scaffold and a
  crane, bays never shrink as it grows.
- In the browser: barracks, HQ, generator, MG nest and a wall at five stages, an idle site, the finish.
