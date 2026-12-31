---
id: 260-rts-grass-wind
title: RTS Grass and Wind - The Steppe's Tall Grass Hides Men, Fire Runs with the Wind, Smoke Shells, Dust on the Horizon
edition: TopRun
depends_on: [223-rts-thickets, 139-rts-fog, 169-rts-recon, 134-rts-tech-tree]
relates: [263-rts-steppe-maps, 264-rts-steppe-campaign, 266-rts-steppe-art]
source_files:
  - src/data/rts/greens.ts
  - src/game/rts/thickets.ts
  - src/game/rts/wind.ts
  - src/game/rts/smoke.ts
  - src/game/rts/horizon.ts
  - src/game/rts/fog.ts
  - src/data/rts/research.ts
  - src/scenes/rts/match-commands.ts
  - src/render/rts/wind-look.ts
  - src/game/rts/gusts.ts
  - src/render/rts/puffs.ts
  - src/render/rts/flame-sprites.ts
  - src/render/rts/bush-fire.ts
routes: []
models: []
test_files:
  - tests/unit/rts-wind.test.ts
  - tests/unit/rts-smoke.test.ts
  - tests/unit/rts-thickets.test.ts
  - tests/unit/rts-flames.test.ts
data_flow: writes-existing
last_synced: 2026-12-31
status: complete
phase: 1
mdd_version: 11
tags: [rts, steppe, grass, wind, fire, smoke-shells, dust, fog-of-war, ground-command]
path: RTS/Terrain/Grass and Wind
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Grass and Wind

## Purpose
World 3's own rule. The desert was open, the jungle hid everything and slowed it. The steppe is wide: you see far, and
what you do is carried by the **wind**. Tall grass hides men but not machines, a fire in it runs where the wind blows,
smoke drifts with it, and a column on the move raises dust that is seen from far away. The player who reads the wind
picks the side to attack from.

## Tall grass (the green of the steppe)
The same cells as the jungle's green (`thickets`, `Ground.brush`, doc 223) with the world's own numbers
(`GREENS: Record<World, GreenRule>` in `src/data/rts/greens.ts`; the desert keeps the jungle's):

| | jungle | steppe |
|---|---|---|
| hides | every ground unit | infantry and creatures on foot, never a vehicle or a big creature |
| seen into from | 2 cells | 2 cells |
| pace in it | 0.6 | 0.9 |
| a cell burns | 8 s | 4 s |
| spreads after | 3 s | 1 s |
| chance per neighbour | 0.3 | by the wind (below) |
| burnt ground | stays open | grows back after 200 s |

Whoever fires out of the grass gives itself away as in the jungle.

## The wind (`src/game/rts/wind.ts`)
- Only maps of the steppe have one (`m.wind`, null elsewhere: the other worlds draw no random number for it).
- One of eight directions and a force: 0 calm, 1 breeze, 2 strong. It holds for 80 to 140 s, then turns by at most a
  quarter and changes its force by at most one. What comes next is settled 20 s before: the wind vane shows it, so a
  fire can be planned.
- **Fire:** each of the eight neighbours of a burning cell catches by how much it lies downwind. Breeze: downwind 0.8,
  half downwind 0.55, across 0.22, upwind 0.04. Strong: 0.92, 0.7, 0.18, 0; and sparks fly over one bare cell downwind (0.3).
  Calm: 0.28 to the four sides, like the jungle.
- **Whose fire:** as in doc 223: the one who lit it; it burns friend and foe alike, 6 damage a second.
- The Warpacks' torches light the grass too (they always could); the enemy never waits for the wind.
- **Burning buildings** (doc 145) wear the same flames; each of the three burning spots sends up a soft plume that leans downwind and pales, so it shows on dark ground too.
- **Dust:** the plume of a column behind the fog is a cloud of 34 puffs over its whole length that frays out downwind, no string of beads.
- **Its look** (jungle and steppe alike): painted flames (`flame-sprites.ts`: three kinds, a loop of fourteen frames painted from climbing noise, stamped), two or
  three a cell, each of its own size and beat, leaning with the wind, with sparks; the smoke lies over everything that stands on the land and drifts downwind.
  Behind the front the ground is soot, run together without a grid, with white ash here and there. Burning buildings wear the same flames.

## Smoke Shells (research, the lab)
- `smoke`: 150 minerals, 75 fuel, 60 s, one level; only where the campaign unlocks it (world 3, mission 3), always in the
  skirmish. Mortar teams and artillery get the order **SMOKE**: one shell at a point within their range, 25 s apart.
- A cloud of radius 2.8 cells for 16 s. Ground units of **both** sides inside it are seen only from within two cells
  (like the green), and it thins out at its end. It drifts with the wind, 0.35 cells a second at a breeze, 0.6 at a strong wind.
- Drawn as soft grey puffs above the units; what the enemy cannot see it cannot aim at. The enemy does not use it.

## Dust on the horizon (`src/game/rts/horizon.ts`, looks only)
Four or more enemy ground units marching together in the fog raise a plume of dust. It is seen from 26 cells away over
the fog (the shroud too), drawn as a pale leaning column at the group's middle, and as a faint smudge on the minimap.
It says where and roughly how many, not what. Units standing still, in the grass or on foot in twos raise none. It is
worked out twice a second from the units and never touches the simulation. The first plume of a mission gets a radio line.

## Player's view
- **The wind vane** at the left of the top bar: a small windsock that points where the wind blows to, its bars showing the
  force; in the last 20 s before a turn a paler one shows the next.
- Grass sways with the wind's direction and force; gusts run over the fields as lighter bands.

## Test plan
- `rts-wind.test.ts`: only the steppe has wind; the same seed gives the same wind; it turns by at most a quarter; the next one
  is known 20 s ahead; the chance is highest downwind and never above 1; in a strong wind sparks cross one bare cell; over
  many seeds a fire in a field reaches further downwind than upwind; the desert's and jungle's random numbers are untouched.
- `rts-thickets.test.ts`: the jungle's numbers unchanged; a rifle squad hides in the steppe's grass, a tank does not; burnt grass is back
  after 200 s and not before.
- `rts-smoke.test.ts`: refused without the research, without a mortar or gun, out of turn; the cloud hides both sides' ground units
  and no flier, drifts with the wind and ends.
- `rts-horizon.test.ts`: four marching units raise one plume, three none; standing ones none; two groups two; seen ones none.
