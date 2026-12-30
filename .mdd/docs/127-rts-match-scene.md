---
id: 127-rts-match-scene
title: RTS Match Scene - The Playable Dev Match on the iPad, Select, Command, Build and Train, Stand-In Art, Win and Loss
edition: TopRun
depends_on: [124-rts-combat, 122-rts-look-test]
relates: [123-rts-match-core, 125-rts-hive-ai, 122-rts-look-test]
source_files:
  - src/scenes/rts/match-scene.ts
  - src/scenes/rts/match-view.ts
  - src/scenes/rts/match-hud.ts
  - src/scenes/rts/match-panel.ts
  - src/scenes/rts/touch-camera.ts
  - src/game/rts/match-intent.ts
  - src/render/rts/standins.ts
  - src/render/rts/match-fx.ts
  - src/i18n/ui-en-rts.ts
  - src/i18n/ui-de-rts.ts
  - src/main.ts
routes: []
models: []
test_files:
  - tests/unit/rts-match-intent.test.ts
  - tests/unit/rts-match-core.test.ts
data_flow: greenfield
last_synced: 2026-12-31
status: complete
phase: 1
mdd_version: 11
tags: [rts, scene, touch, selection, box-select, hud, standin-art, ipad, ground-command]
path: Game/RTS/MatchScene
integration_contracts: []
satisfies_contracts: []
known_issues: []
---

# RTS Match Scene

## Purpose
The first playable Ground Command match: one desert map against the hive (docs 123–125), on the iPad over Wi-Fi and in
the browser. Dev only (`?lab=rts-match`) until the campaign goes live (wave 11). The owner wants the game's mechanics
and balance first and the looks later, so units and buildings without Blender art are clear stand-ins drawn in code;
the light tank, the HQ, the desert, rocks and tread tracks come from wave 1.

## Screen
- **Top bar:** minerals, power `used/cap`, the match clock, `ARMY` (selects every own fighter, so the whole army goes
  out with one tap on the iPad), a restart button.
- **Start:** the five engineers start mining by themselves, so the first minute is not spent on chores; the camera
  shows the HQ and its minerals.
- **World:** the desert (wave 1's ground piece, laid 2 × 2), rocks (wave 1's props), mineral patches (cyan crystals
  that shrink as they are mined), buildings, units, tread tracks, shots and deaths. Things nearer the bottom cover
  things behind them, as in the look test.
- **Bottom panel** (when something is selected): what is selected (kind and count, hit points), and big buttons for
  what it can do:
  - army: `ATTACK` (the next tap is an attack-move), `STOP`;
  - engineers: also `BUILD` → generator, barracks, depot, HQ with their prices;
  - a building: its units with prices, the queue with progress, `CANCEL`.
- **Messages** in the middle of the screen for a few seconds: not enough minerals, power short ("build a generator"),
  cannot build there, the base is under attack.
- **The end:** VICTORY or DEFEAT with the match time and units trained and lost, and AGAIN.

## Hands
| Gesture | Effect |
|---------|--------|
| tap own unit or building | select it |
| tap enemy (nothing own selected) | show it (no orders, its production stays hidden) |
| double tap own unit | select every unit of that kind on screen |
| long press, then drag (mouse: shift + drag) | box: select own units in it (buildings only if no units) |
| tap ground (units selected) | move; after `ATTACK`: attack-move |
| tap enemy (units selected) | attack it |
| tap mineral patch | workers mine it, others move there |
| tap own unfinished building (engineers selected) | go on building it |
| tap ground or patch (a building selected) | rally point |
| right click (mouse) | the order only, never a selection; on the ground a plain move |
| one finger drag, two fingers, pinch, wheel | camera, as in the look test |
| keys: arrows or WASD, 1 / 2, Esc | pan, zoom out / in, cancel the mode or deselect |

Placing a building: after choosing it, a tap shows its outline on the ground (green when it can stand there, red
when not); a tap inside the outline places it, a tap elsewhere moves the outline, `CANCEL` stops.

`src/game/rts/match-intent.ts` is the pure part: what a tap means (`intentAt`: which unit, building, patch or ground
is under a world point), what a box selects, and which order follows from a tap with this selection.

## Stand-in art (`src/render/rts/standins.ts`, `match-fx.ts`)
- Buildings: an angled box over the footprint in the side's colour (commander: olive grey; hive: purple-brown, a
  dome) with a sign of what it is (a generator's glowing core, a barracks door, a depot's wide gate, a nest's glow);
  scaffolding and a progress bar while it is built. A finished HQ uses its Blender sprite.
- Engineers, riflemen: small figures (engineer yellow helmet, rifleman olive with a rifle); drones, warriors,
  spitters: beetles of growing size (the spitter with a green sac). They face where they move.
- The light tank uses its Blender sprites in desert camo, its wear level from its experience (doc 121).
- Health bars on damaged or selected things; selection rings in green (red on an enemy); an order leaves a short
  ring where it was given (green: move, red: attack).
- Shots: rifle tracers, tank muzzle flash and shell trail, green acid blobs, melee sparks; deaths: a puff or a small
  explosion.

## Test plan
- `tests/unit/rts-match-intent.test.ts`: a tap on a unit, a building, a patch and on the ground resolves to that; a box
  selects own units only, and own buildings when it holds no units; with workers selected a tap on a patch means
  gather, on an own site resume, on an enemy attack; with a building selected a tap means rally.
- `tests/unit/rts-match-core.test.ts`: every tick starts with no events, so the scene shows each shot and death once.
- In the browser (Mac and iPad): play a match to the end — mine, build a generator, barracks and depot, train, fight
  off the first wave, destroy the hive; frame rate stays near 60 with 150 units.

## Measured (2026-12-27, Mac, dev server)
- Every hand checked in the browser with real pointer events: select, double tap, box (shift + drag), a quick drag
  pans, `ARMY` → `ATTACK` → ground is an attack-move, a right click a plain move, `BUILD` → generator → tap → tap
  inside places the site and the engineer walks there, the HQ trains, `AGAIN` starts a fresh match. Texts in English
  and German.
- With the steady bot (doc 126) steering the player's side the match ran to VICTORY at 7:50 (50 trained, 21 lost).
- In the biggest fight (about 70 units on screen): drawing 0.35 ms a frame, the match 0.07 ms a frame.

## Since then
- 2026-12-31: The view may go a little way beyond the map's edge, into its rim (doc 254); the goals fold away (doc
  257).
