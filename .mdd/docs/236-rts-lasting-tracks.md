---
id: 236-rts-lasting-tracks
title: RTS Lasting Tracks - Treads, Wheels, Boots and Claws, and Ways Worn into the Ground
edition: TopRun
depends_on: [122-rts-look-test, 151-rts-grounding]
relates: [145-rts-art-pipeline, 235-rts-picture-quality]
source_files:
  - src/data/rts/gaits.ts
  - src/game/rts/tracks.ts
  - src/game/rts/ground-wear.ts
  - src/render/rts/mark-stamps.ts
  - src/render/rts/ground-marks.ts
  - src/scenes/rts/match-core.ts
  - src/scenes/rts/match-session.ts
routes: []
models: []
test_files:
  - tests/unit/rts-gaits.test.ts
  - tests/unit/rts-tracks-tint.test.ts
data_flow: greenfield
last_synced: 2026-12-30
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, tracks, ground, atmosphere, ground-command]
path: RTS/Art/Tracks
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Lasting Tracks

## Purpose
Owner, 2026-12-30: *"Spuren müssen länger bleiben"*, and footprints, wheel ruts and trodden paths should bring the camp to
life. Until now only the light tank left tracks, and half of their strength was gone after 45 seconds.

## Who leaves what
`data/rts/gaits.ts` gives every unit kind a gait; one that flies leaves nothing, nor do the Stewards, who float.

| Gait | Who | Mark |
|---|---|---|
| tread | tank, crawler, flak tank, carrier, minelayer | two bands of cleats |
| wheel | buggy, ambulance, artillery, the Warpacks' vehicles | two thin ruts |
| boot | all infantry, each figure of a squad its own line | pairs of soles, left and right by turns |
| claw | the Swarm | three short scratches |
| stomp | Stomper, the Warpacks' walker, the Swarm's giants | one deep print, left and right by turns |

- A mark is pressed every few tenths of a cell travelled (`Gait.step`).
- Enemy units leave marks only where the player sees them: tracks must not tell what the fog hides.
- Looks only: nothing here touches the simulation or a replay.

## How long they stay
- Half of a mark is gone after about six minutes (before: 45 s). Craters and scorch are pressed in darker and outlast them.
- **Ways wear in.** `GroundWear` counts passes on a grid of half cells. The more a spot is walked, the fainter each new
  print, down to a hundredth: all of them together stay below half of a single print's paint many times over. (Until
  2026-12-31 a worn spot still took a sixth of every print, and on a mining route that added up to hard, nearly black
  lines: the owner's *"schwarzer Strich"* on the first desert map.) Instead soft packed earth grows under it, only a
  little darker than the ground (`WorldLook.way`). Worn ways fade three times slower than single prints.
- Reduced pictures (doc 235) keep the layer at half its size.

## The tiles' edges (2026-12-31)
The marks' tiles are drawn edge to edge on whole device pixels (`onPixel`), so their smooth scaling no longer lets a hairline of
bare ground through between two.
