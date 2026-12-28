---
id: 170-rts-stomper
title: RTS Stomper - The Heavy Walker, an Autocannon and Rocket Pods That Also Hit Fliers, Striding Over Low Cover
edition: TopRun
depends_on: [124-rts-combat, 130-rts-air, 140-rts-gates, 134-rts-tech-tree, 169-rts-recon]
relates: [172-rts-roles-balance, 171-rts-roles-art]
source_files:
  - src/data/rts/commander-kinds.ts
  - src/data/rts/match-kinds.ts
  - src/data/rts/research.ts
  - src/game/rts/match-combat.ts
  - src/game/rts/stomper.ts
  - src/game/rts/paths.ts
  - src/game/rts/match-move.ts
  - src/game/rts/match.ts
  - src/game/rts/match-types.ts
routes: []
models: []
test_files:
  - tests/unit/rts-stomper.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: complete
phase: 1
mdd_version: 11
tags: [rts, stomper, walker, anti-air, paths, ground-command]
path: Game/RTS/Stomper
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Stomper

## Purpose
Owner, question round: the mech is a *"Schwerer Allrounder"* named *"Stampfer / Stomper"* (not "MechWarrior", a
trademark). A late, dear heavy that answers both armour and fliers, slow and hard to kill, and the one unit that walks
over the commander's low cover.

## Rules
- **Row** (`stomper`, depot, needs the lab; its price makes it late): 700 hp, armour 4, speed 1.5, radius 0.7, sight 9,
  large, turns its hull and aims its gun (a vehicle for the rules); 300 minerals, 150 fuel, 55 s, 6 supply.
- **Autocannon** (its weapon): 18 damage, `vsLarge` 12, splash 0.5, range 6.5, cooldown 0.8, ground only, `perLevel` 2.
- **Rocket pods** (`antiAir`, a second gun that aims on its own): 16 damage, `vsLarge` 10, range 8, cooldown 0.8, air
  only, `perLevel` 2. Each time they are ready they fire at the nearest flier the side sees within range (were the
  main gun's target one they can hit, they would join it); their own cooldown (`cooldown2`). Weapons research lifts
  both. (Doc 172: the first pods, 14 every 1.6 s at air and ground, did too little against fliers; the first price,
  325 + 200 fuel with no splash, lost to infantry.)
- **Striding** (`stride` on its row): a striding unit moves on its own path grid in which low cover is open —
  buildings with `low` (sandbags; trenches are already open), its own side's and the enemy's. Path grids are kept per
  lane (side × striding), each made when first asked for; flow fields are cached per lane. A group move of only
  striding units follows the striding field; a mixed group follows the plain field (the Stomper still slides over
  low cover when shoved).
- **Being hit.** Large: rockets' and acid's `vsLarge` bonus hits it; cover does not protect it.

## Tests (`tests/unit/rts-stomper.test.ts`)
- The Stomper walks through a line of sandbags that stops a tank; its path grid opens sandbags, not walls.
- Its rocket pods hit a flier while the autocannon fights a tank; the autocannon never fires at fliers, and with no
  flier the pods hold their fire.
- It needs the lab.
