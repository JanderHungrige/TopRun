---
id: 204-rts-steward-chamber-2
title: RTS Stewards II - The Light Chamber's Six New Beings, the Weave and the Veil
edition: TopRun
depends_on: [160-rts-stewards, 161-rts-shields, 169-rts-recon, 183-rts-camo-net, 199-rts-warpack-pit-2]
relates: [205-rts-steward-cradle-2, 206-rts-steward-brain-2, 207-rts-steward-art-2, 208-rts-steward-balance-2]
source_files:
  - src/data/rts/steward-kinds.ts
  - src/data/rts/match-kinds.ts
  - src/data/rts/families.ts
  - src/data/rts/research.ts
  - src/game/rts/shields.ts
  - src/game/rts/recon.ts
  - src/game/rts/match-combat.ts
  - src/i18n/ui-en-rts.ts
  - src/i18n/ui-de-rts.ts
routes: []
models: []
test_files:
  - tests/unit/rts-stewards-2.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, stewards, aufseher, enemy-family, units, melee, anti-armour, shields, camouflage, anti-air, ground-command]
path: Game/RTS/Stewards/ChamberTwo
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Stewards II — The Light Chamber's Six

## Purpose
Wave 17 brings the Stewards from six kinds to seventeen (owner, 2026-12-29: *"Auch alle Gegner"*, *"Du entwirfst
sie"*). The light chamber gets six new beings, each one being as the family's rule (doc 160), each filling a gap of a
StarCraft-sized roster: melee, anti-armour, crowd control, support, cloaking and ground anti-air. Look and names are
the game's own (doc 207): tall, slender, violet-black, magenta veins, a floating ring over each.

## The six
| kind | DE / EN | role | needs | cost | light | time | supply | hp | shield | armour | speed | weapon |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| duelist | Fechter / Duelist | fast melee behind a big shield | — | 100 | 0 | 22 s | 2 | 60 | 80 | 1 | 3.0 | blades 14, reach 0.4, 1.0 s, ground (`blade`) |
| glint | Blinker / Glint | ground anti-air | — | 125 | 25 | 26 s | 2 | 70 | 60 | 1 | 2.4 | 8 (+6 vs large), range 8, 0.5 s, fliers only (`beam`) |
| piercer | Stecher / Piercer | anti-armour | ascension 1 | 150 | 50 | 32 s | 3 | 100 | 90 | 1 | 2.0 | 10 (+44 vs large), range 6, 1.6 s, ground (`lance`) |
| binder | Binder / Binder | holds tanks | ascension 1 | 125 | 50 | 28 s | 2 | 70 | 70 | 0 | 2.2 | 6, range 7, 1.4 s, ground, snare 2 s (`bind`) |
| weaver | Weber / Weaver | mends shields under fire | ascension 1 | 100 | 25 | 26 s | 2 | 60 | 80 | 0 | 2.4 | unarmed; the weave, reach 4 |
| shroud | Schleier / Shroud | hides the beings round it | ascension 2 | 150 | 75 | 34 s | 3 | 80 | 100 | 0 | 2.0 | unarmed; the veil, reach 3 |

Sight 8 for all, radius 0.45 (the shroud 0.5). None is metal: they dissolve into light (doc 157). The chamber trains
them besides the lancer, the seer and the caller.

### Duelist (*Fechter*, `duelist`)
A slim being with a light blade on each forearm, fast and shielded, closing in where the lancers stand back. Melee
like the brawlers (doc 155), one being. The Stewards' answer to the commander's artillery and mortars.

### Glint (*Blinker*, `glint`)
A being with a crown of short prongs that flick fast beams up at fliers; it cannot aim at the ground. Like the flak
tank (doc 189) for the commander and the rattler (doc 200) for the Warpacks.

### Piercer (*Stecher*, `piercer`)
A being that kneels to fire a slow, thick lance of light that bores through armour: the Stewards' anti-tank. Its
first numbers (90 hp, +30 vs large, 2.0 s) lost to a tank at even money (1.08 in the fight lab, doc 208); now 100 hp,
90 shield, +44 vs large every 1.6 s — and its base damage 10 stays low, so rifles still beat it.

### Binder (*Binder*, `binder`)
Its beam winds round its target: the harpooners' **snare** (doc 199) on a beam — a vehicle or large ground unit it
hits moves at half speed for 2 s (a new hit renews it). The weak beam does little harm itself.

### Weaver (*Weber*, `weaver`)
A being with long hands that spin threads of light into the shields round it: **the weave** (`shields.ts`). Every own
unit within 4 cells of a living weaver (not riding) gets its shield back at 5 % of its shield a second **even under
fire**, like next to a shield spire (doc 161) but stronger and on the move. Weaves and fields do not stack: the best one
counts. Unarmed (it never takes a target).

### Shroud (*Schleier*, `shroud`)
A being wrapped in a cloak of dark light: **the veil**. Every own ground unit within 3 cells of a living shroud (and
the shroud itself) may hide as under the commander's camo net (doc 183): once it has stood still and held its fire for
3 s with no enemy within 3 cells, it is hidden until it moves, fires or an enemy comes that close; the first shot from
hiding does twice the damage (doc 169's ambush). The commander's scouts' flares and units close by give them away.
Unarmed.

## Rules in code
- `steward-kinds.ts`: the six as data; `UnitStats` gains `weave?: number` (reach) and `veil?: number` (reach).
- `shields.ts`: `weavesOf(m)` lists the living weavers out in the open; `stepShields` (once a second) gives an own
  unit within a weave's reach (alive, not riding) `WEAVE_RATE` (0.05) of its shield under fire, else a spire's
  `FIELD_RATE` — the best of the two counts, and the calm regeneration still wins when it is faster.
- `recon.ts`: `veilsOf(m)` lists the living shrouds outside; `cloaked` counts a ground unit within one's `veil` as
  under a net (the cover of nets and veils is gathered once a vision step, `coverOf`).
- The binder's weapon has `snare: 2` (doc 199's rule, unchanged).

## Texts
`rts.u.duelist` *Fechter* / *Duelist*, `rts.u.glint` *Blinker* / *Glint*, `rts.u.piercer` *Stecher* / *Piercer*,
`rts.u.binder` *Binder* / *Binder*, `rts.u.weaver` *Weber* / *Weaver*, `rts.u.shroud` *Schleier* / *Shroud*.

## Tests (`rts-stewards-2.test.ts`)
- The chamber trains all six; duelists and glints need nothing, piercer, binder and weaver ascension 1, the shroud 2.
- The family has seventeen kinds, all side 1 with a shield, none metal.
- A duelist cuts a rifle squad at close range and cannot hit a flier.
- A glint shoots a gunship and never takes a tank.
- A binder's beam holds a tank at half speed.
- A weaver brings a lancer's shield back under fire (≈ 60 × `WEAVE_RATE` a second); without one it stays down.
- A lancer next to a shroud hides once it stood still; walked out of the veil it is seen.
