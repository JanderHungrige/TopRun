---
id: 55-shipyard
title: Shipyard - The Space Map's Hangar; Buy Parts Into a Tray, Drag Them On or Off the Ship, Laser Power 1–10
edition: TopRun
depends_on: [54-spacecraft, 02-hangar-economy, 49-helicopter-kit]
relates: [54-spacecraft, 56-fourth-map, 02-hangar-economy]
source_files:
  - src/game/ship-shop.ts
  - src/game/ship-loadout.ts
  - src/data/ship-modules.ts
  - src/data/weapons.ts
  - src/game/ship-build.ts
  - src/scenes/shipyard.ts
  - src/scenes/shipyard-view.ts
  - src/scenes/shipyard-canvas.ts
  - src/scenes/shipyard-drag.ts
  - src/scenes/routes.ts
  - src/scenes/map.ts
  - src/render/ship.ts
  - src/i18n/ui-en-frontiers.ts
  - src/i18n/ui-de-frontiers.ts
routes: []
models: []
test_files:
  - tests/unit/ship.test.ts
  - tests/unit/ship-build.test.ts
data_flow: writes-existing
last_synced: 2026-12-19
status: complete
phase: all
mdd_version: 11
tags: [shipyard, hangar, modules, grid, builder, drag-and-drop, parts-tray, laser-power, space-rockets, map-4, economy]
path: Game/Hangar/Shipyard
integration_contracts: []
satisfies_contracts: []
known_issues: []
security_read_sites: []
sister_projects: []
---

# 55 — Shipyard

## Purpose

Wave 5 of New Frontiers: the hangar of map 4. The owner wants one spacecraft that grows, its modules placed by the
pilot on a grid (doc 54). When the active kit is the ship (`kitOf(4)`, doc 49), the `hangar` route opens the
**ShipyardScene** instead of the hangar.

## The screen (2026-12-19: the parts tray)

Owner, 2026-12-19: *"my kids say in the space world the buying and placing of items is not that straight forward.
Lets have a row next to the image, where we can see the items we bought. We can then drag them on or off the spaceship
canvas and thereby add or remove. There is no specific placement needed. Everything can go everywhere."* Question
round: placement "Where I drop it. But it should snap to not overlay other parts and can also be re-dragable"; power
"Keep it, make it obvious"; a giant ship flies at real size (doc 54).

- **Left: the ship canvas** — the ship on a dark panel, no grid lines. It zooms to fit: the view is the ship's extent
  plus two free cells on every side (at least 7 × 9 cells, at most the whole 21 × 25 grid of doc 54), a cell at most
  54 px, centred in the panel. While something is dragged the view holds still.
- **Under the canvas: the power bar** — one segment per unit of supply (core 4, +4 per reactor, more with the
  reactor's marks, doc 57), the used ones lit, and "POWER used / supply"; past 40 units one smooth bar instead of
  segments. Over the supply is impossible (doc 54), so the bar never runs over.
- **Next to the canvas: the parts tray** — a column with one slot per part type in the tray (bought, not on the ship),
  in the shop list's order: its icon and ×N. An empty tray says "Buy a part, then drag it onto the ship". A part that
  needs more power than is left is dimmed with a lightning sign, and then the shop list's Reactor row glows (more
  reactors, or a reactor mark, doc 57).
- **Middle: the shop list** — Laser Power first, then the parts, each with its icon, price (or MAX) and "N in the
  tray · N on the ship" (with the mark for the families of doc 57).
- **Right:** the picked row's name, description and the whole ship's stats (hull, shield, speed, power left, mass,
  laser barrels, rocket wings, torpedo bays, point defence), UPGRADE (doc 57) and **BUY**, which puts the part into
  the tray. MAP and BASE top right.

## Drag and drop (mouse or touch)

- **On:** press on a tray slot and drag — the part follows the pointer, and over the canvas a ghost shows the cell it
  will snap to. Let go over the canvas: it goes onto the ship there. Let go anywhere else: it stays in the tray.
- **Move:** press on a part on the ship and drag; let go over the canvas and it moves to the snapped cell.
- **Off:** let go of a part from the ship anywhere off the canvas (the tray, the list…): it goes back into the tray.
  The core never moves.
