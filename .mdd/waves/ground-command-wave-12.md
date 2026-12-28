---
id: ground-command-wave-12
title: "Wave 12: Field works that look right"
initiative: ground-command
initiative_version: 12
status: complete
depends_on: ground-command-wave-11
demo_state: "In a match, sandbag lines are built from real-looking sacks — varied colours, sagging, tied ends, worn and dusty — in four variants, so a long line never repeats, with square bonded piers at ends and corners instead of rings; trenches are dug deep, with plank, corrugated-iron and sandbag revetments, duckboards on rails, posts, a sandbag parapet and dug earth along the rim, in three variants; the bunker comes in four types (dome, casemate, timber-and-earth dugout, steel pillbox), each with a camo net half draped over it and hanging off one side, picked per bunker so neighbours differ; the camo net is a building of its own (3 × 3, from mission 5 on) in desert camo colours under which the commander's units, once they stand still and hold their fire for three seconds, cannot be seen by the enemy until it comes within three cells, and their first shot from hiding opens an ambush (double damage for three seconds); the campaign still balances; all of it is live."
created: 2026-12-28
hash: e4078946
---

# Wave 12: Field works that look right

## Demo-State
On the live site (and the dev server before the merge):
- **Sandbags:** a line is built of sacks that look like sacks — a pillow shape with a gathered, tied end and a seam,
  sagging under the course above, pressed into its neighbours; burlap weave in tan, khaki and faded olive, dust at
  the bottom, a few patched or torn. Four variants per piece, picked by the cell, so a long line never repeats. Ends,
  corners and crossings show a square pier of bonded sacks instead of the old ring. Damaged pieces slump, tear and
  spill sand.
- **Trenches:** a channel dug deeper, its walls held by plank revetments with posts, corrugated iron on stakes or
  stacked sandbags; duckboards on two rails over a muddy floor with puddles; a sandbag parapet on the rim and dug earth
  heaped along it, so the trench sits in the sand; now and then a crate, a shovel, a jerrycan. Three variants per way
  a cell joins; damaged cells cave in.
- **Bunkers:** four types — the dome, a casemate, a timber-and-earth dugout and a steel pillbox — each with its own
  camo net half draped over it, hanging off one side with strips of cloth; a bunker's type follows from where it
  stands, so neighbours differ. Same rules for all four.
- **The camo net:** a building of its own (3 × 3, cheap, no power) that units walk under, covering half to three
  quarters of its square in four shapes (owner after the first pictures; only the covered part hides); in desert camo colours
  (the pilot's scheme on nets is left for later, doc 183).
  The commander's units under it vanish from the enemy once they have stood still and held their fire for three
  seconds, until an enemy unit or building comes within three cells, they move, or they fire — the sniper team's rule
  (doc 169), now for anything under a net. The enemy brains, Brutal too, do not see them. The shot that gives a
  hidden unit away opens an ambush: double damage for three seconds. New in mission 5, named in Brennan's briefing.
- **Balance:** the commander bot still wins every mission on Easy and Normal inside its time band; the net is checked
  in the fight lab (an ambush under a net against a walking pack: won 6 of 6, exchange 1.7; the same army in the open
  lost 6 of 6, 0.72 — without the ambush bonus the nets changed nothing, doc 183).

*(This wave is not complete until this can be manually demonstrated.)*

Owner (2026-12-28): sandbags and trenches *"Die sollen richtig gut aussehen"*; the bunker *"ein Tarnnetz halb
drüberhängen … gerne 4 verschiedene Typen, damit nicht alle gleich aussehen"*; camo nets *"Ja, als Bauwerk"*.

## Features
| # | Feature | Doc | Status | Depends on |
|---|---------|-----|--------|------------|
| 1 | rts-sandbag-art (the sack model, burlap material, bonded piers, four variants, damage; variant picked by cell) | 180-rts-sandbag-art | complete | — |
| 2 | rts-trench-art (deeper trench, revetments, duckboards, parapet and spoil, props, three variants, cave-ins) | 181-rts-trench-art | complete | — |
| 3 | rts-bunker-types (four bunker types with half-draped camo nets; type picked by place) | 182-rts-bunker-types | complete | — |
| 4 | rts-camo-net (the net as a building: rules, hiding, placement, panel, unlock in mission 5, art in the camo scheme, fight-lab check, campaign balance) | 183-rts-camo-net | complete | rts-bunker-types |

## Open Research
- **Hiding exists:** the sniper team hides after `CAMO_AFTER` = 3 s still and unseen while no enemy is within
  `DETECT` = 3 cells (`markHidden`, `src/game/rts/recon.ts`); a shot clears it for any unit (`match-combat.ts`);
  `seesThing` and the enemy brains' `brain-kit` skip hidden units even when a brain sees everything. The net extends
  `markHidden` to any unit under a finished friendly net; `still` must count for those units too.
- **Variants without seams:** a line arm meets its neighbour at the cell edge with the same profile; variants keep
  the edge sacks in the same places and vary colour, sag and the inner sacks, so every variant joins every other.
  The variant is a pure hash of the cell, so it never flickers and needs no save.
- **Sheet sizes:** sandbags grow from 10 to 40 frames, trenches from 32 to 96, the bunker from 2 to 8. The army set
  is 6.9 MB today; the new frames are small (about a cell each), measured after the render. **Measured:** sandbags
  43 KB, trench 269 KB, bunker 115 KB, net 279 KB with its shadow; the Swarm match went over 12 MB and was brought to
  11.2 MB by storing the four big Swarm sheets with lossy alpha (doc 182).
- **The net in the camo scheme:** unit sheets are tinted by a mask pass (doc 121); whether building sheets can use
  the same path is checked in doc 183 (else the net is rendered in the desert scheme). **Outcome:** the desert
  scheme for now; building sheets have no mask pass yet.

## Out of scope
- Fences and walls (owner named sandbags, trenches and the bunker).
- The detail pass for units (wave 13) and new units (waves 15–19).
