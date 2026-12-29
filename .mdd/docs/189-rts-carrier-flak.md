---
id: 189-rts-carrier-flak
title: RTS Infantry Carrier and Flak Tank - A Squad Under Armour, Anti-Air That Keeps Up
edition: TopRun
depends_on: [129-rts-defences, 152-rts-squads, 130-rts-air, 185-rts-bridges]
relates: [188-rts-flamers-mortars, 191-rts-units-1-art, 192-rts-units-1-balance]
source_files:
  - src/data/rts/commander-kinds.ts
  - src/data/rts/match-kinds.ts
  - src/data/rts/research.ts
  - src/game/rts/carrier.ts
  - src/game/rts/match-defence.ts
  - src/game/rts/match-step.ts
  - src/game/rts/match-orders.ts
  - src/game/rts/match-intent.ts
  - src/scenes/rts/match-panel-squad.ts
  - src/i18n/ui-en-rts.ts
  - src/i18n/ui-de-rts.ts
routes: []
models: []
test_files:
  - tests/unit/rts-carrier-flak.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, units, vehicles, transport, carrier, anti-air, flak, ground-command]
path: Game/RTS/Units/CarrierFlak
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Infantry Carrier and Flak Tank

Wave 14's two new vehicles (owner, 2026-12-29: *"Fahrzeuge: Schützen- + Flakpanzer"*), both from the depot.

## Infantry carrier (*Schützenpanzer*, `carrier`)
| | |
|---|---|
| Cost | 125 minerals, 50 fuel, 28 s, supply 3 |
| Body | 320 hp, armour 3, speed 2.8, radius 0.55, sight 8, a vehicle, large |
| Weapon | an MG: 4, range 5.5, cooldown 0.35, ground, +1 a weapons level, look `mg` |
| Carries | one squad of up to **5 figures** (`holds: 5`, counted at full strength as a bunker counts) |
| Needs | the depot only |

- **Getting in:** a tap on an own carrier with infantry selected orders them in (the bunker's `enter` order, now for
  a bunker or a carrier). Each walks to it and boards when its edge is within reach and its figures fit; the carrier
  may drive on meanwhile — they follow it.
- **Riding:** a passenger stays at the carrier's middle every tick (`inside` = the carrier's id). It cannot be hit,
  does not fire, see, heal or get healed, and is not selected by a box.
- **Getting out:** UNLOAD on the carrier's panel (the bunker's *LEAVE*) puts every passenger next to it, idle.
- **Destroyed:** passengers get out where it stood, each losing a quarter of its full hit points (never below 1).
  If it falls with a blown bridge (doc 185), or stands where no ground unit can, they fall with it.
- The panel shows its load (figures aboard / 5). The enemy families do not carry.

## Flak tank (*Flakpanzer*, `flakTank`)
| | |
|---|---|
| Cost | 150 minerals, 75 fuel, 30 s, supply 3 |
| Body | 240 hp, armour 2, speed 2.3, radius 0.55, sight 10, a vehicle, large |
| Weapon | twin autocannons: 11, range 8.5, cooldown 0.45, splash 0.6, +6 against large, **fliers only**, +2 a weapons level, look `flak` |
| Needs | the armoury |

- The flak tower's gun on tracks, a little weaker: it follows the army where the tower cannot, and it cannot shoot at
  anything on the ground, so it needs an escort.
- Its splash catches the fliers bunched round its target (the Swarm's gliders, the Warpacks' kites, the Stewards'
  skimmers).

## Tests (`rts-carrier-flak.test.ts`)
- The depot trains both; the flak tank needs an armoury.
- A carrier takes five figures: a rocket team and a flame team board, a rifle squad finds no room (its order goes idle).
- A tap on the own carrier with infantry chosen is an `enter` order; with a tank chosen it picks the carrier.
- Riders go where it drives, cannot be shot or picked by a box, and get out next to it on UNLOAD, idle.
- Destroyed, it lets its riders out with a quarter of their full health lost; destroyed where nobody can stand (a blown
  bridge), its riders fall with it.
- A flak tank shoots a glider out of the sky and takes no order against a warrior; its splash catches a second glider.

## Built (2026-12-29)
`src/game/rts/carrier.ts` holds the rules (`ride`, `letOut`, `dropRiders`, `aboardOf`); boarding is `stepEnter`'s
carrier branch in `match-defence.ts`; `bury` drops a dead carrier's riders before it buries anyone, so a rider that
falls is buried in the same tick. The panel shows *Inside: n of 5* in the carrier's line and UNLOAD (`leave`, *RAUS*)
while it is chosen; UNLOAD empties every chosen bunker and carrier.
