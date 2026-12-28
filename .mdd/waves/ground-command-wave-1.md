---
id: ground-command-wave-1
title: "Wave 1: The look test - Blender renders in the game, on the iPad"
initiative: ground-command
initiative_version: 3
status: complete
depends_on: none
demo_state: "On the iPad (dev server over Wi-Fi) a look-test scene shows a piece of desert rendered in Blender with a command HQ and a worn light tank in the angled view; pinch zooms, two fingers pan, tap the tank and tap the ground to drive it (hull turning through 16 directions, turret aiming); a button sends 300 tanks across the map and it stays smooth. The owner approves the look."
created: 2026-12-27
hash: 2cc9bb9e
---

# Wave 1: The look test - Blender renders in the game, on the iPad

## Demo-State
On the iPad (dev server over Wi-Fi) a look-test scene shows a piece of desert rendered in Blender with a command HQ
and a worn light tank in the angled view; pinch zooms, two fingers pan, tap the tank and tap the ground to drive it
(hull turning through 16 directions, turret aiming); a button sends 300 tanks across the map and it stays smooth. The
owner approves the look.
*(This wave is not complete until this can be manually demonstrated.)*

## Features
| # | Feature | Doc | Status | Depends on |
|---|---------|-----|--------|------------|
| 1 | rts-art-pipeline (headless Blender scripts: a worn military material kit, the angled orthographic camera and fixed sun, renders in 16 directions with baked shadows, atlas packing to WebP with a JSON manifest; the look-test set: a light tank (hull and turret), a command HQ, a desert ground piece and props; CLAUDE.md's new art exception) | 121-rts-art-pipeline | complete | — |
| 2 | rts-look-test (a dev-only scene: the desert piece, the HQ, props and tanks drawn back to front; touch and mouse camera; tap to select, tap to drive; hull turns through 16 directions, turret aims; a 300-tank stress button with grid flow-field pathing; a frame-rate meter; a dev server the iPad reaches over Wi-Fi) | 122-rts-look-test | complete | rts-art-pipeline |

## Open Research (answered)
- Camera pitch: 40° (50° showed mostly roofs); a cell is 64 × 41 logical px at zoom 1.
- Render engine: Cycles with denoising on the Mac's GPU (M1): about 4 minutes a wear level for the light tank's
  hull and turret with masks, under a minute for the HQ, the props or the ground.
- Download size: under 5 MB for the whole set after round 2 (five wear levels and camo masks).

## Result
Owner, round 1: *"Super. Auf dem Mac 60 fps."* Round 2 (smaller tanks, formation, tracks, camo, wear) done; then
*"Das Wichtigste ist ja erstmal das Grundspiel … Optik machen wir später"* — the look stands as the baseline and
wave 2 builds a playable match.
