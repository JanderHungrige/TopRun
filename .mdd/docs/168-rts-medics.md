---
id: 168-rts-medics
title: RTS Medics - The Medic Team and the Ambulance Heal Infantry and Bring Fallen Figures Back; Unarmed Units
edition: TopRun
depends_on: [152-rts-squads, 124-rts-combat, 167-rts-crawler-pioneers]
relates: [172-rts-roles-balance, 171-rts-roles-art]
source_files:
  - src/data/rts/commander-kinds.ts
  - src/data/rts/match-kinds.ts
  - src/data/rts/kind-helpers.ts
  - src/game/rts/healing.ts
  - src/game/rts/match-step.ts
  - src/game/rts/match-combat.ts
  - src/game/rts/match-orders.ts
routes: []
models: []
test_files:
  - tests/unit/rts-medics.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: complete
phase: 1
mdd_version: 11
tags: [rts, medics, healing, ambulance, squads, ground-command]
path: Game/RTS/Medics
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Medics

## Purpose
Owner, question round: *"1 und 2"* — both a **medic team** on foot and an **ambulance** vehicle. They keep squads in
the fight: wounded infantry near them heals, and fallen figures come back bit by bit (doc 152: a squad's figures stand
at fixed health thresholds, so health brings them back).

## Rules
- **Unarmed units.** A weapon with `hits: 'none'` hits nothing (`canHit` is false): the unit never takes a target,
  is skipped by attack orders, and an attack-move moves it with the rest. Unarmed: the crawler, the medic team, the
  ambulance.
- **Infantry** = a unit that is not a vehicle, not a flier and not large (squads, pioneers, snipers, medics, single
  enemy bodies alike; only own units are healed).
- **Healing** (`heal` on a unit row: `rate` hp a second, `reach` cells edge to edge): every tick a healer heals the
  own infantry within reach with the lowest share of health left (ties: nearest), not itself. A squad's health below
  its living figures' share (a fallen figure coming back) heals at `FALLEN_RATE` = half the rate. A medic team heals
  at its rate times its figures alive over its size. Healing does not cost money, works under fire, and stops at full
  health; a squad that is being reinforced keeps that order (healing and refilling do not fight: refilling adds the
  piece it paid for, healing the rest).
- **Seeking.** An idle healer walks to the most hurt own infantry within its sight and heals it; a healer under a
  stop order stays where it is; a healer in a group move heals what is within reach on the way.
- **Medic team** (`medic`, barracks): two figures, 100 hp, unarmed, heals 6 hp/s within 3 cells; 100 minerals, 22 s,
  2 supply, speed 2.3, sight 8.
- **Ambulance** (`ambulance`, depot): a vehicle, 260 hp, armour 2, unarmed, heals 10 hp/s within 4 cells; 125 minerals,
  25 fuel, 25 s, 2 supply, speed 2.6, sight 8.
- **Events.** A heal of a whole figure back raises `{ type: 'healed', x, y }` once (a soft chime and a white-green
  plus, doc 171); healing itself shows as a faint line from healer to target.

## Tests (`tests/unit/rts-medics.test.ts`)
- Unarmed units never shoot and are left out of attack orders; an attack-move takes them along.
- A medic team heals a wounded rifle squad near it, the most hurt first, not tanks, not enemies, not itself.
- A fallen figure comes back at half the rate; health never goes over full.
- An idle medic walks to wounded infantry within its sight.
- An ambulance heals faster and further than a medic team.
