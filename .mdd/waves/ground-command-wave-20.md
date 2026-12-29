---
id: ground-command-wave-20
title: "Wave 20: The detail pass, the commander — the twelve older units rebuilt with gear, stowage and wear"
initiative: ground-command
initiative_version: 20
status: complete
depends_on: ground-command-wave-19
demo_state: "In a skirmish on the live site the engineer, rifleman and squad leader, rocket team, medic team, sniper team, mining crawler, light tank, artillery, scout buggy, ambulance, Stomper and gunship show their rebuilt Blender art — harness, pouches, tools, stowage, cables, bolts, chipped paint, dust and mud — at the match's zoom and pinched in, in their camo, with shadows and masks lining up; the portraits match; one match's download stays under 20 MB; all of it is live."
created: 2026-12-29
hash: fd93abb1
---

# Wave 20: The detail pass, the commander

## Demo-State
- A skirmish (dev server, then live) shows the twelve older commander units rebuilt (doc 217): every figure with the
  shared gear-and-wear kit, every vehicle with stowage, tools, rails, bolts and wear; the wave 14–15 figures share the
  figure kit and look of a piece with them.
- The portraits panel shows the rebuilt units.
- `rts-art-sets` passes: every sheet parses, the rebuilt ones at 96 px a cell, one match under 20 MB.
- Live on the site.

*(This wave is not complete until this can be manually demonstrated.)*

## Features
| Feature | Doc | Depends on | Status |
|---------|-----|------------|--------|
| The detail pass, the commander: kit, twelve units, portraits | 217-rts-detail-commander | 146, 171, 191, 197 | complete |

## Order
The kit (`gear_wear.py`, `gear_detail.py`, `detail.py`) → previews of each unit against its old picture →
the full renders in the background → the test → in-game check (dev server) → live.

## Decisions (no question round: the owner's answers of 2026-12-29 cover it)
- Full detail at once (*"Gleich voller Detailgrad"*), designed here (*"Du entwirfst sie"*).
- The light tank keeps wave 1's approved look; its detail is added on, not redesigned.
- Rules, sizes, poses and sheet layouts are unchanged; balance is untouched.
