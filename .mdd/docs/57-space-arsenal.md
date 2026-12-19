---
id: 57-space-arsenal
title: Space Arsenal - Torpedo Bay, Rocket Wings on the AIR Key, Mk II–V Marks for the Ship's Modules, Reactor Mk I–XV
edition: TopRun
depends_on: [54-spacecraft, 55-shipyard, 43-deep-arsenal]
relates: [54-spacecraft, 55-shipyard, 58-map-four-campaign]
source_files:
  - src/data/ship-modules.ts
  - src/data/weapons.ts
  - src/data/types.ts
  - src/game/ship.ts
  - src/game/ship-shop.ts
  - src/game/ship-loadout.ts
  - src/scenes/shipyard.ts
  - src/scenes/shipyard-view.ts
  - src/scenes/shipyard-canvas.ts
  - src/game/ship-build.ts
  - src/scenes/mission/world.ts
  - src/scenes/mission/weapons-fire.ts
  - src/render/ship.ts
  - src/render/icons.ts
  - src/i18n/content-de.ts
  - src/i18n/ui-en-frontiers.ts
  - src/i18n/ui-de-frontiers.ts
  - src/scenes/mission/player.ts
  - src/scenes/mission/projectiles.ts
  - src/scenes/mission/mission-render.ts
  - dev/playtest.ts
routes: []
models:
  - "SaveData.ship.marks: Record<'plate'|'engine'|'shield'|'rockets'|'torpedo', 1–5> & { reactor: 1–15 } (missing = Mk I)"
test_files:
  - tests/unit/ship.test.ts
  - tests/unit/space-arsenal.test.ts
