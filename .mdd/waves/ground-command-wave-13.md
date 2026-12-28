---
id: ground-command-wave-13
title: "Wave 13: Height — plateaus, canyons, rivers and bridges"
initiative: ground-command
initiative_version: 13
status: in_progress
depends_on: ground-command-wave-12
demo_state: "Every map has height: the mains stand on plateaus whose cliffs only their ramps cross, canyons are crossed on bridges and rivers at slow fords; the low ground cannot see the high ground unless a unit of its own is on top, a flier is over it or a flare lights it, and firing down gives the shooter away for two seconds; the commander's pioneers blow a bridge (units on it fall) and rebuild it for 150 minerals; all six maps are rebuilt and a seventh, the mesas, is new; cliffs, ramps, canyons, rivers and fords are rendered in Blender per map and bridges stand and fall; the campaign still balances; all of it is live."
created: 2026-12-29
hash: d1d76c92
---

# Wave 13: Height — plateaus, canyons, rivers and bridges

## Demo-State
On the live site (and the dev server before the merge):
- **Plateaus:** each main stands on raised ground. Its south cliff is a sandstone face with strata, cracks, a dark
  varnish at the lip and scree at its foot; its other edges are steep rock slopes. Units go up and down only by its
  ramps; the high ground looks a little lighter.
- **Vision:** from below, the top stays dark in the fog; a unit on top, a flier or a flare shows it. A rifle squad on
  top firing down shows itself for two seconds and is shot back.
- **Canyons and rivers:** deep dry canyons with a rubble floor, rivers in low banks; fords are shallow, gravelled and
  slow (half pace).
- **Bridges:** girder bridges on stone abutments cross canyons and rivers. Pioneers blow one (4 s to set, 3 s fuse),
  and what stands on it falls; they rebuild it for 150 minerals in 20 s. The enemy takes the long way round.
- **Maps:** the dunes, the salt pan, the landing zone, the pass, the vents and the glass desert are rebuilt with height,
  and a seventh map, the mesas, is new (the Swarm's, from the lab until the skirmish of wave 14).
- **Balance:** the campaign bot still wins every mission on Easy and Normal inside its band; the skirmish bands hold.

*(This wave is not complete until this can be manually demonstrated.)*

## Features
| Feature | Doc | Depends on | Status |
|---------|-----|------------|--------|
| Height rules: plateaus, ramps, canyons, rivers, fords, vision | 184-rts-height-terrain | 139, 165 | in progress |
| Bridges: blow and rebuild | 185-rts-bridges | 184, 167 | planned |
| Terrain art: per-map renders, bridges, height tint | 186-rts-terrain-art | 184, 121 | planned |
| The seven maps with height, balanced | 187-rts-height-maps | 184, 185, 179 | planned |

## Order
184 (rules and tests) → 185 (bridges) → 187 (the maps, measured with the bot) → 186 (the art, rendered per map in the
background while the maps settle) → in-game check → live.
