---
id: 210-rts-swarm-wings-2
title: RTS Swarm II - Four New Fliers - the Feeler, the Thorn, the Bearer and the Drifter
edition: TopRun
depends_on: [125-rts-hive-ai, 136-rts-alien-tiers, 193-rts-lifter, 205-rts-steward-cradle-2]
relates: [209-rts-swarm-brood-2, 211-rts-swarm-brain-2, 212-rts-swarm-art-2, 213-rts-swarm-balance-2]
source_files:
  - src/data/rts/swarm-kinds.ts
  - src/data/rts/research.ts
  - src/i18n/ui-en-rts.ts
  - src/i18n/ui-de-rts.ts
routes: []
models: []
test_files:
  - tests/unit/rts-swarm-2.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, swarm, schwarm, aliens, enemy-family, fliers, detector, anti-air, transport, bomber, ground-command]
path: Game/RTS/Swarm/WingsTwo
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Swarm II — Four Fliers

## Purpose
The Swarm had one flier, the glider. The nest now grows four more: a detector, a hunter of fliers, a carrier and a
bomber — the air a StarCraft-sized roster has.

## The four
| kind | DE / EN | role | needs | cost | fuel | time | supply | hp | armour | speed | weapon |
|---|---|---|---|---|---|---|---|---|---|---|---|
| feeler | Fühler / Feeler | flying sac that finds the hidden | evolution 1 | 75 | 25 | 20 s | 1 | 60 | 0 | 3.6 | unarmed; sight 12, detects 7 |
| thorn | Dorn / Thorn | hunts fliers | evolution 1 | 125 | 50 | 24 s | 2 | 90 | 0 | 4.2 | 9 (+5 vs large), range 4.5, 0.7 s, fliers only (`spine`) |
| bearer | Träger / Bearer | carries six over cliffs | evolution 1 | 125 | 50 | 30 s | 2 | 200 | 1 | 2.8 | unarmed; holds 6 |
| drifter | Treibling / Drifter | rains acid on the ground | evolution 2 | 200 | 100 | 40 s | 4 | 260 | 1 | 1.6 | 22 (+18 vs buildings), range 4, 2 s, splash 0.8, ground only (`drip`) |

All four fly; the bearer and the drifter are large.

### Feeler (*Fühler*, `feeler`)
A floating sac with long antennae and clusters of glowing eyes: it **detects** as the glimmer does (doc 205) — a hidden
commander unit within 7 cells of a living feeler is given away. Unarmed.

### Thorn (*Dorn*, `thorn`)
A fast, narrow winged beetle that shoots bone thorns at fliers only.

### Bearer (*Träger*, `bearer`)
A broad flier with a hanging brood pouch: the lifter's rules (doc 193) — six small creatures board it with `enter`,
it carries them over cliffs, canyons and walls and sets them down; destroyed, it takes its riders down. Large
creatures (brutes, bombards, maws) cannot board (`canEnter`, doc 205).

### Drifter (*Treibling*, `drifter`)
A big, slow floating bladder trailing tendrils that drips acid on what is under it: deadly to vehicles and guns that
cannot aim up, weak against anything that can.

## Rules in code
- `swarm-kinds.ts`: the four, on rules that exist (`air`, `detects`, `holds`, `large`).
- New look `drip` (doc 212); the thorn's shot is the quill's `spine`.

## Texts
`rts.u.feeler` *Fühler* / *Feeler*, `rts.u.thorn` *Dorn* / *Thorn*, `rts.u.bearer` *Träger* / *Bearer*,
`rts.u.drifter` *Treibling* / *Drifter*.

## Tests (`rts-swarm-2.test.ts`)
- A hidden sniper is given away by a feeler within 7 cells.
- A thorn shoots a gunship, not a tank; a drifter burns a barracks and cannot aim at a flier.
- A bearer takes six warriors, not a seventh nor a brute, and sets them down.
