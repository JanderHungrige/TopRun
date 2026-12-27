---
id: 142-rts-minimap
title: RTS Minimap - The Map, the Fog, Both Sides and the Camera in a Corner; Tap to Look, Right-Click to Send
edition: TopRun
depends_on: [139-rts-fog, 127-rts-match-scene]
relates: [139-rts-fog, 143-rts-control]
source_files:
  - src/game/rts/minimap.ts
  - src/render/rts/minimap.ts
  - src/scenes/rts/match-scene.ts
  - src/scenes/rts/match-events.ts
  - src/scenes/rts/touch-camera.ts
routes: []
models: []
test_files:
  - tests/unit/rts-minimap.test.ts
data_flow: writes-existing
last_synced: 2026-12-27
status: complete
phase: 1
mdd_version: 11
tags: [rts, minimap, scene, hud, fog-of-war, ground-command]
path: Game/RTS/Minimap
integration_contracts: []
satisfies_contracts: []
known_issues: []
---

# RTS Minimap

## Purpose
"Fog of war and a minimap" (initiative, wave 5). A 64 × 64 map is about four screens wide; the minimap shows where
things are, what is explored, and lets the player jump there with one tap — on the iPad the quickest way about.

## Layout
- Top right, under the MENU and ARMY buttons: 168 × 168 logical px at (1104, 56), a dark frame. North is up, the map
  square (the angled view's depth is not shown).

## What it shows
- Ground, rocks; mineral patches (cyan dots) and fuel vents (green), where explored.
- Own buildings (green squares) and units (light green dots); enemy buildings as remembered (red squares); enemy
  units only where seen now (red dots).
- Fog: never seen black, explored dimmed.
- The camera's view as a white frame (the ground the screen shows).
- Alerts: a red ring that pulses for 3 seconds where the commander was attacked.

## Using it
- A tap or a drag on it moves the camera there (the view's middle follows the finger).
- A right click on it sends the selected units there (an attack-move in ATTACK mode); on touch the minimap only moves
  the camera.

## Pure helpers (`src/game/rts/minimap.ts`)
`MINIMAP` (the rectangle), `minimapToWorld`, `worldToMinimap`, `inMinimap`, and `viewOf(cam)` — the world rectangle
the screen shows.

## Test plan (`tests/unit/rts-minimap.test.ts`)
- The minimap's corners map to the map's corners and back.
- The view rectangle is centred on the camera and shrinks as the camera zooms in.
- A point outside the minimap is not in it.
