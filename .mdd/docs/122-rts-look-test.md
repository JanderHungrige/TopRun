---
id: 122-rts-look-test
title: RTS Look Test - A Dev-Only Scene With the Blender Art on the iPad, Touch Camera, Tanks That Drive, a 300-Tank Stress Test
edition: TopRun
depends_on: [121-rts-art-pipeline]
relates: [121-rts-art-pipeline]
source_files:
  - src/game/rts/view.ts
  - src/game/rts/facing.ts
  - src/game/rts/flow.ts
  - src/game/rts/look-sim.ts
  - src/game/rts/formation.ts
  - src/game/rts/tracks.ts
  - src/render/rts/ground-marks.ts
  - src/scenes/rts/look-test.ts
  - src/scenes/rts/look-test-view.ts
  - src/scenes/rts/touch-camera.ts
  - src/data/rts/look-test-map.ts
  - src/i18n/ui-en-rts.ts
  - src/i18n/ui-de-rts.ts
  - src/main.ts
  - src/i18n/ui-en-steppe.ts
  - src/i18n/ui-de-steppe.ts
routes: []
models: []
test_files:
  - tests/unit/rts-view.test.ts
  - tests/unit/rts-look-sim.test.ts
  - tests/unit/rts-formation.test.ts
  - tests/unit/rts-tracks-tint.test.ts
data_flow: greenfield
last_synced: 2026-12-27
status: complete
phase: 1
mdd_version: 11
tags: [rts, look-test, touch, camera, pathing, flow-field, performance, ipad, ground-command]
path: Game/RTS/LookTest
integration_contracts: []
satisfies_contracts: []
known_issues: []
security_read_sites: []
sister_projects: []
initiative: ground-command
wave: ground-command-wave-1
wave_status: active
---

# RTS Look Test

## Purpose
Owner (2026-12-27), choosing the plan: *"Welle 1 ist ein Look-Test: eine Einheit, ein Gebäude, ein Stück Wüste aus
Blender im Spiel auf dem iPad, dazu ein Test mit 300 Einheiten. Ihr gebt den Look frei, bevor es weitergeht."*

A **developer-only** scene that puts the Blender set of doc 121 into the running game, so the owner can judge the look
on the iPad and we can measure the frame rate before any game rule is written. It is not reachable in a production
build and adds nothing to the main bundle.

**Round 2** — owner after the first look (2026-12-27): *"Super. Auf dem Mac 60 fps. Die Einheiten vielleicht einen
Tick kleiner. Noch schieben sich die Einheiten ein bisschen. Tarnmuster (kann man im Spiel später selber auswählen).
Vielleicht 5 Wear-Stufen: neu, mittel, erfahren, veteran, heruntergekommen. Je nachdem wie lange sie schon draußen
sind / wie oft im Gefecht. Gerne auch Spuren im Untergrund, wo sie langfahren. Später auch Explosionskrater entstehen
lassen."* So the scene now shows smaller tanks (doc 121), parks them in formation instead of letting them shove,
leaves tread tracks in the sand, and lets the owner flip through camouflage schemes and the five wear levels.
Craters come with combat (wave 2) and use the same ground-marks layer.

## Opening it
- `npm run dev`, then `http://localhost:5173/?lab=rts` — or from the iPad over Wi-Fi:
  `npm run dev -- --host`, then `http://<the Mac's address>:5173/?lab=rts`.
- `src/main.ts`: only when `import.meta.env.DEV` and the page address has `lab=rts`, it loads
  `scenes/rts/look-test.ts` with a dynamic `import()` and opens it instead of the title. A production build drops the
  branch, the scene and the art.

## The scene
- **Map** (`data/rts/look-test-map.ts`): the 32 × 32-cell desert piece (`ground_desert`), the command HQ at cells
  (9, 15) (footprint about 4.4 × 3.5 cells), and the props: three rock groups, crates, drums, a sandbag wall, the burnt
  wreck, two fence pieces, the comms mast; each blocks the cells under it. Six light tanks wait south-east of the HQ,
  in wear levels New, Seasoned, Experienced, Veteran, Run-down and Experienced. **ALL TANKS** selects the six (again:
  none).
- **Camo and wear buttons** (bottom left): **CAMO: <scheme>** cycles every tank through the camouflage schemes of doc
  121 (desert, jungle, steppe, winter, urban, olive, sand); **STATE: <level>** moves the selected tanks to the next
  wear level (after Run-down: New again). A selected tank shows its wear level under its ring. The 300 stress tanks
  take the five levels in turn.
- **Drawing:** ground first, then every building, prop and tank sorted by its ground row (north first), so nearer
  things cover farther ones. A tank is its hull frame, then its turret frame, both anchored on the tank's ground
  point. Sprites outside the view are skipped. Selected tanks get a flat green ring on the ground under them.
