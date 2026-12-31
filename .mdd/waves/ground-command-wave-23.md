---
id: ground-command-wave-23
title: "Wave 23: World 3, the steppe — grass, wind and fire, a base cut off, two enemies who stand together, maps of up to 96 cells, Camp Confidence"
initiative: ground-command
initiative_version: 23
status: in_progress
depends_on: ground-command-wave-22e
demo_state: "On the live site world 10 stands on the globe behind the jungle: six steppe missions on maps of up to 96 cells where infantry hides in tall grass and fire runs with the wind, an outpost that must be reached and kept, and two enemy families that attack together; Camp Confidence, two reels, a ribbon and the crew in the steppe's camouflage frame it."
created: 2026-12-31
hash: 5c22ae13
---

# Wave 23: World 3, the steppe

## Demo-State
- A steppe mission: grass sways with the wind, the vane shows it and what comes next; a flame team lights the grass and the fire runs downwind
  through the field and stops at the mown lane; infantry in the grass is hidden, a tank is not; a mortar's smoke drifts over an advance;
  dust in the fog tells of a column.
- *Cut Off*: the outpost fights under siege on its own; at contact it is ours.
- *Common Cause* and *The Horizon*: two camps, two armies, one attack.
- The skirmish: six steppe maps, two enemies on three of them.
- Camp Confidence in three lights, both reels, the ribbon ceremony, the crew's faces.
- All tests pass; the bots' balance is in doc 264. Live on the site.

*(This wave is not complete until this can be manually demonstrated.)*

## Features
| Feature | Doc | Depends on | Status |
|---------|-----|------------|--------|
| Tall grass, wind, fire that runs, smoke shells, dust on the horizon | 260-rts-grass-wind | 223, 139, 169 | complete |
| Two families allied | 261-rts-two-enemies | 154, 126 | complete |
| The outpost: reach and keep | 262-rts-rescue | 173, 176 | complete |
| Six steppe maps, up to 96 cells | 263-rts-steppe-maps | 184, 240, 260 | complete |
| The steppe campaign, world 10 | 264-rts-steppe-campaign | 226, 253, 260–263 | complete |
| Camp Confidence, reels, ribbon, faces, sound | 265-rts-steppe-cinema | 220–222, 245, 259 | complete |
| The steppe's art and land | 266-rts-steppe-art | 224, 242, 243, 254 | complete |

## Order
Docs → the rules with tests (grass and wind, two families, the outpost) beside the Blender land set (in the background) → the maps, the terrain
export and renders → missions, balance → faces, camp and reels (Couch and Blender, in the background; **shown to the owner before live**) → in-game check → live.

## Decisions
- No new unit: the steppe's play is wind, width and company (as the jungle's was the green).
- Two families are both side 1 with a purse each; no third side.
- The steppe's camouflage is the owner's pick: soft clouds of sand, stone, olive and umber (docs 265, 266).
- Also in this wave: leaving a skirmish returns to the world it was opened from (doc 264).
