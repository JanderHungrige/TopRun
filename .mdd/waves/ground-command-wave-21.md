---
id: ground-command-wave-21
title: "Wave 21: The enemies' defences and detail pass — static defences per family, the hive re-rendered, the nineteen older enemies in full detail"
initiative: ground-command
initiative_version: 21
status: complete
depends_on: ground-command-wave-20
demo_state: "In a skirmish on the live site each family guards its base with its own static defences — the Swarm's lasher and stalk, the Warpacks' redoubt and skyhook, the Stewards' ward and corona — that the commander's siege units have to break; the hive buildings show the cone fix and their own shadows; the nineteen older enemy units show their detail pass at 96 px; the portraits match; all of it is live."
created: 2026-12-29
hash: 79866934
---

# Wave 21: The enemies' defences and detail pass

## Demo-State
- A skirmish (dev server, then live) against each family shows its static defences (doc 218) at its base and behind
  its front — a ground defence and an anti-air one per family — built by the family's brain, with rubble where the
  Warpacks leave it and the Swarm's none.
- The hive, nest and tap show the re-render with the cone fix and their own shadow sheets.
- The nineteen older enemy units show their detail pass (doc 219) at the match's zoom and pinched in; the portraits
  panel matches.
- `rts-art-sets` and `rts-enemy-defences` pass; the tournament's bands are recorded in doc 218.
- Live on the site.

*(This wave is not complete until this can be manually demonstrated.)*

## Features
| Feature | Doc | Depends on | Status |
|---------|-----|------------|--------|
| The enemies' static defences: data, brains, art | 218-rts-enemy-defences | 129, 216 | complete |
| The detail pass, the enemies: three kits, nineteen units, portraits | 219-rts-detail-enemies | 217, 150, 159, 166 | complete |

## Order
Defence data and the fortify brain step with tests → the six defence buildings in Blender and the hive re-render →
the three wear kits and the nineteen units (previews, then the full renders in the background) → the portraits → the
tournament (steady and casual bots) → in-game check (dev server) → live.

## Decisions (the owner's answers of 2026-12-29 cover it)
- *"Auch alle Gegner"*: the detail pass covers every older enemy unit, not only the commander's.
- Static defences per family were carried here from doc 216 (a full turtle held on Normal; the siege units had
  nothing to do).
- Rules, sizes, poses and sheet layouts of the nineteen are unchanged; only the defences touch balance, measured by
  the tournament.
