---
id: 246-rts-picture-buttons
title: RTS Picture Buttons - Units and Buildings Shown as Pictures With Their Price in the Colours of the Top Bar
edition: TopRun
depends_on: [138-rts-tech-scene, 231-rts-control-clarity]
relates: [176-rts-mission-scene, 235-rts-picture-quality]
source_files:
  - src/scenes/rts/match-panel.ts
  - src/scenes/rts/match-panel-tech.ts
  - src/scenes/rts/match-panel-squad.ts
  - src/render/rts/tile-look.ts
  - src/render/rts/price-look.ts
  - src/game/rts/panel-tiles.ts
  - src/assets/rts/army/army_buildings.json
  - dev/building-icons.py
routes: []
models: []
test_files:
  - tests/unit/rts-panel-tiles.test.ts
data_flow: reads-existing
last_synced: 2026-12-31
status: complete
phase: all
mdd_version: 11
tags: [rts, panel, buttons, price, touch, ground-command]
path: RTS/Match/Panel
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
sister_projects: []
---

# RTS Picture Buttons

## Purpose
Owner, 2026-12-30: *"In der Kaserne statt Text-Buttons Bilder mit den Kosten in der Farbe der Kostentypen."* What can be
trained or built is chosen by its picture, and its price reads like the top bar.

## The tiles
- Every train and build button (barracks, depot, airfield, HQ, the pioneers' BUILD and DEFEND menus) is a tile in **one
  row**: the picture, its name small under it, its price at the bottom. The tiles share the row's width: up to 96 wide,
  never under 64, so eleven fit. CANCEL and BACK are narrow tiles with a drawn sign at the end of the row.
- The hotkey stands in the corner as before; NEW in the other. Over a unit's picture a badge says how many are queued, and
  the one in training fills up from below.
- Orders (ATTACK, STOP …) and researches keep their word buttons; a research's price has the same colours.

## The price
Minerals in the top bar's cyan with a crystal, fuel in its green with a drop, supply in its gold with a head, power in
amber with a bolt (a building's draw; the generator's gain with a plus). What there is not enough of stands on a red ground.
A tile that cannot be bought now is dimmed; one still locked is dark with a padlock and says what it needs. Pressing either
says why, as before.

## The pictures
Units: the portrait sheets, in the commander's paint. Buildings: `army_buildings`, one small sheet put together by
`dev/building-icons.py` from the buildings' own sheets (guns mounted, lines as a short run), so opening a menu does not
load every building's big sheet. A selected building shows its picture in the panel too.

## Test plan
- `rts-panel-tiles.test.ts`: the row fits the panel for every number of tiles, never overlaps, keeps the touch size; the
  price's parts and what is short; each kind the commander trains or builds has a picture.
- In the browser: barracks, depot, HQ, both menus, a locked, an unaffordable and a queued tile, 1024 × 768.
