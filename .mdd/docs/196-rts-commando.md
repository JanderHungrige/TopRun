---
id: 196-rts-commando
title: RTS Commando Team - Unseen on the Move, a Demolition Charge on an Enemy Building
edition: TopRun
depends_on: [169-rts-recon, 185-rts-bridges, 152-rts-squads]
relates: [195-rts-mines, 197-rts-units-2-art, 198-rts-units-2-balance]
source_files:
  - src/data/rts/commander-kinds.ts
  - src/data/rts/match-kinds.ts
  - src/data/rts/research.ts
  - src/game/rts/recon.ts
  - src/game/rts/charges.ts
  - src/game/rts/match-types.ts
  - src/game/rts/match.ts
  - src/game/rts/match-orders.ts
  - src/game/rts/match-step.ts
  - src/game/rts/match-combat.ts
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
tags: [rts, units, infantry, commando, stealth, camouflage, demolition, charge, ground-command]
path: Game/RTS/Units/Commando
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Commando Team

Wave 15's commando team: the sniper's camouflage (doc 169) on the move, and the pioneers' charges (doc 185) set on
an enemy building instead of a bridge — a raid that the enemy only sees when it is too late.

## Commando team (*Kommandotrupp*, `commando`)
| | |
|---|---|
| Cost | 150 minerals, 75 fuel, 35 s, supply 2 |
| Body | 140 hp, **squad of 2**, armour 1, speed 2.5, radius 0.45, sight 9 |
| Weapon | silenced carbines: 6, range 4.5, cooldown 0.5, +1 a weapons level, look `rifle` |
| Made at | the barracks; needs the lab |

## Unseen
- **Hidden while it moves**, not only standing: once it has held its fire for 3 s and no enemy unit is within
  **2 cells** (the sniper: still, 3 cells, enemy buildings count). Enemy buildings do not give it away, so it can
  walk up to one.
- A shot gives it away at once (as the sniper's); it hides again after 3 s of quiet.
- It **never opens fire on a building by itself** (its carbines would only give it away; the first test had it shoot
  the pit it had just mined): it answers units, and fires at a building only when ordered to.

## Charges
- CHARGE (*SPRENGEN*) on its panel, then a tap on an enemy building: it walks to the building's edge **holding its
  fire** (it stays hidden), plants a charge for **4 s**, and walks free. Not on a building of its own side or a
  bridge (the pioneers' work); refused (*kind*) without a commando, (*wait*) while its next charge is not ready.
- The fuse burns **5 s**, its light blinking; then the charge tears out **40 % of the building's full hit points**
  (at least 400), past its armour, with a large explosion. If the building is gone first, nothing happens.
- A team carries one charge and has the next after **30 s** (the panel counts it down, as the flare's).

## Tests (`rts-mines-commando.test.ts`)
- The barracks trains the team once a lab stands.
- A walking commando, quiet for 3 s, is hidden from the enemy; a warrior 1.5 cells away sees it; an enemy building
  next to it does not.
- CHARGE on an enemy pit: it walks there without firing, plants in 4 s, the fuse burns 5 s and the pit loses 40 %
  of its full hit points; the next charge waits 30 s.
- CHARGE on an own building is refused.

## Built (2026-12-29)
`recon.ts`: a `sneaks` kind's quiet keeps counting on the move, and only enemy units within `SNEAK_DETECT` (2) give it
away (`spottedBy`). `match-combat.ts`'s target scan skips buildings for it. `charges.ts`: `plantCharge` checks the
team, the target (an enemy building) and the recharge (`chargeWait`), and sets the `charge` order; `stepCharge` walks
to the footprint's edge, holds `PLANT` (4) s, leaves a `Charge` with `FUSE` (5) s and the `charge` event (*"Charge set
– 5 seconds!"*), and starts the 30 s recharge on `u.charge`; `stepCharges` sets it off (`blastOf`: 40 % of full hp, at
least 400, past armour) with a large explosion. `mine-look.ts` draws the charge with its blinking light. The panel's
CHARGE (`chargeSpecs`) shows the wait in seconds and waits for a tap on an enemy building (*"Tap an enemy
building"*, or *"Only an enemy building can be blown up"*).
