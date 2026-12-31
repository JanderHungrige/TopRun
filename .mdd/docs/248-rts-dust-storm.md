---
id: 248-rts-dust-storm
title: RTS Dust Storm - a Button That Lets the Weather Wipe the Ground Clean
edition: TopRun
depends_on: [236-rts-lasting-tracks, 143-rts-control]
relates: [233-rts-battlefield-sound, 239-rts-camp-life]
source_files:
  - src/game/rts/ground-storm.ts
  - src/render/rts/storm-look.ts
  - src/render/rts/ground-marks.ts
  - src/scenes/rts/match-hud.ts
  - src/scenes/rts/match-core.ts
  - src/scenes/rts/match-weather.ts
  - src/render/rts/storm-bits.ts
  - src/render/rts/gust-sign.ts
  - src/game/rts/ground-wear.ts
  - src/core/sfx-field.ts
routes: []
models: []
test_files:
  - tests/unit/rts-ground-storm.test.ts
data_flow: reads-existing
last_synced: 2026-12-31
status: complete
phase: all
mdd_version: 11
tags: [rts, weather, sandstorm, rain, tracks, atmosphere, ground-command]
path: RTS/Match/Weather
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
sister_projects: []
---

# RTS Dust Storm

## Purpose
Owner, 2026-12-30: *"Button für Sandsturm. Dauert 5 sec, danach alle Spuren weg."* Tracks last for many minutes since doc
236; whoever wants a clean desert again gets one.

## What happens
- A small button with a gust of wind left of ARMY starts it. It lasts `STORM_TIME` = 5 seconds of match time and cannot be
  started twice at once; an open menu holds it like everything else.
- **Steppe** (doc 266): a wall of dust and torn grass, its own word in the news line; button, wall, particles and words come from one table a world.
- **Desert:** a sandstorm from the west: a wall of dust rolls in, sheets of sand race over the ground, the light turns
  ochre, then it thins out. **Jungle:** a cloudburst that washes the ground, with rain, splashes and a grey light. Worlds
  never mix.
- The tracks sink under it from the first second on; when it is over every mark is gone: tracks, trodden ways, craters
  and scorch. New ones begin at once.
- The HUD, the panel and the minimap stay clear above it, and the units stay visible at its thickest.
- It is weather to look at: nobody sees less, drives slower or takes harm, and nothing of it reaches the simulation or a
  saved mission.

## Test plan
- `rts-ground-storm.test.ts`: five seconds, no second one meanwhile, the marks' strength falls from one to nothing and they
  are cleared exactly once at the end, how thick it is over time.
- In the browser: before, at its thickest and after it, desert and jungle; frame rate.
