---
id: 267-rts-cold
title: RTS Cold and Heat - Units Carry Warmth and Slow Down Without It, Heat Plants Burn Fuel, Field Kitchens, Fire Drums, Blizzards, Ground the Stewards Keep Mild
edition: TopRun
depends_on: [133-rts-fuel, 128-rts-supply-power, 223-rts-thickets, 162-rts-steward-glow]
relates: [268-rts-ice, 269-rts-sleepers, 270-rts-winter-maps, 271-rts-winter-campaign, 273-rts-winter-art, 274-rts-hewers]
source_files:
  - src/data/rts/cold.ts
  - src/game/rts/cold.ts
  - src/game/rts/heat.ts
  - src/game/rts/blizzard.ts
  - src/game/rts/match-step.ts
  - src/game/rts/match-move.ts
  - src/game/rts/match-orders.ts
routes: []
models: []
test_files:
  - tests/unit/rts-cold.test.ts
  - tests/unit/rts-heat.test.ts
  - tests/unit/rts-blizzard.test.ts
data_flow: writes-existing
last_synced: 2027-01-01
status: in_progress
phase: 1
mdd_version: 11
tags: [rts, winter, cold, heat, fuel, field-kitchen, blizzard, ground-command]
path: RTS/Terrain/Cold and Heat
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Cold and Heat

## Purpose
World 4's own rule. Owner, 2027-01-01: *"Hier sollten wir auch Wärme produzieren müssen. Und es gibt Feuereinheiten. Mit denen im Umkreis fühlen sich
Einheiten wohler und kommen normal schnell voran. Ansonsten langsamer."* — and *"Ja"* to the design below. The desert was open, the jungle hid, the steppe
was carried by the wind; the winter asks at every step: **where is the next fire?** The cold never kills. It makes slow.

Only maps of the world `winter` have it (`m.cold`, null elsewhere: the other worlds draw no random number for it and play to the last bit as before).

## Warmth (`src/game/rts/cold.ts`)
Each unit carries its warmth in seconds (`Unit.warm`). Outside every source of heat it falls by one a second times the **bite** of the air; within one it is
back in four seconds. At nought the unit is **cold**: its pace is multiplied. Who sits in a bunker or a carrier warms up; fliers feel nothing.

| who | lasts on foot | lasts on wheels, tracks or large | pace when cold |
|---|---|---|---|
| the commander's | 40 s | 80 s | 0.65 |
| the Swarm | 60 s | 90 s | 0.75 |
| the Warpacks (furs and grease) | 120 s | 120 s | 0.85 |
| the Stewards | never cold | never cold | 1 |
| the Ice Hewers (doc 274) | never cold | never cold | 1; heat is what slows them |

**The bite** is `1 + (−degrees − 10) / 40`, and twice that in a blizzard. Each map starts at a temperature of its own (`MatchMap.degrees`).

**A cold building** of the commander's trains and researches at 0.6 of its pace (`coldPace`): a base is built round its heat.

## Heat (`src/game/rts/heat.ts`)
Twice a second every source stamps its circle into `m.cold.heat` (a cell grid; a cell counts when its middle lies inside). Both sides warm up at any fire.

| source | radius (cells) | notes |
|---|---|---|
| command post | 6 | free, always |
| generator | 3 | what it loses anyway |
| **heat plant** (`heater`, 125 minerals, 25 s, 2 × 2) | 10 | burns 0.25 fuel a second; out when the purse is empty; can be switched off and on |
| **field kitchen** (`kitchen`, 100 minerals, from the command post) | 5 standing for two seconds, 2.5 driving | unarmed, wheels, burns nothing anyone counts |
| **fire drum** (`brazier`, 20 minerals, 4 s, one cell, one walks past it) | 3 | burns three minutes, then it is gone; a row of them is a warm road |
| flame team | 2 | always warm itself |
| burning green (doc 223) | 1.5 | |
| what just fell burning | 3 for 40 s (a building), 2 for 20 s (a vehicle) | the enemy's camp on fire is the warmest place on the map |
| the Warpacks' main, pits | 5 | their bonfires (free battles; the campaign's winter has none) |
| the Swarm's hive, nests | 4 | bodies |
| the Stewards' lit ground (doc 162) | the lit cells | see below |

**Winter only:** the heater, the brazier and the kitchen can be made only where `m.cold` is (`WINTER_KINDS`; the panels do not list them elsewhere).

**The same fuel builds tanks.** One heat plant burns a light tank's 50 fuel in three minutes and twenty seconds.

**Burn it** (`scrap`, a button on a finished building of ours that is not the command post; asks once more): the building goes up, its price × 0.3 comes back as fuel,
and its fire warms for 40 s. It is no loss in a `noLoss` bonus.

## The mild ground
Where the Stewards' light lies (doc 162) there is no winter: no snow, grass and small flowers, 8 degrees more than outside. Every light source of theirs that falls
(beacon 6, spire 2, any other building 1) makes the **whole map** colder by that many degrees, and its ground freezes over as the light withers. Nobody in the game ever says
that it was them who kept the place alive. The thermometer shows it.
A mission's spires have stood there as long as the beacon: in a winter mission their rounds are lit from the start too (`makeMissionMatch` seeds the glow once more
after it has placed them), so that the land visibly dies where one falls.

## Blizzards (`src/game/rts/blizzard.ts`)
The first comes after 240–330 s, then every 200–320 s, or when a storm caller of the Ice Hewers blows its horn (doc 274); each blows 35 s and is announced 20 s before (the thermometer blinks, Ortega says so). While it blows the bite
doubles; when it has passed all tracks are gone (doc 248's wipe).

**Put out** (`m.cold.doused`, doc 274): a fire the Ice Hewers' snuffers bury in snow is out for a while and cannot burn again until then.

## Fire is seen
A lit heat plant, a drum and a parked kitchen shine through the fog: the player sees a glow over any fire of the enemy's within 30 cells of their own units; the enemy's raids
and every third wave go for the commander's outermost fire instead of its usual target (`brightest`). Warm or hidden.

## What one sees
- Snow melts round every fire, in the ground itself (doc 273): the warm circle needs no line.
- Breath clouds on every squad that stands; rime creeps over a cold unit, and a snowflake stands over it and over cold buildings.
- A selected unit shows a thin blue bar under its health: the warmth it has left.
- **The thermometer** at the top left, where the steppe has its wind vane: the degrees, a falling mark for a minute after they dropped, the blizzard's warning.

## Tests
- `rts-cold.test.ts`: no cold outside the winter world and no random number drawn there; the reserve of each kind, the pace at nought, back in four seconds; riders and bunkers warm;
  fliers and Stewards never cold; the bite by degrees; a cold barracks trains slower.
- `rts-heat.test.ts`: every source's circle; a heat plant takes its fuel and goes out without; switched off it takes none; a drum burns out; a kitchen's two circles; burning it pays fuel
  and is no loss; kinds of winter refused elsewhere; the Stewards' ground warm, colder by a spire's fall.
- `rts-blizzard.test.ts`: the same seed the same weather; announced 20 s before; the bite doubles; raids go for the brightest fire.
