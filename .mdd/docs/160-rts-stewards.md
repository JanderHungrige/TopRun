---
id: 160-rts-stewards
title: RTS Stewards - The High-Tech Enemy Family, Its Units, Buildings, Ascension and Light
edition: TopRun
depends_on: [154-rts-enemy-families, 123-rts-match-core, 134-rts-tech-tree]
relates: [155-rts-warpacks, 161-rts-shields, 162-rts-glow, 163-rts-rifts-renewal, 164-rts-steward-ai]
source_files:
  - src/data/rts/steward-kinds.ts
  - src/data/rts/match-kinds.ts
  - src/data/rts/kind-helpers.ts
  - src/data/rts/families.ts
  - src/data/rts/research.ts
  - src/game/rts/match-types.ts
  - src/game/rts/match.ts
  - src/render/rts/standins.ts
  - src/render/rts/standins-bodies.ts
  - src/render/rts/match-fx.ts
  - src/data/rts/art.ts
  - src/scenes/rts/match-events.ts
  - src/i18n/ui-en-rts.ts
  - src/i18n/ui-de-rts.ts
routes: []
models: []
test_files:
  - tests/unit/rts-stewards.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: complete
phase: 1
mdd_version: 11
tags: [rts, stewards, aufseher, enemy-family, units, light, ground-command]
path: Game/RTS/Stewards
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Stewards

## Purpose
The third enemy family (owner, 2026-12-28: *"Aufseher / Stewards"*), the report's high-tech aliens: **few, tall,
slender beings** with regenerating shields (doc 161), a glowing ground they live and build on (doc 162), rifts for
reinforcements and a gate that brings the fallen back (doc 163). Where the Warpacks are cheap, many and strong early,
the Stewards are dear, few and strong late (report: *"die Rotten sollten früh, die Aufseher spät stark sein"*).

Look (doc 166): a violet-black, glossy hull with magenta veins (owner: *"violett-schwarz, Magenta"*), curves and sharp
points, a **floating ring or orb over every unit** as the family's mark; their beams are thin and fast and magenta.
Each unit is one being, not a squad — the opposite of the commander's squads and the Warpacks' packs.

Names are this game's own: no Protoss, Necron, Covenant or Scrin terms (no pylon, warp gate, probe, archon, monolith,
tripod, "Overseer", "Warframe").

## The family (`families.ts`)
`FAMILY.steward`: main `beacon`, worker `gleaner`, builds `['chamber', 'spire', 'cradle', 'renewal', 'beacon']`, tier
research `ascension`, sites hammered by a gleaner like the Warpacks' (`selfGrow` false — they *form* in the look, doc
166), no scavenging, no war cry, flier `skimmer`. A new field `glows: true` turns on the glowing ground (doc 162): its
buildings but the beacon stand on it, and its **light** is paid by the ground, not mined. Light is kept in the second
resource slot (`fuel`) like the Warpacks' scrap.

## Units (`steward-kinds.ts`)
Start values, tuned in the fight lab (doc 164). Shield = the shield pool of doc 161, on top of `hp`.

| kind | DE | EN | cost | light | time | supply | hp | shield | armour | speed | sight | weapon | made by | needs |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| gleaner | Sammler | Gleaner | 50 | – | 12 | 1 | 30 | 20 | 0 | 2.6 | 7 | touch 4 / 1.2 s | beacon | – |
| lancer | Lanzer | Lancer | 125 | – | 26 | 2 | 90 | 80 | 1 | 2.3 | 8 | beam 18, range 6, 1.5 s, ground and air | chamber | – |
| seer | Seher | Seer | 150 | 75 | 36 | 3 | 80 | 60 | 0 | 1.8 | 11 | light orb 30, range 10 (min 3), 3.2 s, splash 1, +20 vs buildings | chamber | ascension 1 |
| caller | Rufer | Caller | 150 | 100 | 40 | 4 | 150 | 150 | 1 | 2.2 | 9 | beam 10, range 5, 1.2 s, ground and air; opens rifts (doc 163) | chamber | ascension 1 |
| skimmer | Schweber | Skimmer | 125 | 50 | 28 | 2 | 80 | 60 | 0 | 3.6 | 9 | beam 10, range 4, 1 s, ground and air, +4 vs buildings; flies | cradle | (cradle) |
| bulwark | Schildriese | Bulwark | 200 | 125 | 50 | 6 | 250 | 300 | 3 (2 until doc 229) | 1.4 | 9 | beam 30, range 7, 2.2 s, splash 0.5, +20 vs large, +20 vs buildings | cradle | ascension 2 |

- Gleaners hover but are ground units; the caller and the bulwark are large (doc 135's bonuses hit them).
- New weapon looks: `beam` (thin, instant) and `orb` (a slow glowing ball on a high arc, doc 166).
- None of them is metal: they leave no wreck (doc 157); a dying Steward dissolves into light.

## Buildings
| kind | DE | EN | cost | light | time | supply | hp | shield | size | trains | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| beacon | Leitturm | Beacon | 400 | – | 90 | 10 | 1200 | 800 | 3 | gleaner | main; drop-off; spreads glow 9 cells; sight 10 |
| chamber | Lichtkammer | Light chamber | 150 | – | 35 | 8 | 700 | 400 | 2 | lancer, seer, caller | on glow |
| spire | Schildsäule | Shield spire | 100 | – | 25 | – | 300 | 300 | 1 | – | on glow; spreads glow 5 cells; shield field (doc 161) |
| cradle | Wiege | Cradle | 150 | 75 | 40 | – | 800 | 400 | 3 | skimmer, bulwark | on glow; ascension 1 |
| renewal | Regenerationstor | Renewal gate | 200 | 100 | 50 | – | 900 | 500 | 2 | – | on glow; ascension 1; four pods (doc 163) |
| rift | Riss | Rift | – | 50 | 3 | – | 250 | – | 2 | – | opened by a caller, not built; walk-through; 45 s (doc 163) |

Armour 1 for all but the rift (0).

## Ascension (`research.ts`)
`ascension` (DE *Aufstieg*) at the beacon: level 1 150/75 in 60 s, level 2 200/125 in 90 s. Level 1 unlocks the seer,
the caller, the cradle (and so the skimmer) and the renewal gate; level 2 the bulwark.

## Stand-in art
Until doc 166's renders, the stand-ins draw the Stewards as tall slim violet shapes with a magenta ring above (units)
and dark violet blocks with a magenta rim (buildings).

## Texts
Unit and building names in `ui-en-rts.ts` / `ui-de-rts.ts` (`rts.u.*`, `rts.b.*`), ascension (`rts.r.ascension`).

## Test plan
- `FAMILY.steward` names the beacon, the gleaner and its five buildings; `familyOfKind('lancer')` is `steward`.
- A steward match starts with a beacon and five gleaners; gleaners mine minerals into the beacon.
- Ascension 1 unlocks the seer, caller, cradle and renewal gate; level 2 the bulwark.
- No Steward unit leaves a wreck.
