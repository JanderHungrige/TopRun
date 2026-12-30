---
id: ground-command-wave-22e
title: "Wave 22e: The front line — voices, building sites, trenches one can man, and worlds 8 and 9"
initiative: ground-command
initiative_version: 25
status: complete
depends_on: ground-command-wave-22d
demo_state: "On the live site the desert and the jungle are worlds 8 and 9 on the globe, every map ends in mountains, gorges, rivers or deep forest instead of a straight line, buildings go up behind scaffolding, squads stand down in a trench they were sent into, the commander's defences show us their backs, menus show pictures and prices, and the troops answer with a face and a line."
created: 2026-12-31
hash: 9fa2ca2d
---

# Wave 22e: The front line

From what the owner noticed while playing, 2026-12-30 and 31. The third extra wave before 23 (the steppe).

## Demo-State
- The newsreel and its announcer in realistic pixel art; every kind of unit and building answers with its own face
  (docs 221, 245).
- Menus with pictures and prices, a crawler that is seen to fill up, a storm that wipes the ground (docs 246–248).
- Building sites with a frame, scaffold and crane; one that was left can be gone on with (docs 249, 251).
- Production, power and housing are recognised at a glance: one look a kind with small differences (doc 250).
- Trenches are manned and left on an order, and the squads stand in them; bunker, MG nest, flak and tower face the enemy
  (docs 252, 255, 256).
- Worlds 8 and 9 on the globe (doc 253). Maps that end in the land itself (doc 254).
- Goals fold away, groups by a tap, rally points (docs 257, 258).
- Live on the site.

*(This wave is not complete until this can be manually demonstrated.)*

## Features
| Feature | Doc | Depends on | Status |
|---------|-----|------------|--------|
| The newsreel in the style of the films | 221-rts-newsreels | 220, 97, 64 | complete |
| Field voices | 245-rts-field-voices | 233, 33 | complete |
| Picture buttons | 246-rts-picture-buttons | 138, 231 | complete |
| Crawler load | 247-rts-crawler-load | 171, 148 | complete |
| Dust storm | 248-rts-dust-storm | 236, 143 | complete |
| Building sites | 249-rts-building-sites | 145, 237 | complete |
| Sister buildings | 250-rts-sister-buildings | 237, 145 | complete |
| Site help | 251-rts-site-help | 127, 249 | complete |
| Trench duty | 252-rts-trench-duty | 129, 181 | complete |
| Worlds 8 and 9 | 253-worlds-8-and-9 | 177, 226 | complete |
| Map rims | 254-rts-map-rims | 186, 240, 241, 242 | complete |
| Defences from behind | 255-rts-defences-from-behind | 149, 182 | complete |
| Trench poses | 256-rts-trench-poses | 252, 217 | complete |
| Tidy screen | 257-rts-tidy-screen | 143, 176 | complete |
| Rally points | 258-rts-rally-points | 127, 252 | complete |

## Fixed on the way
- **The black line** (owner, on the first desert map): the prints of crawlers on their mining route added up to hard, nearly
  black strokes. A worn way now turns to packed earth (doc 236). In the same search went two dark ruts across every ramp,
  thin needles at some loose stones of the desert and the hard shade of the crescent dunes (docs 241, 243).
- A building whose picture was still on its way showed as a grey box for a moment; its site is drawn meanwhile, and the
  pictures are fetched ahead (doc 249).

## Decisions (designed here under *"Du entwirfst sie"*)
- Worlds keep their own count in the code (1, 2); only what the player sees counts on from the campaign.
- The land beyond a map's edge is looks only: no rule reads it.
- The looks taken out (other buildings, defences that face the camera) are kept in `tools/blender/rts/later/`.
