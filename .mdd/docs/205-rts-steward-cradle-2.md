---
id: 205-rts-steward-cradle-2
title: RTS Stewards II - The Cradle's Five New Beings, the Detector and the Chain Beam
edition: TopRun
depends_on: [160-rts-stewards, 161-rts-shields, 169-rts-recon, 189-rts-carrier-flak, 193-rts-lifter]
relates: [204-rts-steward-chamber-2, 206-rts-steward-brain-2, 207-rts-steward-art-2, 208-rts-steward-balance-2]
source_files:
  - src/data/rts/steward-kinds.ts
  - src/data/rts/match-kinds.ts
  - src/data/rts/research.ts
  - src/game/rts/chain.ts
  - src/game/rts/match-combat.ts
  - src/game/rts/match-defence.ts
  - src/game/rts/recon.ts
  - src/render/rts/match-fx.ts
  - src/scenes/rts/match-events.ts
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
tags: [rts, stewards, aufseher, enemy-family, fliers, detector, anti-air, transport, capital, chain-beam, ground-command]
path: Game/RTS/Stewards/CradleTwo
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Stewards II — The Cradle's Five

## Purpose
The cradle (doc 160) gets five new beings: a detector, a hunter of fliers, a flier that beams the ground, a transport
and the family's capital being — the late, dear power the Stewards stand for (*"die Aufseher spät stark"*).

## The five
| kind | DE / EN | role | needs | cost | light | time | supply | hp | shield | armour | speed | weapon |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| glimmer | Funkler / Glimmer | flying eye: sees far and finds the hidden | (cradle) | 75 | 25 | 20 s | 1 | 40 | 40 | 0 | 4.0 | unarmed; sight 13, detects 7 |
| dart | Pfeil / Dart | hunts fliers | (cradle) | 125 | 50 | 26 s | 2 | 70 | 60 | 0 | 4.4 | 9 (+4 vs large), range 5, 0.6 s, fliers only (`beam`) |
| ferry | Fähre / Ferry | carries six beings over cliffs | ascension 1 | 150 | 50 | 34 s | 2 | 120 | 120 | 1 | 3.0 | unarmed; holds 6 |
| sail | Segler / Sail | beams the ground from the air | ascension 2 | 200 | 100 | 44 s | 4 | 160 | 200 | 1 | 1.8 | 20 (+15 vs buildings), range 5, 1.8 s, splash 0.6, ground only (`sear`) |
| luminary | Lichtfürst / Luminary | the capital being: a chain beam | ascension 2 | 300 | 200 | 60 s | 8 | 350 | 500 | 2 | 1.3 | 24, range 8, 1.6 s, ground and air, chain 2 (`chain`) |

Glimmer, dart, ferry and sail fly; the ferry, the sail and the luminary are large. None is metal.

### Glimmer (*Funkler*, `glimmer`)
A small floating eye in a ring of light: a scout that sees 13 cells and **detects** — a hidden commander unit (sniper,
commando, anything under a camo net) within 7 cells of a living glimmer is given away, as if an enemy stood next to it
(`spottedBy` in `recon.ts`, new stat `detects`). Mines stay hidden (they are not units). Unarmed.

### Dart (*Pfeil*, `dart`)
A narrow flying being like a thrown blade: fast, fragile, it shoots only fliers — the Stewards' answer to gunships,
strafers and helicopters.

### Ferry (*Fähre*, `ferry`)
A wide flying being with a hollow under its wings: the lifter's rules (doc 193) for the Stewards — beings board it
with the `enter` order, it carries them over cliffs, canyons and walls and sets them down within 2 cells (or refuses),
and a ferry destroyed takes its riders down. It holds 6; each being takes one place, and **large beings cannot board**
(callers, bulwarks, luminaries: `canEnter` leaves out large units — none of the commander's or Warpacks' infantry is
large).

### Sail (*Segler*, `sail`)
A broad, slow flying being like a sail of dark glass, burning a wide beam into the ground under it: bad against
buildings and squads, unable to hit fliers. Answered by the commander's flak, flak tank and gunships.

### Luminary (*Lichtfürst*, `luminary`)
A towering being with a crown of three rings and three orbs circling it, at ascension 2: its beam strikes one target and leaps on to
two more (**the chain**, `chain.ts`): each jump goes to the nearest enemy unit within 2.5 cells of the last one hit that
has not been hit by this shot, for half the damage. Ground and air. Dear, slow, its shield the biggest of the family.

## Rules in code
- `steward-kinds.ts`: the five; `UnitStats` gains `detects?: number`; `Weapon` gains `chain?: number`.
- `recon.ts`: `spottedBy` is true also when an enemy unit with `detects` within its reach lives (not riding).
- `chain.ts` (pure): `chainHits(m, side, w, first)` — the enemy units a hit leaps to in turn (`CHAIN_REACH` 2.5,
  `CHAIN_SHARE` 0.5); `shoot` in `match-combat.ts` deals them (`leap`, each jump through the target's cover) and
  sends one `shot` event per jump from the last target to the next (look `chain`).
- `match-defence.ts`: `canEnter` also needs `!large`.
- New looks `blade`, `lance`, `bind`, `sear`, `chain` (doc 207); the heavy ones (`lance`, `sear`, `chain`) sound
  as the Stewards' `beam` (`match-events.ts`).

## Texts
`rts.u.glimmer` *Funkler* / *Glimmer*, `rts.u.dart` *Pfeil* / *Dart*, `rts.u.ferry` *Fähre* / *Ferry*,
`rts.u.sail` *Segler* / *Sail*, `rts.u.luminary` *Lichtfürst* / *Luminary*.

## Tests (`rts-stewards-2.test.ts`)
- The cradle trains all five; glimmer and dart need the cradle only, the ferry ascension 1, sail and luminary 2.
- A sniper hidden in the open is seen once a glimmer comes within 7 cells, and hides again when it leaves.
- A dart shoots a gunship, not a tank; a sail burns a barracks and cannot aim at a flier.
- Six lancers board a ferry, a seventh does not fit, a caller cannot board; UNLOAD sets them down; a ferry destroyed
  takes its riders down.
- A luminary's beam leaps from one rifle squad to the next two, for half.
