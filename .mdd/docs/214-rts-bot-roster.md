---
id: 214-rts-bot-roster
title: RTS Full Test - The Commander Bot Plays the Whole Roster, by What It Has Seen
edition: TopRun
depends_on: [126-rts-bot-match, 137-rts-tech-balance, 172-rts-roles-balance, 187-rts-height-maps, 189-rts-carrier-flak, 193-rts-lifter, 196-rts-commando]
relates: [215-rts-full-test-harness, 216-rts-full-test-report]
source_files:
  - src/game/rts/bot-mix.ts
  - src/game/rts/bot-carry.ts
  - src/game/rts/bot-tech.ts
  - src/game/rts/bot-commander.ts
routes: []
models: []
test_files:
  - tests/unit/rts-bot-roster.test.ts
  - tests/unit/rts-bot-roles.test.ts
  - tests/unit/rts-bot-match.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, ai, bot-playtest, commander, unit-mix, transport, mines, commando, full-test, ground-command]
path: Game/RTS/Balance/BotRoster
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Full Test — The Bot Plays the Whole Roster

## Purpose
The playtests' commander bot (docs 126, 137, 172) is the "competent average player" the balance is measured with. It
trained ten of the commander's seventeen fighting kinds — riflemen, rockets, medics, snipers, tanks, artillery,
buggies, ambulances, the Stomper and gunships — so the enemies' new units (waves 16–18) were only ever tested against
part of the army, and seven kinds had no measured use at all. The RTS report asks for the use of every unit by an
optimised bot army; for the full test the bot learns the rest, by what it has seen of the enemy, as the enemy brains
do (docs 201, 206, 211).

## What it sees (`bot-mix.ts`, `scout`)
Each think the bot counts the enemy units it sees and keeps the most it has seen at once: **fliers** (armed),
**infantry** (on foot, no workers, not large), **armour** (vehicles and large ground units), and armed enemy
**defences**.

## The shares (`bot-mix.ts`; after doc 172's roles, before the plain mix)
| kind | at | when |
|---|---|---|
| flamer | barracks | the armoury stands, six enemy infantry seen: one for three rifle squads |
| mortar | barracks | the lab stands, two defences or ten infantry seen: one for four squads, three at most |
| commando | barracks | the lab stands: one, two from minute 15 |
| flak tank | depot | one for two enemy fliers seen, three at most |
| minelayer | depot | the armoury stands: one |
| carrier | depot | the armoury stands: one for six squads, two at most |
| strafer | airfield | after its two gunships: one, two once four enemy armour were seen |
| lifter | airfield | after the strafers: one |

The airfield trains nothing once it has all of these (`nextUnit` returns null).

## The specialists at work (`bot-carry.ts`)
- **Carriers and the lifter** take idle rifle, rocket and flamer squads within 8 cells aboard at home; on the attack a
  loaded one drives at the enemy base and lets its riders out within 6 cells of a seen enemy, or when it is down to
  half its health.
- **The minelayer** lays a field at the top of the home ramp (8 cells out toward the enemy, doc 187) whenever it
  stands idle between attacks and no field of its own lies there.
- **The commando** sneaks to the nearest known enemy production building (barracks, depot, airfield, nest, pit,
  yard, chamber, cradle) and blows it up.
- All four go their own ways: the army's attacks leave them out.

## Tests (`rts-bot-roster.test.ts`)
- The bot keeps the most enemy fliers, infantry and armour it has seen at once.
- A flamer for three rifle squads once six infantry were seen and the armoury stands; a mortar against defences;
  then a commando.
- Flak tanks by the fliers seen, then a minelayer and a carrier for six squads.
- A strafer (two against armour), then a lifter.
- A carrier takes idle squads aboard at home and lets them out near the enemy on the attack.
- An idle minelayer mines the top of the home ramp between attacks, not during one.
- An idle commando goes for the nearest known enemy production building.