data_flow: writes-existing
last_synced: 2026-12-19
status: complete
phase: all
mdd_version: 11
tags: [spacecraft, torpedo, rockets, marks, upgrades, reactor, power, shipyard, map-4, space-weapons]
path: Game/Hangar/SpaceArsenal
integration_contracts: []
satisfies_contracts: []
known_issues: []
security_read_sites:
  - src/game/ship.ts (the ship's marks parsed from the untrusted profile store / cloud save)
sister_projects: []
---

# 57 — Space Arsenal

## Purpose

Wave 6 of New Frontiers. Owner: map 4 should *"change the weapon types"*; the initiative gives map 4 its own weapons
with upgrade ladders. Wave 5 shipped the lasers (laser power 1–10) and the rocket wing; wave 6 adds a heavy weapon for
the big targets and a mark ladder for the modules.

## Torpedo Bay — a new module

| module | mass | power | hull | placement | price |
|---|---|---|---|---|---|
| Torpedo Bay | 3 | −1 | +8 | anywhere (until 2026-12-19: nothing in front of it; doc 54) | $70,000 |

- Each bay carries **2 plasma torpedoes** on the **GROUND** key: slow homing bolts (speed 340, turn 1.2 rad/s) for
  ground-layer targets — in space that is anything big and slow: satellites, warships, stations, bosses. 300 damage.
- Torpedoes refill every sortie; they are never sold on their own.

## Rocket wings move to the AIR key

The space rockets (homing, they hit anything) now fire on the **AIR** key, so a ship with wings and bays has one
weapon on each key. Same numbers as before: 6 per wing, 70 damage.

## Marks — Mk II to Mk V

The shipyard sells a **mark** per module family; it upgrades **every** copy of that module, placed or in stock:

| family | what a mark adds (Mk I → Mk V) |
|---|---|
| Armour Plate | hull per plate 25 → 31 → 38 → 44 → 50 |
| Engine | thrust per engine 3 → 3.75 → 4.5 → 5.25 → 6 |
| Shield Generator | points per generator 25 → 31 → 38 → 44 → 50, regrowth 6 → 12 /s in step |
| Rocket Wing | the deep-arsenal marks (doc 43): damage ×1.25 … ×2, +1 … +4 rockets per wing, faster and sharper |
| Torpedo Bay | the same: damage ×1.25 … ×2, +1 … +4 torpedoes per bay |
| Reactor | power per reactor 4 → 7 → 10 → … → 46: +3 a mark, **Mk I–XV** (see below) |

- The gain is the deep arsenal's damage factor (`MARKS[mark].damageMul`: 1, 1.25, 1.5, 1.75, 2), rounded where a
  whole number is shown (hull, shield points).
- **Price** of the next mark = the module's first-copy price × the deep arsenal's price factor (Mk II 1.5, Mk III 4,
  Mk IV 6, Mk V 9). Plate marks cost $45,000 / $120,000 / $180,000 / $270,000.
- A mark can be bought before owning the module (it waits for the first copy).
- Capsule and laser have no marks (the laser's ladder is laser power).

### Reactor marks (2026-12-19)

Owner, 2026-12-19: *"Can the generator also be upgraded? So that one level then powers two more parts… several
levels. So the power doesn't limit us and take too much space."* Question round: *"+3 up to level 15 to not hit the
ceiling"*; only the Reactor parts, not the core's small built-in reactor.

- Every reactor on the ship (and in the tray) gives **4 + 3 × (mark − 1)** power: Mk I 4, II 7, III 10, IV 13, V 16,
  VI 19, VII 22, VIII 25, IX 28, X 31, XI 34, XII 37, XIII 40, XIV 43, XV 46. The core stays at 4.
- **Price** of the next reactor mark: its own ladder, $39,000 a step — Mk *n* costs 0.6 × the reactor's price
  ($65,000) × (*n* − 1): Mk II $39,000, III $78,000, IV $117,000, V $156,000 … XV $546,000; all fourteen
  $4,095,000. Why not the deep arsenal's factors: those climb to ×9 at Mk V and would put a 15-step ladder out of
  reach; this way Mk II costs less than a second reactor ($81,000 for the second copy) and saves its cell, which is
  the point (owner: power should not take too much space). Late map-5 missions pay about $75,000–$180,000.
- Marks only go up, so a layout that held stays valid; selling or losing marks does not exist.
- The reactor row shows its mark and the UPGRADE button like the other families, the line "per reactor: 7 → 10
  power", MAX at Mk XV.

## Shipyard

- The list gains **Torpedo Bay** (after Rocket Wing); a module with marks shows its mark in the row ("Mk II · 2 in
  stock · 1 on the ship").
- The detail panel gets an **UPGRADE Mk III $120,000** button above BUY (key **U**, as in the jets' loadout, doc 43),
  MAX at Mk V, and a line with the family's value now and at the next mark (e.g. "per plate: 31 → 38 hull").

## Business Rules

- Data: `torpedo` in `MODULES`; `SHIP_MARK_FAMILIES`, `MAX_SHIP_MARK` = 5 in `src/data/ship-modules.ts`; the
  `torpedo` secondary in `src/data/weapons.ts` (role `ground`), `spacerocket` role → `air`.
- Pure: `shipStats(ship)` reads the marks (hull, thrust, shield points and regrowth); `shipPlayerStats` builds one
  station per weapon (`spacerocket`, `torpedo`) with ammo = per-slot ammo at the mark × copies; `markPrice`,
  `canBuyShipMark`, `buyShipMark` in `src/game/ship-shop.ts` (needs map 4 open; `max` at Mk V, the reactor at
  Mk XV: `maxShipMark(f)`).
- Power: `modulePower(id, marks)` and `powerBalance(list, marks)` in `src/game/ship.ts`; `isValidLayout`,
  `trimLayout`, `canPlace`, `shipStats` and the shipyard's drag and drop (doc 55) count the reactor's mark;
  `REACTOR_MARKS` (`max` 15, `step` 3, `priceStep` 0.6) in `src/data/ship-modules.ts`.
- `parseShip` clamps marks to 1–5, the reactor's to 1–15 (missing → 1), before it trims the layout with them.
