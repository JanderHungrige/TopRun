---
id: 183-rts-camo-net
title: RTS Camo Net - A Building That Hides the Commander's Units Standing Still Under It Until the Enemy Comes Close
edition: TopRun
depends_on: [129-rts-defences, 139-rts-fog, 169-rts-recon, 173-rts-missions, 182-rts-bunker-types]
relates: [169-rts-recon, 182-rts-bunker-types, 179-rts-campaign-balance, 153-rts-balance-kit]
source_files:
  - src/data/rts/match-kinds.ts
  - src/data/rts/missions.ts
  - src/data/rts/art.ts
  - src/game/rts/recon.ts
  - src/game/rts/camo-net.ts
  - src/game/rts/match-combat.ts
  - src/game/rts/match-types.ts
  - src/game/rts/match.ts
  - src/game/rts/match-intent.ts
  - src/game/rts/objectives.ts
  - src/render/rts/art-variant.ts
  - src/render/rts/draw-building.ts
  - src/render/rts/standins-defence.ts
  - src/render/rts/standins.ts
  - src/scenes/rts/match-view.ts
  - src/i18n/ui-en-rts.ts
  - src/i18n/ui-de-rts.ts
  - src/i18n/ui-en-command.ts
  - src/i18n/ui-de-command.ts
  - tools/blender/rts/render.py
  - tools/blender/rts/assets/net.py
  - tools/blender/rts/kit/nets.py
routes: []
models: []
test_files:
  - tests/unit/rts-camo-net.test.ts
  - tests/unit/rts-camo-ambush.test.ts
  - tests/unit/rts-match-intent.test.ts
  - tests/unit/rts-art-sets.test.ts
  - tests/unit/rts-campaign-balance.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: complete
phase: 1
mdd_version: 11
tags: [rts, camo-net, camouflage, recon, fog, defences, ambush, ground-command]
path: Game/RTS/Defences/CamoNet
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Camo Net

## Purpose
Owner, 2026-12-28: *"Kann man auch Tarnnetze aufbauen?"*, then in the question round *"Ja, als Bauwerk"*: a camo net
the player builds, with a use in play — an ambush, an artillery position the enemy does not see, a tank line waiting
in the dunes. It builds on the sniper team's camouflage (doc 169).

## The building (`src/data/rts/match-kinds.ts`)
`net`: the commander's, 3 × 3, cost 40 minerals, 15 s to build, no power, no supply, hp 200, armour 0,
`solid: false` (units walk under it), `targetable: false` (it is not shot at, like a trench; doc 129), sight 0. It is
listed with the defences in the build panel. It cannot be placed over a building or a trench (the existing site rule
for non-solid buildings, `match-sites.ts`).

## Hiding under a net (`src/game/rts/camo-net.ts`, `recon.ts`, pure)
- `underNet(m, u)`: the unit stands inside a finished net of its own side (its point within the footprint).
- A unit is hidden from the enemy when it is camouflaged (the sniper team) **or under a net**, alive, outside a bunker,
  has stood still and held its fire for `CAMO_AFTER` = 3 s, and no enemy unit or building is within `DETECT` = 3 cells
  — the rule of doc 169 for every unit under a net, infantry, vehicles and the Stomper alike. Moving or firing gives it
  away at once (a shot already clears `hidden` for any unit, `match-combat.ts`).
- `stepRecon` counts the seconds a unit has stood still for camouflaged units and units under a net.
- What hidden means is unchanged: the enemy's sight, targeting and brains skip the unit (`seesThing`, `brain-kit`),
  on every difficulty — Brutal sees the whole map but not under a net. Splash still hurts a hidden unit that stands in it.
- A gunship over a net is not under it (fliers are never hidden).

## The ambush (`recon.ts`, `match-combat.ts`, pure)
Hiding alone won nothing: the first shot gives a unit away, and from then on the fight is the one in the open (the
fight lab below: 0.73 under nets, 0.72 in the open). So a shot from hiding opens an **ambush**: a unit that is hidden
when it fires gets `ambush = AMBUSH_FOR` = 3 s, and while it lasts its shots do `AMBUSH` = 2 times the damage
(`ambushScale`, with the squad and veteran scales in `shoot`). It counts down in `stepRecon`. It is the same for the
sniper team: its first shot after 3 s of quiet hits double; in a running fight (cooldown 2.8 s < `CAMO_AFTER`) it
never hides again, so only the opening shot gains. The fight lab's counter matrix is untouched (its units never stand
still long enough to hide).

