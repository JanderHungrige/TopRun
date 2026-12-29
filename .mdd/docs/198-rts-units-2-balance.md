---
id: 198-rts-units-2-balance
title: RTS Commander Units II - Counters in the Fight Lab, Unlocks Over the Desert Missions
edition: TopRun
depends_on: [193-rts-lifter, 194-rts-strafer, 195-rts-mines, 196-rts-commando, 153-rts-balance-kit, 172-rts-roles-balance, 192-rts-units-1-balance]
relates: [179-rts-campaign-balance, 190-rts-skirmish]
source_files:
  - src/data/rts/counters.ts
  - src/data/rts/missions.ts
  - src/data/rts/commander-kinds.ts
  - src/game/rts/match-combat.ts
routes: []
models: []
test_files:
  - tests/unit/rts-counters.test.ts
  - tests/unit/rts-campaign-maps.test.ts
  - tests/unit/rts-lifter-strafer.test.ts
  - tests/unit/rts-mines-commando.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, balance, counters, fight-lab, unlocks, campaign, ground-command]
path: Game/RTS/Balance/UnitsTwo
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Commander Units II — Balance

## Counters (fight lab, doc 153)
Two of wave 15's units fight: the ground-attack plane and the commando team. Both are **specialists** (doc 172), held
only to the counters listed for them, like the sniper, the buggy and wave 14's four (doc 192). The transport
helicopter and the minelayer carry no gun and are not in the lab; a minefield's worth is where it lies (doc 195).

Measured (2026-12-29, the lab's six seeds at 900 minerals a side; *ex* the exchange, *money* how many of the six
fights the loser wins with twice the budget — a soft counter needs 4 or more, a hard one 2 or fewer):
| Winner | Loser | Kind | ex | money | Why |
|---|---|---|---|---|---|
| flakTank | strafer | hard | 5.62 | 0/6 | twin cannons made for fliers, against a plane that has to come close to fire |
| commando | rocket | soft | 1.69 | 6/6 | quick carbines at close range against a slow reload |
| sniper | commando | soft | 4.84 | 6/6 | the long rifle picks off a two-figure team before its carbines reach |
| flamer | commando | soft | 1.93 | 6/6 | fire clears the two figures out of any cover |

**The plane.** In the lab it loses to everything that can shoot up: rifle squads 0.10, rockets 0.07, flak 0.18, the
Swarm's spitters 0.07, the Warpacks' lobbers 0.08, the Stewards' lancers 0.08 — about what the gunship loses (rifles
0.18, rockets 0.07, flak 0.08). Tried a tougher plane (hp 300, armour 2) only on paper: it would out-tank the gunship
for the same price, so it **keeps the gunship's frailty** and its stats stand. Against everything that cannot shoot up
(tanks 129, flame teams 133, warriors 141, brutes 141, walkers 105, seers 141, bulwarks 141) it wins by rule, as every
flier does against ground-only guns. That is its job, as the StarCraft gunship-bomber's: kill armour and buildings
where the anti-air is not, and die where it is. Like the gunship it joins the lab's anti-air check: rifles and
rockets beat it by more than 3.

**The salvo has no splash** (doc 194). With splash 0.8 it caught several figures of a squad and hit a rifle squad
(72) harder than a tank (64), which is backwards for an anti-armour plane; without it a salvo takes 66 off a tank and
far less off a squad.

**The commando team** is a raider, not a fighter: in the open it loses to most things (rifles 0.44, tanks 0.27,
warriors 0.41, brawlers 0.39, lancers 0.39, bulwarks 0.20) and wins only against slow reloads and casters (rockets
1.69, spitters 1.60, seers 2.02). Its worth is its camouflage on the move and its charges (doc 196), which the lab
does not measure. **It never opens fire on a building by itself**: the first charge test had it shoot the pit it had
just mined, which would give it away every time.

## Unlocks over the desert missions (doc 179)
| Mission | Adds |
|---|---|
| c1m3 *Black Gold* | the minelayer (with the depot and the armoury) |
| c1m5 *The Glass Desert* | the commando team (with the lab) |
| c1m6 | the transport helicopter and the ground-attack plane (with the airfield) |

The campaign and skirmish bots do not train the new units yet (wave 19), so the campaign bands are unchanged.

## Tests
- `rts-counters.test.ts`: the plane and the commando join the specialists; their listed counters hold, soft ones
  turned by money and hard ones not; rifles and rockets beat the plane by more than 3.
- `rts-campaign-maps.test.ts`: each of the four is unlocked once.
- The campaign, bot match and family band tests keep passing unchanged.
