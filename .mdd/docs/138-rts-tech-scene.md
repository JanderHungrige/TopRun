---
id: 138-rts-tech-scene
title: RTS Tech Scene - FUEL in the Top Bar, Vents and Pumps, Locked Buttons with What They Need, Research Buttons and Progress, Stand-Ins for the New Buildings and Units
edition: TopRun
depends_on: [134-rts-tech-tree, 132-rts-battle-marks]
relates: [127-rts-match-scene, 132-rts-battle-marks, 133-rts-fuel]
source_files:
  - src/scenes/rts/match-hud.ts
  - src/scenes/rts/match-panel.ts
  - src/scenes/rts/match-panel-tech.ts
  - src/scenes/rts/match-scene.ts
  - src/scenes/rts/match-place.ts
  - src/game/rts/match-intent.ts
  - src/render/rts/standins.ts
  - src/render/rts/standins-tech.ts
  - src/render/rts/match-fx.ts
  - src/scenes/rts/match-view.ts
  - src/i18n/ui-en-rts.ts
  - src/i18n/ui-de-rts.ts
routes: []
models: []
test_files:
  - tests/unit/rts-match-intent.test.ts
data_flow: writes-existing
last_synced: 2026-12-27
status: complete
phase: 1
mdd_version: 11
tags: [rts, scene, hud, research, tech-tree, standin-art, fuel, ground-command]
path: Game/RTS/TechScene
integration_contracts: []
satisfies_contracts: []
known_issues: []
---

# RTS Tech Scene

## Purpose
The controls and stand-ins for wave 4 on the iPad: see fuel, put pumps on vents, see what is locked and why, start
research and watch it, and tell the new units apart.

## Top bar
`MINERALS · FUEL · SUPPLY · POWER`, laid out by measured width (doc 132). Fuel in green.

## Buttons
- Prices on build, train and research buttons read `150` or `150 · 100` (minerals · fuel).
- A locked building or unit is a greyed button whose hint reads what it needs ("needs Lab"); pressing it says so.
- The BUILD menu: generator, quarters, pump, barracks, depot, armoury, lab, airfield, HQ (two rows).
- An armoury selected shows its four researches with their next level ("Infantry weapons 2"), a lab its two; a
  finished research disappears; while one runs the panel shows "Researching {name} {level} {pct}%" with a bar and a
  CANCEL button.
- The barracks shows rifleman and rocket trooper, the depot tank and artillery, the airfield gunship.

## Taps
- Placing a pump snaps the ghost onto the vent nearest the tap (within 3 cells); elsewhere it is red.
- Tapping an own finished pump with workers selected sends them to pump it; tapping a vent shows how much is left.

## Stand-ins
- Vent: a dark round mouth with a green-yellow haze; pump: a squat tank with a pipe and a beacon; tap: a fleshy
  bulb over the vent; armoury: a box with a crossed-barrels plate; lab: a box with a dish; airfield: a flat pad with
  an H.
- Rocket trooper: a figure with a tube on the shoulder; artillery: a long-barrelled box on tracks; gunship: a body
  with a rotor disc, drawn above its shadow; brute: a big armoured beetle; bombard: a beetle with a sac on its back.
- Gunship shots use the MG tracer, rockets a short smoke trail, artillery the cannon shell (craters).

## Messages
"Not enough fuel", "Needs {name}", "{research} {level} done".

## Test plan
- `tests/unit/rts-match-intent.test.ts`: tapping an own finished pump with engineers selected means gather at its
  vent; a vent under the tap is found and shown.
- In the browser: build a pump, pump fuel, build an armoury and a lab, research, train a rocket trooper, artillery
  and a gunship; see the hive's brutes and bombards.
