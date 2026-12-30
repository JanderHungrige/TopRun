---
id: ground-command-wave-22c
title: "Wave 22c: The camp — living buildings in several looks, soft lines, lasting tracks, a camp that grows"
initiative: ground-command
initiative_version: 23
status: complete
depends_on: ground-command-wave-22b
demo_state: "On the live site no building stands on a slab of sand, each one comes in several looks (enemies' too), a crew serves the machine gun, a stair of wall or trench cells reads as one slanting line, tracks last for minutes, crates, drums, tents and trodden ways gather where buildings stand together, and the settings offer full or reduced pictures."
created: 2026-12-30
hash: a7e72049
---

# Wave 22c: The camp

From the owner's wishes of 2026-12-30 (in the initiative). An extra wave before 22d (the land) and 23 (the steppe).

## Demo-State
- Two picture qualities per device; reduced is offered after a match that broke off (doc 235).
- Treads, wheels, boots, claws and heavy feet leave their own tracks for minutes; much-used ways wear in (doc 236).
- Every building on bare ground, in three or four looks for the army and two for each enemy; a crew at the guns (doc 237).
- Trenches, walls, fences and sandbags bend (doc 238).
- Clutter and trodden ways gather in a camp by themselves (doc 239).
- Live on the site.

*(This wave is not complete until this can be manually demonstrated.)*

## Features
| Feature | Doc | Depends on | Status |
|---------|-----|------------|--------|
| Full or reduced pictures | 235-rts-picture-quality | 145 | complete |
| Lasting tracks | 236-rts-lasting-tracks | 122, 151 | complete |
| Living buildings | 237-rts-living-buildings | 145, 148, 151 | complete |
| Soft lines | 238-rts-soft-lines | 145, 149, 180, 181 | complete |
| Camp life | 239-rts-camp-life | 151, 236, 237 | complete |

## Open
- **A desert camp picture of its own** (the briefing screen's base): five drafts were shown on 2026-12-30; the owner chooses
  later. The work waits on branch `feat/desert-camp-picture` and does not hold up this wave.

## Decisions (designed here under *"Du entwirfst sie"*)
- A second look is another building that does the same work, not another paint.
- Looks only, throughout: cells, costs, sight and balance stay, and so do saves and replays.
- The enemies' camps bring their clutter in their pictures; only the commander's camp grows by itself.
