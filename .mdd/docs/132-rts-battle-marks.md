---
id: 132-rts-battle-marks
title: RTS Battle Marks and Defence Controls - Craters, Scorch, Wear from Age and Battle, DEFEND Menu, Line Placement, Bunker and Repair Taps, Stand-Ins
edition: TopRun
depends_on: [129-rts-defences, 127-rts-match-scene]
relates: [127-rts-match-scene, 129-rts-defences, 121-rts-art-pipeline]
source_files:
  - src/render/rts/ground-marks.ts
  - src/render/rts/standins.ts
  - src/render/rts/standins-defence.ts
  - src/scenes/rts/match-scene.ts
  - src/scenes/rts/match-place.ts
  - src/scenes/rts/match-panel.ts
  - src/scenes/rts/match-view.ts
  - src/scenes/rts/match-hud.ts
  - src/game/rts/match-intent.ts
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
tags: [rts, scene, craters, scorch, wear, defences, placement, bunker, repair, standin-art, ground-command]
path: Game/RTS/BattleMarks
integration_contracts: []
satisfies_contracts: []
known_issues: []
---

# RTS Battle Marks and Defence Controls

## Purpose
What the owner asked for after the look test, now in play: *"Später auch Explosionskrater entstehen lassen"* and wear
*"je nachdem wie lange sie schon draußen sind / wie oft im Gefecht"*. And the controls for doc 129's defences on the
iPad.

## Marks on the ground
- A cannon shell (tank, tower) leaves a small crater where it lands; a building that dies leaves a burnt patch the
  size of its footprint. Both are stamped into the ground-mark tiles with the tread tracks (doc 122) and fade with
  them; they are stamped darker (crater middle 0.7, scorch 0.75 against a print's 0.15), so they last about twice
  as long under the same fade.
- Wear (doc 121): a tank's wear level grows with the shots it fired and the minutes it has lived:
  `floor((shots + minutes × 2) / 15)`, at most run-down.

## Controls
- An engineer's panel: `ATTACK`, `STOP`, `BUILD` (generator, quarters, barracks, depot, HQ), `DEFEND` (fence, wall,
  sandbags, trench, MG nest, bunker, cannon tower, flak) — two rows when there are more than five buttons.
- Placing a line: tap the start (one cell lights), tap the end (the line lights, green where it can stand, with its
  price), tap the line to build, tap elsewhere for a new end, `CANCEL` stops.
- Tapping an own damaged building with engineers selected repairs it; an unfinished one is built on (as before).
- Tapping an own bunker with riflemen or engineers selected sends them in; a bunker selected shows who is inside
  and `LEAVE`.
- Top bar: minerals, `SUPPLY used/cap`, `POWER drawn/made`.

## Stand-ins
- Fence: posts with wire; wall: a grey block; sandbags: a row of tan bags; trench: a dark cut in the ground; MG
  nest: a sandbag ring with a gun; bunker: a low concrete block with a slit; cannon tower: a block with a turning
  barrel; flak: a block with two barrels pointing up; quarters: a long hut. Towers turn to their target.
- Glider: a winged beetle drawn a cell above its shadow.

## Test plan
- `tests/unit/rts-match-intent.test.ts`: with engineers selected a tap on a damaged own building means repair, on an
  own bunker with riflemen selected means enter; a glider is picked at its drawn height.
- In the browser: build a wall line, a tower and a bunker, man it, repair, see craters and scorch marks, survive a
  wave with gliders.