- **Snapping:** the free cell nearest the point where the part is let go that touches the ship — side by side with a
  part that still reaches the core — inside the grid. Parts never overlap. With no such cell the part springs back.
- **What falls off:** parts that hung only on a moved or removed part and no longer reach the core go back into the
  tray too; the note says how many ("+2 parts came off with it").
- **Power:** a part the ship has no power for stays in the tray ("Not enough power: add a Reactor"); a reactor whose
  power the other parts need stays on ("The other parts need this reactor's power") — also when it would only fall
  off with another part.
- A tap (no drag) on a tray slot or on a part on the ship picks its row in the list, so its details show on the right.

## Keyboard and gamepad

- **List:** ↑/↓ pick a row, ENTER buys, U buys the next mark (doc 57), E (or →) goes to the ship, ESC back to the map.
- **Ship:** the arrows move the cursor anywhere in the grid (the view follows it). ENTER on a free cell puts the
  picked part there (snapped as above); ENTER on a part lifts it — the cursor carries it, ENTER again sets it down.
  X / Delete takes the part under the cursor off into the tray. E / ESC back to the list (ESC first puts a lifted part
  back where it was).
- Notes under the canvas say why something failed: no money, maxed, none in the tray, no room, not enough power.

## Prices

| module | first copy | |
|---|---|---|
| Front Capsule | $60,000 | one only |
| Armour Plate | $30,000 | |
| Engine | $45,000 | |
| Laser Cannon | $55,000 | |
| Rocket Wing | $40,000 | |
| Shield Generator | $75,000 | |
| Reactor | $65,000 | |

- **Each further copy costs a quarter more** (`COPY_STEP` 0.25 × copies owned — placed plus stock, the starter ship's
  modules included), rounded to $1,000. Halved from the first draft after the bot playtest (doc 56): on the old prices
  the ship bought almost nothing in Low Orbit.
- **Laser Power** levels every barrel at once (the core's and each laser module's):

| level | price | shots/s | damage |
|---|---|---|---|
| 1 | — | 5 | 12 |
| 2 | $20,000 | 5.5 | 14 |
| 3 | $48,000 | 6 | 16 |
| 4 | $110,000 | 6.5 | 18 |
| 5 | $200,000 | 7 | 21 |
| 6 | $340,000 | 7.5 | 24 |
| 7 | $520,000 | 8 | 27 |
| 8 | $800,000 | 8.5 | 30 |
| 9 | $1,150,000 | 9 | 33 |
| 10 | $1,600,000 | 9.5 | 37 |

- **Space rockets:** every rocket wing carries 6 homing rockets (70 damage, hit anything) on the AIR key (the GROUND
  key until doc 57), refilled every sortie; they are never sold on their own.
- Nothing is on sale before map 4 is open (`mapOpen(save, 4)`); the wallet is the one all kits share (doc 49).

## Business Rules

- Pure in `src/game/ship-shop.ts`: `owned`, `modulePrice` (`null` for the core and a maxed module), `canBuyModule` /
  `buyModule` (`locked` / `max` / `insufficient-funds`), `laserPrice`, `canBuyLaser` / `buyLaser`.
- Pure in `src/game/ship-build.ts` (the drag and drop): `snapCell(ship, target, moving?)` (the nearest free cell
  touching the ship, or `null`), `addPart(ship, id, target)`, `movePart(ship, from, target)`, `takeOff(ship, at)`,
  `powerShort(ship, id)` (the tray's lightning sign). Each change returns `{ ok: true, ship, fell }` (`fell` = parts
  that came off with it) or `{ ok: false, reason }` (`no-stock` / `no-room` / `power`).
- The canvas's view (zoom to fit, cell ↔ screen) is `src/scenes/shipyard-canvas.ts`; the drag state is
  `src/scenes/shipyard-drag.ts`.
- The mission's stats come from `shipPlayerStats` (`src/game/ship-loadout.ts`): hull, speed, the barrels as the gun
  pattern at the laser level (`shipGun`), the rocket station, the capsule's radar as early warning.
- The map's mission panel shows "YOUR SHIP: N modules · hull · laser LV" on map 4.

## Paint (doc 100)

The shipyard's PAINT button (key P) opens map 5's paint jobs for the ship.
