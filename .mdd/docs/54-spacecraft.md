---
id: 54-spacecraft
title: Spacecraft - One Ship Built From Modules on a Grid; Shape Is the Hitbox, Lasers Fire From Where They Sit
edition: TopRun
depends_on: [49-helicopter-kit, 05-mission-combat, 02-hangar-economy]
relates: [55-shipyard, 56-fourth-map, 49-helicopter-kit, 61-cockpit-skins]
source_files:
  - src/data/ship-modules.ts
  - src/game/ship.ts
  - src/game/kit.ts
  - src/game/save.ts
  - src/game/loadout.ts
  - src/data/types.ts
  - src/data/planes.ts
  - src/game/ship-loadout.ts
  - src/scenes/mission/player.ts
  - src/scenes/mission/projectiles.ts
  - src/scenes/mission/weapons-fire.ts
  - src/scenes/mission/mission-render.ts
  - src/render/ship.ts
  - src/render/ship-parts.ts
test_files:
  - tests/unit/ship.test.ts
routes: []
models:
  - "SaveData.ship: { modules: Placed[], stock: Record<ModuleId, number>, laserLevel } — the spacecraft (new, missing = the starter ship)"
data_flow: writes-existing
last_synced: 2026-12-19
status: complete
phase: all
mdd_version: 11
tags: [spacecraft, modules, grid, builder, hitbox, lasers, shields, map-4, space]
path: Game/Hangar/Spacecraft
integration_contracts: []
satisfies_contracts: []
known_issues: []
security_read_sites:
  - src/game/save.ts (the ship's layout parsed from the untrusted profile store / cloud save)
sister_projects: []
---

# 54 — Spacecraft

## Purpose

Wave 5 of New Frontiers. Owner, 2026-11-06: *"Maybe lets go to space for the forth one? This resets all aircraft
loadouts for this stage, change the weapon types. just have one spacecraft, which can be expanded by modules and
thereby also changes the form. Add a new front capsule for example. Add a wing for rockets,... so just one that
evolves. Let the user attach elemets himselve. Use a Grid thing where he can place it on the spacecraft."* — and in the
question round: **the shape is the hitbox**, mass slows the ship.

## The grid

The ship is built on a grid of **21 columns × 25 rows**, nose up: up to 10 cells to each side of the **core** (cockpit
and a small reactor), 12 ahead of it and 12 behind. The core sits fixed at the stored column 3, row 5, so cells left
of or above it have negative numbers (the grid was 7 × 9 from column 0, row 0 until 2026-12-19; stored layouts keep
their numbers). Owner, 2026-12-19: *"We can create a ridiculous large spaceship."* A new ship comes with the **starter layout**: a laser on each side of the core
and an engine behind it (three barrels, 98 hull, speed 290) — the bare core alone was far too weak for map 4's first
sortie (bot playtest, see doc 56). Further modules are bought into **stock** (doc 55) and placed or taken off freely in
the shipyard; a placed module — the starter's too — returns to stock when taken off.

## The modules

| module | mass | power | hull | what it does |
|---|---|---|---|---|
| Core | 4 | +4 | 80 | cockpit, thrust 2, one built-in laser; fixed in place |
| Capsule | 3 | 0 | +40 | armoured nose: +40 hull, the radar (doc 02's early warning); at most one |
| Armour plate | 3 | 0 | +25 | hull |
| Engine | 2 | −1 | +6 | thrust 3 |
| Laser | 2 | −1 | +6 | one more barrel, firing from its cell |
| Rocket wing | 2 | 0 | +6 | a station with 6 space rockets (homing, any target) |
| Shield | 2 | −2 | +6 | +25 shield points (soak damage first, regrow 6 /s after 2 s without a hit) |
| Reactor | 3 | +4 | +10 | power for more modules; +3 a mark up to Mk XV (doc 57) |

- **Anywhere (2026-12-19):** owner, *"There is no specific placement needed. Everything can go everywhere."* Every
  module may sit on any free cell; the old rules (lasers, torpedo bays and the capsule clear ahead, engines clear
  behind, rocket wings on an open side) are gone. A laser behind another part still fires from its cell, an engine
  with a part behind it still pushes.
- **Connected:** every module must touch the core through a chain of side-by-side modules.
- **Power:** the modules' draw may not exceed the supply (core 4 + 4 per reactor, 7 … 46 per reactor with its
  marks, doc 57). Kept on purpose (owner: "Keep it,
  make it obvious"); the shipyard shows it (doc 55).
- **One capsule** at most.
- The shipyard only lets valid layouts be made (doc 55); a stored layout that breaks a rule (a forged save) is
  trimmed back to its valid part on load.

## What the layout makes

- **Hull** = the sum of the modules' hull; **shield** = 25 per shield module.
- **Speed** = 160 + 260 × thrust ÷ mass, at most 420 (core alone and the starter ship: 290; heavy ships are slow).
- **Hitbox** = the occupied cells: 13 px each in the mission (the core's centre at the ship's position). A bullet hits
  if it touches any cell — a bigger ship is a bigger target (owner's choice). A giant ship keeps its real size too
  (owner, 2026-12-19: "Real size"): the whole grid would be 273 × 325 px in the 640 px wide playfield. The ship's
  centre stays clamped to the playfield as before, so parts of a giant ship may reach past the edge.
- **Guns:** every laser (the core's own included) is a barrel at its cell's x, all firing together at the laser
  level's rate and damage (`laserLevel` 1–10, bought in the shipyard).
- **Stations:** every rocket wing is one secondary station (space rockets, doc 55).

## The kit

The ship is the third kit (doc 49): `kitOf(4)` = `'ship'`, a `PlaneId` `starship` of kind `ship` (one ship, never
bought), its own `SaveData.ship`; the jets' and helicopters' kits stay untouched, the wallet is shared.

## Business Rules

- Pure in `src/game/ship.ts`: `STARTER`, `freshShip`, `inGrid`, `canPlace` (`no-stock` / `occupied` / `invalid`),
  `place`, `shipStats`, `isValidLayout` (cells unique and in the grid, one capsule, connected, power ≥ 0),
  `trimLayout`, `powerBalance`, `parseShip`; the shipyard's drag and drop is `src/game/ship-build.ts` (doc 55); module
  table, grid, shield and laser-level tables in `src/data/ship-modules.ts`.
- In the mission (`src/scenes/mission/player.ts`, `src/game/ship-loadout.ts`): the player's `touches()` tests the
  cells, `damage()` soaks the shield first, the shield regrows after `SHIELD.delay` quiet seconds; every barrel fires a
  laser bolt (`Bullet.laser`) at the laser level's rate and damage. Drawn from its modules by `src/render/ship.ts`.

## How it looks (owner, 2026-11-07: "less blocky … more like space stuff")

A **sleek starfighter**: the modules are no longer square blocks but parts of one craft, joined by struts. The cells
stay the hitbox (doc 54 above); the art may reach a little past a cell (a nose, a wing tip, an exhaust plume).

- **Fairings:** every pair of side-by-side modules is joined by a wide band of hull (shade colour, a light ridge and
  a seam line), drawn under them, so the parts read as one craft. (Thin dark struts were tried first and looked like a
  space station.)
- **Core:** a lozenge fuselage pod pointed forward, a glass canopy with a highlight, an accent stripe, a short nose gun.
- **Front capsule:** a long pointed nose cone reaching past its cell, canopy windows, an accent chevron, the radar dot.
- **Armour plate:** a bevelled, chamfered hull section with panel lines — a piece of the hull, not a crate.
- **Engine:** a nacelle with an intake in front and a bell nozzle behind; the blue plume grows with the throttle.
- **Laser:** a pylon and a long barrel with a cooling ring and a glowing emitter tip.
- **Rocket wing:** a swept wing reaching out on its open side (away from its neighbours; with both sides open, away
  from the core) with three rocket pods under it.
- **Torpedo bay:** twin launch tubes with orange glowing mouths.
- **Shield generator:** an emitter dish with rings and a pulsing glow.
- **Point defence:** a domed turret with twin barrels that slowly sweeps.
- **Reactor:** a torus with cooling fins round a glowing core.
- Colours: white-grey hull with shading (`look.base` / `look.under` of the starship livery), dark metal parts,
  blue-white glass, blue accent stripes, engine blue, torpedo orange, reactor amber. The parts live in
  `src/render/ship-parts.ts` (`PARTS`, drawn back to front by `LAYER`).
- A **solid** pass (shadow, hit flash) draws the same silhouettes in one colour without details.
- The side view (launch, lists) is a matching sleek hull with a canopy, a swept wing and an engine plume.
- **Wherever a part sits (2026-12-19)** it keeps facing the right way and is drawn to fit its neighbours: an engine
  with a part right behind it shows no plume; a laser or the capsule with a part right in front ends at its own cell
  (no barrel or nose cone reaching over the neighbour); a rocket wing sweeps to its open side. Parts in front are drawn
  over the parts behind them within a layer, so overlaps read front over back.
- Pure helpers in `src/game/ship.ts`: `moduleLinks(list)` (each side-by-side pair once, for the fairings),
  `wingSide(module, list)` (−1 left, +1 right) and `partFit(module, list)` (`ahead` / `behind` taken).

## Save

`SaveData.ship` — parsed by `parseShip`: unknown modules dropped, the layout trimmed to its valid part in stored order,
stock clamped 0–99 (0–40 until 2026-12-19), `laserLevel` 1–10; a save without it gets the starter ship. The admin pilot's view (doc 47) never
changes it.