## Look
- **Art** (`tools/blender/rts/assets/net.py`, the net kit of doc 182): a 3 × 3 net on poles with spreaders, sagging
  between them, its edges hanging to the ground with guy ropes to pegs, thousands of garnish tufts; four shapes
  (`done`, `done_v1`–`done_v3`, by `variantOf(cx, cy, 4)`), two with a torn hole; a soft shadow. Only whole frames:
  the net cannot be shot, so it has no damaged one (the art-sets test allows that for a building that is not
  `targetable`). The site draws its blueprint from the whole frame. The sheet is 211 KB with lossy alpha
  (`alpha_q: 60`).
- **Colours:** the desert palette of doc 182. A camo mask, so the net takes the pilot's scheme, is left for a later
  wave (the bunker's nets have none either).
- **Drawing** (`match-view.ts`): a net sorts after every ground unit (`buildingY`: 900 + its row; fliers stay on top
  at 1000 +) and is drawn at `NET_ALPHA` = 70 %, so the player still makes out their own units under it; a hidden own
  unit is drawn faint as in doc 169, so under a net it nearly disappears — that is the point. `drawBuildingArt` and
  the site multiply the canvas's alpha instead of setting it, so the 70 % holds through the fade and the site.
- **Taps** (`match-intent.ts`): with units chosen, a tap on an own net or trench (a building that is not solid) is
  ground to walk to, not a pick; with nothing chosen it selects the net as before.

## In the campaign
New in mission 5 (*The Glass Desert*, the recon mission: buggy, sniper and now the net); open in mission 6 and in
the skirmish. Brennan's briefing for mission 5 names it; the panel marks it NEW. The commander bot does not build nets.

## Balance
- The fight lab (doc 153), run 2026-12-28 (`rts-camo-ambush.test.ts`): six rifle squads and two tanks (value 1700)
  wait under four nets; a Warpack pack (six brawlers, two lobbers, two scavengers, value 1600) attack-moves past four
  cells off. Six seeds each:

  | Ambush (`AMBUSH`, 3 s) | under nets: won | exchange | in the open: won | exchange |
  |---|---|---|---|---|
  | none (1) | 0 / 6 | 0.73 | 0 / 6 | 0.72 |
  | 1.5 | 4 / 6 | 1.12 | 0 / 6 | 0.72 |
  | 1.75 | 6 / 6 | 1.48 | 0 / 6 | 0.72 |
  | **2** | **6 / 6** | **1.70** (lost 940 of 1700) | 0 / 6 | 0.72 |
  | 3 | 6 / 6 | 2.1 | 0 / 6 | 0.72 |

  Chosen: 2 — the ambush wins every time with about half the army left, the same army in the open loses (the pack is
  a little ahead in the open, not even as guessed), and "double damage for three seconds" is easy to explain. The
  test pins three seeds: won under nets, lost in the open, exchange above 1.4 and below 0.9.
- The campaign balance test (doc 179) must still pass (the bot does not use nets, so it should).

## Test plan
- `rts-camo-net.test.ts`: the stats; units under a finished net hide after 3 s and not before; a site hides nothing;
  an enemy within 3 cells, moving or firing gives them away; a unit beside the net (outside the footprint) is seen;
  the enemy's brain (`brain-kit`) does not pick a hidden unit; the net cannot be targeted; mission 5 unlocks it and
  mission 4 does not.
- `rts-camo-ambush.test.ts`: the ambush constants and scale; the fight above on three seeds.
- `rts-match-intent.test.ts`: a tap on an own net or trench moves the chosen units; with none chosen it picks the net.
- `rts-art-sets.test.ts`: the net's four shapes are in the sheet.
- `rts-campaign-balance.test.ts` unchanged and green.
- In the browser: a net in mission 5 over a squad and a tank, the Warpacks walking by, the units fading to an outline
  and the enemy passing; German and English texts; a screenshot to the owner.