- **Tread tracks** (`render/rts/ground-marks.ts`, `game/rts/tracks.ts`): a driving tank presses a print of each track
  into the sand every 0.14 cells (two prints, 0.3 cells left and right of its middle, turned with the hull). Prints
  go into a ground-marks layer drawn right after the ground: 8 × 8-cell tiles at 64 px a cell, foreshortened like the
  ground, made only where something drove. Prints build up where many tanks pass and fade away over about a minute
  (every 4 s the layer loses 6 % of its strength); a tile nobody drove on for five minutes is freed. Explosion craters
  and scorch marks (wave 2) are stamped into the same layer.
- **Directions:** a hull's frame is `dirIndex(hullAngle, 16)`, a turret's `dirIndex(turretAngle, 16)`; angles are
  radians, 0 = north (up the screen), clockwise.

## Camera and touch
| input | does |
|---|---|
| one finger / mouse drag (moved more than 10 px) | pans |
| two fingers | pinch zooms about their midpoint and pans with it |
| mouse wheel / trackpad pinch | zooms about the cursor |
| arrow keys / WASD, `1` / `2` | pan; zoom out / in |
| tap / click on a tank | selects it (tap again: deselects) |
| tap / click on the ground | the selected tanks drive there |
- Zoom 0.5 … 2 (1 = 64 logical px a cell). The camera is clamped so the map edge never leaves more than half a screen
  empty.
- Projection (pure, `game/rts/view.ts`): a world point (x east, y south, in cells) is at screen
  `((x − camX) × 64 × zoom + 640, (y − camY) × 64 × sin 40° × zoom + 360)`; `screenToWorld` is its inverse;
  `zoomAt` keeps the world point under the fingers in place.

## Movement (pure, `game/rts/`)
- **Flow field** (`flow.ts`): over the 32 × 32 grid, blocked cells are the HQ's footprint and the rocks; a
  breadth-first search from the goal cell (8 neighbours, no corner cutting) gives every open cell its distance and
  the direction to its best neighbour. A blocked or unreachable goal goes to the nearest open cell.
- **Formation** (`formation.ts`): a move order gives every tank of the group its own **parking slot**. Slots sit on
  a square lattice 1.3 cells apart around the goal (the light tank is about 1.15 × 0.75 cells, so parked tanks never
  touch); only lattice points in open cells inside the map that the group's flow field reaches count, and the group
  takes the ones nearest the goal. Each tank keeps its place in the group: its slot is the free one nearest to
  `goal + (its offset from the group's middle) × k`, where `k` shrinks a spread-out group to the slots' size; tanks
  far out pick first.
- **Tanks** (`look-sim.ts`): speed 1.8 cells/s, hull turn rate 3 rad/s, turret 4 rad/s. A moving tank steers along the
  group's flow field and, once within 2 cells of its slot (or in the goal's cell), straight at the slot; it turns its
  hull toward the way it is going and slows while it turns hard. It stops within 0.12 cells of its slot, or when it
  has not come closer to it for 1.5 s while within 2 cells (someone is in the way). Tanks push apart (radius 0.5
  cells: centres at least 1.0 apart) and out of blocked cells; a moving tank takes 80 % of the push when it meets a
  parked one, so parked tanks barely move. A moving tank's turret aims at its slot; a resting one sweeps slowly.
- The simulation runs at the game's fixed 60 Hz here (the real game will run its rules at 20 Hz, doc of wave 2).

## Stress test and meter
- **300** spawns 300 tanks on the west edge and sends them east as one group sharing one flow field (300 slots on the
  east side); when most have parked they are sent back, so they keep moving. Pressing it again removes them.
- The meter (top right) shows frames per second (averaged over half a second), the update and draw time in ms, and
  the number of tanks.
- **Goal:** 300 tanks at zoom 1 stay at 60 fps on a Mac and above 30 fps on the owner's iPad; the result goes into
  this doc's Known Issues if not.
- **Measured on the Mac (M1, 2026-12-27):** 306 tanks, all moving — update 0.4 ms a frame; drawing at zoom 1
  1.5 ms; the whole map at zoom 0.5 (all 612 tank sprites, the ground, the HQ and props) 9.1 ms. The iPad's number
  comes from the owner's look test. The owner confirmed 60 fps on the Mac (round 1); round 2 is measured again with
  tracks and tinted sprites.

## Business Rules
- Dev only: no save, no money, no route; nothing is stored.
- The scene's few labels go through `t()` with `rts.lab.*` keys (`ui-en-rts.ts`, `ui-de-rts.ts`, nested in the steppe
  tables because `ui-en.ts` is at its 300-line limit).
- All drawing in logical 1280 × 720 units.

## Data Flow
`?lab=rts` → `main.ts` (DEV) → `import('./scenes/rts/look-test')` → `loadLookTestArt()` (doc 121) →
`LookTestScene.update` runs `stepTanks` (pure) → `render` projects with `worldToScreen`, sorts, `sheet.draw`.

## Dependencies
Doc 121's sheets and loader. No new npm package.

## Known Issues

## Bugs
