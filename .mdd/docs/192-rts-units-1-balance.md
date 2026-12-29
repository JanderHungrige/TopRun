---
id: 192-rts-units-1-balance
title: RTS Commander Units I - Counters in the Fight Lab, Unlocks Over the Desert Missions
edition: TopRun
depends_on: [188-rts-flamers-mortars, 189-rts-carrier-flak, 153-rts-balance-kit, 172-rts-roles-balance, 179-rts-campaign-balance]
relates: [187-rts-height-maps, 190-rts-skirmish]
source_files:
  - src/data/rts/counters.ts
  - src/data/rts/missions.ts
  - src/data/rts/commander-kinds.ts
routes: []
models: []
test_files:
  - tests/unit/rts-counters.test.ts
  - tests/unit/rts-campaign-maps.test.ts
  - tests/unit/rts-campaign-balance.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, balance, counters, fight-lab, unlocks, campaign, ground-command]
path: Game/RTS/Balance/UnitsOne
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Commander Units I — Balance

## Counters (fight lab, doc 153)
The four new units are **specialists** like the sniper and the buggy (doc 172): each has a job, and the fight lab
holds them to the counters listed for them (an exchange of at least 1.2 at equal value; soft counters turned by twice
the money, hard ones not), not to the even band against every kind. The open-ground lab is not where a mortar or a
flame team earns its keep (behind walls, against cover, over cliffs), so their counters are the fights they are made
for, and the fights they must lose so that something answers them.

Measured (2026-12-29, the lab's six seeds at 900 minerals a side; *ex* the exchange, *money* how many of the six
fights the loser wins with twice the budget — a soft counter needs 4 or more, a hard one 2 or fewer):
| Winner | Loser | Kind | ex | money | Why |
|---|---|---|---|---|---|
| flamer | rifleman | soft | 1.75 | 6/6 | fire burns several figures at once, and cover does not help |
| flamer | warrior | soft | 3.11 | 6/6 | a swarm of claws runs into the fire |
| flamer | brawler | soft | 3.91 | 5/6 | fire into the pack |
| tank | flamer | soft | 3.63 | 6/6 | armour against small quick flames, and a gun that outranges them |
| mortar | rifleman | soft | 2.53 | 6/6 | shells burst among a slow squad from beyond its rifles |
| mortar | lobber | soft | 1.29 | 6/6 | shells from beyond the throwers' reach |
| mortar | spitter | soft | 2.33 | 6/6 | shells among slow acid beetles from beyond their reach |
| warrior | mortar | soft | 1.31 | 6/6 | fast claws inside the minimum range |
| tank | mortar | soft | 2.68 | 6/6 | armour shrugs off shells, and a large body inside the minimum range |
| carrier | rifleman | soft | 1.98 | 6/6 | armour 3 against rifles, and an MG into the squad |
| rocket | carrier | soft | 3.03 | 6/6 | rockets into a large body |
| flakTank | glider | hard | 17.6 | 0/6 | twin cannons made for fliers |
| flakTank | kite | hard | 9.21 | 0/6 | the same, into the scrap gliders |
| flakTank | skimmer | hard | 6.61 | 0/6 | the same, into the light skimmers |
| flakTank | gunship | hard | 12.1 | 0/6 | the bonus against a large flier that cannot shoot back |

**What the lab changed.** The mortar started at 14 a figure, cooldown 3.2, splash 1.0 and lost to the lobbers (0.75)
it was meant to beat, and to nearly everything in the open. Tried (mortar > lobber / rifleman > mortar / warrior >
mortar): 18·3.2·1.2 → 1.20 / 0.43 / 1.40; 18·2.8·1.2 → 1.27 / 0.33 / 1.26; 20·2.8·1.3 → 2.14 / 0.23 / 1.12; 16·2.6·1.2 →
1.05 / 0.37 / 1.42. Kept **18, cooldown 3.0, splash 1.2**: it beats slow infantry clumps from range and loses to fast
claws and to armour — the siege gun's place in StarCraft (it wins against marines that walk at it and loses to what
closes in fast or shrugs it off). So the planned *rifleman > mortar* turned round (*mortar > rifleman*), and *warrior >
mortar* is soft, not hard (twice the mortars win). Against the rest the mortar stays weak in the open (brawler 0.58,
tank 0.37, lancer 0.51, seer 0.99): it needs a front.

Other pairs, for the record (not held): flamer > spitter 2.79, flamer > lancer 1.51, flamer > stomper 0.35; carrier >
warrior 0.64, > brawler 0.42, > tank 0.40, > lancer 0.83 — the carrier is a taxi with an MG, not a fighter.

A flak tank cannot shoot at the ground, so every ground unit beats it by rule (no entry needed).

## Unlocks over the desert missions (doc 179)
| Mission | Adds |
|---|---|
| c1m2 *Hold the Line* | the flame team (against the Warpacks' brawler packs at the line) |
| c1m3 *Black Gold* | the infantry carrier (with the depot) |
| c1m4 *The Ringleader* | the mortar team (with the armoury) |
| c1m5 *The Glass Desert* | the flak tank (the Stewards' skimmers come) |

The mission scene shows them under "new" in the briefing as it does every unlock. The campaign bot (doc 179) does not
train them yet, so the campaign bands are unchanged; it and the skirmish bot learn the whole new roster in wave 19.

## Tests
- `rts-counters.test.ts`: the four join the specialists; their listed counters hold, soft ones turned by money and hard
  ones not.
- `rts-campaign-maps.test.ts`: each of the four is unlocked once, in the mission above.
- The campaign, bot match and family band tests keep passing unchanged.

