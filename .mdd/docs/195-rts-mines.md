---
id: 195-rts-mines
title: RTS Minelayer and Minefields - Hidden Fields of Four That the Enemy Walks Into
edition: TopRun
depends_on: [184-rts-height-terrain, 169-rts-recon, 152-rts-squads]
relates: [196-rts-commando, 197-rts-units-2-art, 198-rts-units-2-balance]
source_files:
  - src/data/rts/commander-kinds.ts
  - src/data/rts/match-kinds.ts
  - src/data/rts/research.ts
  - src/game/rts/mines.ts
  - src/game/rts/match-types.ts
  - src/game/rts/match.ts
  - src/game/rts/match-orders.ts
  - src/game/rts/match-step.ts
  - src/scenes/rts/match-commands.ts
  - src/scenes/rts/match-panel-squad.ts
  - src/render/rts/mine-look.ts
  - src/i18n/ui-en-rts.ts
  - src/i18n/ui-de-rts.ts
routes: []
models: []
test_files:
  - tests/unit/rts-mines-commando.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, units, mines, minefield, minelayer, hidden, defence, ground-command]
path: Game/RTS/Units/Mines
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Minelayer and Minefields

Wave 15's minelayer (*"Spezial: Minenleger + Kommandotrupp"*): a defence that moves — the commander chooses where the
enemy will be hurt, a choke point, a ford, the foot of a ramp, the way round a blown bridge.

## Minelayer (*Minenleger*, `minelayer`)
| | |
|---|---|
| Cost | 100 minerals, 50 fuel, 25 s, supply 2 |
| Body | 260 hp, armour 2, speed 2.6, radius 0.55, sight 8, a vehicle, large |
| Weapon | none (unarmed) |
| Made at | the depot; needs the armoury |

## Laying a field
- MINES (*MINEN*) on its panel, then a tap on the ground: it drives there and lays a **field of four mines** on the
  corners of a square 1.4 cells across round the spot, one every 1.5 s. The field costs **50 minerals**, paid when
  the first mine goes down; without them it is refused (*cost*) and the layer stands.
- A spot a ground unit cannot reach (a cliff, deep water) is refused (*place*); a mine is only laid on a cell a
  ground unit can stand on.
- Sent elsewhere before the field is done, it stops laying; what is down stays.

## Mines
- A mine belongs to its side. The **enemy never sees a mine** (they are drawn for their own side only, half sunk in
  the sand).
- It goes off when an **enemy ground unit** comes within 0.6 cells of it: **50 damage** to every enemy ground unit
  within 1.3 cells (armour counts), and it is spent. Fliers pass over; the commander's own units walk over safely.
- A burst shows a dust-and-fire blast and plays the small explosion.

## Tests (`rts-mines-commando.test.ts`)
- The depot trains the minelayer once an armoury stands.
- MINES lays four mines round the spot, costs 50 when the first is laid, refuses without the minerals and refuses a
  spot nobody can stand on.
- A warrior walking onto a mine sets it off and takes its damage; its neighbour within the splash too, one outside
  it not; the mine is spent.
- A flier and the side's own units do not set one off; the enemy does not see mines.

## Built (2026-12-29)
`mines.ts`: `layMines` checks the layer and the spot and sets the `mines` order (`raid-types.ts`); `stepLay` drives to
the spot, pays `FIELD_COST` at the first mine (a `refused`/`cost` event and idle without the minerals) and lays one of
`FIELD` (4) on the corners `SPREAD` (0.7) round it every `LAY_EVERY` (1.5) s, only on open cells; `stepMines` sets a
mine off for an enemy ground unit within `TRIGGER` and hurts everything of the enemy within `BLAST` through
`blastAt` (`match-combat.ts`), with a `mine` event (small explosion, a blast and a crater). `minesSeenBy` gives a side
only its own mines; `mine-look.ts` draws them. The panel's MINES (`minesSpecs`) waits for a tap on the ground
(`match-commands.ts`, mode `mines`), with the hint *"Tap where the minefield should go – 50 minerals"*.
