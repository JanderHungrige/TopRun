---
id: 193-rts-lifter
title: RTS Transport Helicopter - Two Squads Over Cliffs, Canyons and Rivers
edition: TopRun
depends_on: [189-rts-carrier-flak, 130-rts-air, 184-rts-height-terrain]
relates: [194-rts-strafer, 197-rts-units-2-art, 198-rts-units-2-balance]
source_files:
  - src/data/rts/commander-kinds.ts
  - src/data/rts/match-kinds.ts
  - src/game/rts/carrier.ts
  - src/game/rts/match-orders.ts
  - src/game/rts/match-types.ts
  - src/scenes/rts/match-session.ts
  - src/i18n/ui-en-rts.ts
  - src/i18n/ui-de-rts.ts
routes: []
models: []
test_files:
  - tests/unit/rts-lifter-strafer.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, units, air, transport, helicopter, drop, terrain, ground-command]
path: Game/RTS/Units/Lifter
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Transport Helicopter

Wave 15's lifter (owner, 2026-12-29: *"Luft: Transporthubschrauber + Erdkampfflieger"*): the infantry carrier's
rules (doc 189) on a flier, so a squad can be set down where no road leads — on a plateau behind its cliffs, over a
canyon whose bridge is blown, across a river, behind the enemy's walls.

## Transport helicopter (*Transporthubschrauber*, `lifter`)
| | |
|---|---|
| Cost | 150 minerals, 100 fuel, 35 s, supply 3 |
| Body | 260 hp, armour 1, speed 3.4, radius 0.7, sight 9, a flier, a vehicle, large |
| Weapon | none (unarmed) |
| Carries | up to **8 figures** (`holds: 8`, squads at full strength): a rifle squad and a team, or four teams |
| Made at | the airfield (needs nothing more) |

- **Getting in:** as the carrier — a tap on it with infantry selected orders them in. They walk to the spot under it,
  so it must hover where they can walk to; it may fly on and they follow.
- **Getting out:** UNLOAD sets every rider down round the spot under it. A rider lands on the nearest cell a figure
  can stand on, at most 2 cells from the helicopter's middle; where there is none (over a canyon, deep water, a cliff
  face) UNLOAD is refused: *"It can't land here."* (`land`).
- **Shot down:** it takes its riders with it — they fall (StarCraft's rule for a dropship; it makes the flight a
  decision).
- Riders are what the carrier's are: unseen, not hit, not firing, not in a box selection.
- The panel shows its load (*Inside: n of 8*) and UNLOAD. The enemy families do not carry.

## Tests (`rts-lifter-strafer.test.ts`)
- The airfield trains the lifter; it takes a rifle squad and a medic team (7 figures), and a flame team finds no room.
- Riders fly with it over a band of cells nobody can cross; UNLOAD beyond it sets them down there, idle, within
  2 cells.
- UNLOAD where no figure can stand within 2 cells is refused with `land`, and the riders stay aboard.
- Shot down, it takes every rider with it.

## Built (2026-12-29)
The helicopter is the carrier's rules with `holds: 8` and `air: true` (`carrier.ts`): `letOut` asks `landing(m, c)`
for the open cell middles within `LAND_REACH` (2) cells, nearest first, and puts the riders down on them in turn;
with none it returns false and `unloadAt` refuses with `land` (*"It can't land here."*). `dropRiders` kills every rider
of a flier that falls (and of a ground carrier that dies where nobody can stand). Boarding, the load line
(*Inside: n of 8*) and UNLOAD are the carrier's own (doc 189). The 'wait' refusal now reads *"Not ready yet"* in
general (it was the flare's text). Art: doc 197; the rotors are drawn in code in tandem (`rotor-look.ts`).
