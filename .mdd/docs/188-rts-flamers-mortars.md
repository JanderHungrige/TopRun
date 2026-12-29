---
id: 188-rts-flamers-mortars
title: RTS Flame Team and Mortar Team - Fire That Ignores Cover, Shells That Fall Over Cliffs
edition: TopRun
depends_on: [152-rts-squads, 169-rts-recon, 162-rts-glow]
relates: [189-rts-carrier-flak, 191-rts-units-1-art, 192-rts-units-1-balance]
source_files:
  - src/data/rts/commander-kinds.ts
  - src/data/rts/match-kinds.ts
  - src/data/rts/research.ts
  - src/game/rts/match-combat.ts
  - src/game/rts/glow-burn.ts
  - src/i18n/ui-en-rts.ts
  - src/i18n/ui-de-rts.ts
routes: []
models: []
test_files:
  - tests/unit/rts-flamers-mortars.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, units, infantry, flamethrower, mortar, cover, indirect-fire, squads, ground-command]
path: Game/RTS/Units/FlamersMortars
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Flame Team and Mortar Team

Wave 14's two new infantry roles (owner, 2026-12-29: *"Infanterie: Flammenwerfer + Mörser"*). Both are two-figure
squads (doc 152) trained at the barracks; their numbers start here and are settled in the fight lab (doc 192).

## Flame team (*Flammenwerfertrupp*, `flamer`)
StarCraft's lesson, in our own form: a short-range unit that wins against crowds and dug-in infantry and loses to
range and armour, so a player has to bring it close behind something that soaks the first shots.

| | |
|---|---|
| Cost | 150 minerals, 25 fuel, 28 s, supply 2 |
| Body | 2 figures, 160 hp (80 each), armour 1 (fire suits), speed 2.1, radius 0.45, sight 7 |
| Weapon | 8 a figure, range 2.5, cooldown 0.6, splash 0.9, +1 a weapons level, `burns`, look `flame` |
| Needs | the barracks only — it comes early, against the Swarm's and the Warpacks' rushes |

- **`burns`** (a new weapon flag): the fire ignores cover — sandbags, trenches and the camo net's cover give nothing
  (`coverOf` returns 1 for a burning weapon). Bunkers still shelter their crew: a unit inside cannot be targeted.
- Its splash reaches several figures of a squad (`splashShare`, doc 152) and the creatures round its target.
- Fire is explosive for the Stewards' glow (doc 162: `explosive` counts splash), so flames burn it out like shells.
- Against armour 2–4 its small, quick hits lose most of their damage (armour is taken off each hit, doc 124).

## Mortar team (*Mörsertrupp*, `mortar`)
A light, indirect gun for the infantry: cheaper and shorter than the artillery, and like it, it fires only at what its
side sees (doc 169) — a spotter on the high ground, a flare or a buggy finds the targets, and the shells fall over
cliffs and walls (there is no line of fire in the rules, only sight).

| | |
|---|---|
| Cost | 150 minerals, 50 fuel, 32 s, supply 2 |
| Body | 2 figures, 120 hp (60 each), armour 0, speed 1.9, radius 0.45, sight 8 |
| Weapon | 18 a figure, range 9, minimum range 2.5, cooldown 3.0, splash 1.2, +6 against buildings, +2 a weapons level, look `mortar` (tuned in the fight lab from 14 / 3.2 / 1.0, doc 192) |
| Needs | the armoury |

- The minimum range is the artillery's rule (doc 135): an ordered target inside it is held, a found one let go.
- A mortar team in a bunker fires from it a cell further, as any infantry does (doc 129); in a carrier it does not
  fire (doc 189).
- The `mortar` look is a high, slow arc with a whistle and a small blast (doc 191).

## Panel and names
Both are on the barracks' panel after the sniper, with their cost; i18n `rts.u.flamer` *Flame team* /
*Flammenwerfertrupp*, `rts.u.mortar` *Mortar team* / *Mörsertrupp*.

## Tests (`rts-flamers-mortars.test.ts`)
- The barracks trains both; the flame team needs nothing more, the mortar team an armoury.
- One burst burns two warriors standing together (the splash).
- Fire takes no notice of a trench, where an acid hit is halved; a flame weapon counts as a blast for the glow.
- A flame team reaches only 2.5 cells.
- A mortar team lobs at a warrior 8 cells off, but not at one inside its least range.
- A mortar shell does its building bonus (more than twice its damage on a pit).

Cover protects only the commander's infantry (doc 129), so fire through cover matters when the commander's own flame
team meets the commander's men — the fight lab's mirror — and for the enemy fire of later waves.
