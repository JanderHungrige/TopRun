---
id: ground-command-wave-22
title: "Wave 22: World 2, the jungle — the green that hides and burns, six jungle maps and missions, Camp Patience, the jungle reel and ribbon"
initiative: ground-command
initiative_version: 22
status: complete
depends_on: ground-command-wave-21
demo_state: "On the live site the desert won opens the jungle tab: six jungle missions against the Swarm and the Warpacks on six jungle maps, where units hide and slow in the green, flame teams and incendiary shells burn it and the fire spreads; Camp Patience greets the commander, and winning the jungle plays its darker Frontier Reel and the Jungle Frontier Ribbon ceremony."
created: 2026-12-29
hash: ac0251ab
---

# Wave 22: World 2, the jungle

## Demo-State
- A jungle mission (dev server, then live): the jungle ground, trees and green; a rifle squad in the green is hidden
  from the Swarm until it comes within two cells, and slows; a flame team's BURN order sets the green alight, the fire
  spreads in tongues and leaves burnt ground; after Incendiary Shells the mortar does it too.
- The campaign map: the desert won, the JUNGLE tab opens its six missions on a jungle map; the briefings, the
  objectives (with the new burn objective) and the radio in both languages.
- Camp Patience in three lights; the jungle reel and the ribbon ceremony after the jungle is won (admin route).
- The skirmish lists the six jungle maps.
- `rts-thickets`, `rts-jungle-maps`, `rts-jungle-missions` and the rest pass; the bot's balance on the jungle missions
  is in doc 226.
- Live on the site.

*(This wave is not complete until this can be manually demonstrated.)*

## Features
| Feature | Doc | Depends on | Status |
|---------|-----|------------|--------|
| The green: hides, slows, burns; the Burn order; Incendiary Shells | 223-rts-thickets | 184, 139, 162, 169 | complete |
| The jungle set: ground, trees, the green, burnt stumps, crystals in moss; jungle terrain | 224-rts-jungle-art | 145, 151, 186, 223 | complete |
| Six jungle maps | 225-rts-jungle-maps | 174, 184, 187, 223 | complete |
| The jungle campaign: six missions, the burn objective, world tabs, world order | 226-rts-jungle-campaign | 173, 175–177, 179, 223, 225 | complete |
| Camp Patience, the jungle reel and ribbon | 227-rts-jungle-cinema | 220–222, 226 | complete |

## Order
The green's rules with tests → the jungle set in Blender (ground, props, resources) and the map's world in the game →
one jungle map with its terrain render, the look sent to the owner → the other five maps and their renders (in the
background) → the six missions, the burn objective, the campaign map's tabs and the save → Camp Patience, the reel and
the ceremony on Couch (in the background) → the bot's balance pass → in-game check (dev server) → live.

## Decisions (designed here under the owner's *"Du entwirfst sie"* and the arc)
- The jungle's own play is the green (doc 223), not new units: every commander unit already exists; the world is a new
  landing whose kit grows over six missions (doc 226), and the commander gets one new research, Incendiary Shells.
- Enemies: the Swarm in missions 1–4 (the desert campaign promised it the jungle), the Warpacks in 5–6.
- The story's notch: Camp Patience, the "clearing" of the jungle, a wearier Brennan and a strained announcer (doc 227).
- Balance (doc 226): Easy and Normal won on every seed inside the par; mission 2's hold is eased on Hard and Brutal
  only (the hive's pay ×0.75, a later and slower start) — Hard 2/4, Brutal 0/4, the order of difficulties kept.
- Found in the in-game check and fixed: the green planted in rows (a better cell hash, bushes strayed and sized),
  flames on burning bushes too small (`drawBushFire`), a tree on every blocked cell (one per crown now), Camp
  Patience's night tent glow (its own soft light).
- Found in the live check and fixed (later deploys): the skirmish's camera started in the south-west on every map, so
  on `heart` and `stilts` it opened on fog beside the base; every match now starts on the HQ, the view kept on the
  map (`startCamera`, doc 225); and the desert's brown under the ground tiles showed as a light hairline down the
  jungle at cell 32 (`groundFill`, doc 224).
