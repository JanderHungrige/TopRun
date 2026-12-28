---
id: 178-rts-touch-radial
title: RTS Touch Radial - A Long Press Opens a Big Ring of Orders While Time Slows
edition: TopRun
depends_on: [143-rts-control, 176-rts-mission-scene]
relates: [177-rts-command-map, 143-rts-control]
source_files:
  - src/game/rts/radial.ts
  - src/scenes/rts/match-radial.ts
  - src/scenes/rts/match-core.ts
  - src/i18n/ui-en-rts.ts
  - src/i18n/ui-de-rts.ts
routes: []
models: []
test_files:
  - tests/unit/rts-radial.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: complete
phase: 1
mdd_version: 11
tags: [rts, touch, ipad, radial-menu, orders, children, ground-command]
path: RTS/Control/Touch Radial
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Touch Radial

## Purpose
On the iPad the match is played with taps (doc 143): a tap selects, a tap on the ground sends the selection, a long
press and a drag draws a box, the ARMY button takes every fighter. Children find the plain tap hard to aim and have no
right click for an attack-move. A long press on the field now opens a big ring of orders around the finger, and time
runs at a quarter while it is open, so there is time to choose.

## The ring
A long press (0.35 s, the finger not moved — the same long press that starts a box when the finger moves on) on the
open field opens the ring when it is released. Not on the panel, the minimap, the HUD buttons or the control groups;
not while a building is being placed or an attack / flare target is being picked (those keep their tap).

Five wedges around a centre, clockwise from the top, each 72° and 104 px deep (46 → 150 px from the centre), with a
sign (a crosshair, a chevron, the HQ's roof, a square, a rank badge) and a big label in the order's colour (two words
on two lines):

| Wedge | Order (to the press point) |
|---|---|
| ATTACK | attack-move there |
| MOVE | move there |
| RETREAT | move back in front of the own HQ |
| STOP | stop |
| WHOLE ARMY | every fighter (`armyIds`) is selected and attack-moves there |

The first four act on the own units in the selection; with none selected they act on the whole army, like the ARMY
button. The ring's centre is a cancel button (an ×). A tap anywhere else closes it without an order; Escape and the
MENU close it too. The press point is marked; the ring is moved inward when the press was near an edge (its centre
stays between x 160–1120 and y 210–460) so every wedge stays on screen, below the top bar and above the panel.

**Slow time.** While the ring is open the match runs at a quarter of its speed ("Slow motion" above the ring). An order
is issued through `order()` like any other (logged in a mission, doc 176) and pinged on the ground.

## Pure parts (`src/game/rts/radial.ts`)
- `RADIAL_CHOICES`, `RADIAL_IN`, `RADIAL_OUT`, `RADIAL_SLOW` (0.25).
- `radialCentre(p)`: the ring's centre for a press at p (clamped as above).
- `wedgeAt(centre, p)`: `cancel` inside the centre, a choice in the ring, `null` outside.
- `radialOrders(m, selected, choice, at)`: the ids it acts on (the selection's own units, else the army) and the
  commands: attack-move, move, stop, a move to the HQ (none when the HQ is gone), or the army's attack-move.

## Tests
- `rts-radial.test.ts`: the wedge under each label's angle and the centre, outside is none; the centre clamped near the
  edges; each choice's commands for a selection, the army when nothing is selected, enemy units and buildings left out,
  retreat to the HQ and none without it, WHOLE ARMY selecting every fighter.
