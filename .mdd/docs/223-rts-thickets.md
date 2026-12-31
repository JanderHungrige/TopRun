---
id: 223-rts-thickets
title: RTS Thickets - The Jungle's Green Hides and Slows, Fire Burns It (Spread, the Burn Order, Incendiary Shells)
edition: TopRun
depends_on: [184-rts-height-terrain, 139-rts-fog, 162-rts-glow, 169-rts-recon]
relates: [224-rts-jungle-art, 225-rts-jungle-maps, 226-rts-jungle-campaign]
source_files:
  - src/data/rts/match-map.ts
  - src/game/rts/terrain-types.ts
  - src/game/rts/terrain.ts
  - src/game/rts/thickets.ts
  - src/game/rts/fog.ts
  - src/game/rts/match-move.ts
  - src/game/rts/match-combat.ts
  - src/game/rts/match-orders.ts
  - src/data/rts/research.ts
  - src/scenes/rts/match-commands.ts
  - src/scenes/rts/match-panel.ts
routes: []
models: []
test_files:
  - tests/unit/rts-thickets.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, jungle, thicket, cover, fire, burn, vision, fog, research, incendiary, ground-command]
path: RTS/Terrain/Thickets
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Thickets

## Purpose
World 2 is the jungle (wave 22). The desert's ground was open sand, rock and height; the jungle adds the **green**: thick
undergrowth that hides what stands in it, slows what walks through it and burns. It gives the world its own play —
ambushes out of the green, scouting with flares and fliers, and the choice to burn it down — and it carries the story's
next step: the Fleet clears the jungle with fire (doc 227). Designed here (the owner's *"Du entwirfst sie"* for the
waves after the full test); no new unit is needed.

## Data
`Terrain.thickets?: CellRect[]` (inclusive, like rocks). Only open ground carries green: a thicket rectangle over a
cliff, ramp, canyon, river, ford or bridge cell leaves that cell bare. Big trees are the map's `rocks` (blocked, drawn as
trees on a jungle map, doc 224).

`terrainOf` adds to the match's `Ground`:
- `brush: Uint8Array` — per cell `0` bare, `1` green, `2` burning, `3` burnt;
- `fires: Fire[]` — the burning cells: `{ i, t, side, spread }` (cell, seconds left, the side whose fire it is, whether
  it has spread yet).

## Rules
- **Slow.** A ground unit in a green or burning cell moves at `THICKET_PACE = 0.6` (multiplied with a ford's and the war
  cry's pace). The Swarm's creatures are at home in the jungle and keep their pace.
- **Hidden in the green.** A green cell is seen only from within `THICKET_SEE = 2` cells of the one who looks, from any
  level; a flier, a flare and a reveal (doc 184) see it from anywhere in their reach. What stands in the green is hidden
  from further away; from inside, the green sees out as usual. A burning cell is lit by its fire and seen as open ground.
- **Firing gives the green away.** A ground unit that fires from a green cell is shown to its target's side for
  `REVEAL = 2` s (the high ground's rule, doc 184, extended).
- **No building** on green or burning cells; burnt cells are open ground.
- **Fire.** A green cell catches fire when
  - a flame weapon (`burns`: the commander's flame team, the Warpacks' torchers) hits in it — every green cell within
    its splash;
  - an explosive weapon (doc 162's `explosive`: splash, cannon, rocket) of the commander hits in it once *Incendiary
    Shells* is researched — every green cell within its splash, at least the cell hit;
  - a fire next to it spreads.
  (How flames, smoke and burnt ground look since wave 23: doc 260.)
  A fire burns `BURN = 8` s. Every ground unit in a burning cell, of any side, takes `FIRE_DPS = 6` a second (armour
  does not help; fliers and buildings are not hurt). After `SPREAD_AT = 3` s it spreads once: each of its four
  neighbours still green catches with chance `SPREAD = 0.3` (the match's seeded random), so fire runs through the green
  in tongues and dies out, never certainly. When it ends the cell is **burnt** — open ground with a scorch mark; it does
  not grow back in a match.
- **Events:** `fire` (a cell catches: side, x, y) for the sound and the flames; `burnt` (a cell burnt out: side, x, y)
  for the scorch mark and the campaign's burn objective (doc 226). The side is the one whose fire it was: a spread fire
  keeps it.

## The Burn order
A panel button **BURN** (`burn` mode, like FLARE) shows when the selection holds a commander unit that can set fire:
the flame team always; with Incendiary Shells also the rocket team, mortar team, tank, artillery and the Stomper. A tap
on the ground then orders `{ type: 'burn', ids, x, y }`: each of those units walks into its weapon's range of the point
(outside its minimum range), turns and fires once at it, then stands; the hit lands as a hit there — the green catches,
glow burns (doc 162) — but hurts nobody (the fire does). The other units of the selection keep what they were doing. A
tap elsewhere in BURN mode or Esc leaves the mode. A tap on a cell that is not green does nothing but say so
(`rts.m.burnNone`); the order itself is refused with `kind` for a selection without a burner and with `place` off the
green (`orderBurn`, `src/game/rts/burn-order.ts`); a burner whose cell has caught or burnt out goes idle.

## Incendiary Shells (`incendiary`)
Research at the lab, one level: 125 minerals, 100 fuel, 50 s; the commander's only. Opens with the lab in the jungle's
mission 4 (doc 226) and is in the skirmish; the desert's missions do not have it.

## The enemy
The enemy brains do not burn on purpose. The Warpacks' torchers set the green alight where they fight in it; the
Swarm's creatures and every enemy unit hide in the green like the commander's.

## Minimap
Green cells a dark leaf green, burning ones orange, burnt ones charcoal (`groundTones`, doc 184).

## Tests (`tests/unit/rts-thickets.test.ts`)
- `terrainOf`: thickets fill `brush` on open cells only; cliffs, water, ramps, fords and bridges stay bare.
- Pace: a rifleman in the green at 0.6 of its pace; a Swarm warrior at full pace; with a ford, both factors.
- Vision: a rifleman 5 cells off does not see an enemy in the green, at 2 cells it does; a unit in the green sees an
  enemy on open ground 6 cells off; a flare and a flier see into the green; a burning cell is seen.
- Firing from the green reveals the shooter to the target's side for 2 s.
- Building is refused on green, allowed on burnt.
- Fire: a flame hit ignites the cells in its splash; a cannon hit does not until Incendiary Shells, then does; a fire
  burns 8 s, hurts a ground unit in it 6 a second, not a flier; it spreads only to green neighbours, with the seeded
  chance (the same seed burns the same cells); it ends burnt and sends `fire` and `burnt` with the lighter's side.
- The Burn order: a flame team walks into range and fires once at the point, then goes idle; rifles, and a mortar
  without Incendiary Shells, are refused (`kind`); a bare cell is refused (`place`).
- Incendiary Shells: researched at the lab, refused without one.
