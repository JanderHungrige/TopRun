---
id: 143-rts-control
title: RTS Control - Control Groups, Hotkeys on Every Panel Button, Arrow Keys, the MENU and the Difficulty Chooser
edition: TopRun
depends_on: [127-rts-match-scene, 141-rts-difficulty, 142-rts-minimap]
relates: [142-rts-minimap, 141-rts-difficulty, 178-rts-touch-radial]
source_files:
  - src/game/rts/control-groups.ts
  - src/scenes/rts/match-keys.ts
  - src/scenes/rts/match-menu.ts
  - src/scenes/rts/match-groups.ts
  - src/scenes/rts/match-scene.ts
  - src/scenes/rts/match-session.ts
  - src/scenes/rts/match-commands.ts
  - src/scenes/rts/match-panel.ts
  - src/scenes/rts/match-hud.ts
  - src/scenes/rts/touch-camera.ts
  - src/i18n/ui-en-rts.ts
  - src/i18n/ui-de-rts.ts
routes: []
models: []
test_files:
  - tests/unit/rts-control-groups.test.ts
data_flow: writes-existing
last_synced: 2026-12-31
status: complete
phase: 1
mdd_version: 11
tags: [rts, control-groups, hotkeys, keyboard, touch, menu, difficulty, ground-command]
path: Game/RTS/Control
integration_contracts: []
satisfies_contracts: []
known_issues: []
---

# RTS Control

## Purpose
"Control groups and hotkeys" (initiative, wave 5), and the difficulty chosen at the start and changed in the menu
(initiative decisions). Touch first: everything a key does has a button too.

## Control groups
- Nine groups. Keys: **1–9** select a group; **Ctrl+digit** (or **⌘+digit**) stores the selection in it; **Shift+digit**
  adds the selection to it; the same digit twice within 0.4 s moves the camera to the group. **0** selects the whole
  army (like ARMY).
- Touch: a strip of five group buttons at the top left under the bar. Tap selects the group, a second tap within 0.4 s
  moves the camera there, a **long press stores** the selection. An empty slot says so; a filled one shows its count.
- Groups hold own units only and forget the fallen; a unit can be in several groups.

## Hotkeys
- The panel's buttons have hotkeys by place: **Q W E R T** for the first row, **A S D F G** for the second; each button
  shows its letter in a corner. So the same key does the same place in every menu.
- **Arrow keys** pan, **−** and **=** zoom, **Space** jumps to the last alert, **Escape** steps back (placing → menu →
  selection), and with nothing to step back from opens the MENU; **P** opens and closes it.
- WASD no longer pans in the match (A, S and D are hotkeys there).

## Touch radial
A long press on the open field (released without moving) opens a ring of five big orders — attack, move, retreat,
stop, the whole army — while time runs at a quarter; Escape closes it first (doc 178). A long press that moves on still
draws a selection box.

## The MENU and the difficulty
- The top bar's RESTART becomes **MENU**. It pauses the match and offers the four difficulties (the current one
  marked, a change applies at once), RESUME and RESTART.
- Before a match starts the player picks **Easy, Normal, Hard or Brutal** (one line each on what it means); RESTART
  goes back to this choice. The last choice is kept while the game runs.
- The top bar shows the difficulty beside the clock.

## Test plan (`tests/unit/rts-control-groups.test.ts`)
- Storing, adding to and selecting a group; the fallen and enemy units drop out.
- The hotkey of a panel button by its place: 0 → Q, 4 → T, 5 → A, 9 → G, none past ten.
- The group's middle for the camera jump.

## Since then
- 2026-12-31: Groups can be stored and called by a tap on their slots (doc 257); a production building has a rally
  point (doc 258).
