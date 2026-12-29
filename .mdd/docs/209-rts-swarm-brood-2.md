---
id: 209-rts-swarm-brood-2
title: RTS Swarm II - Seven New Creatures on the Ground, and the Maw That Feeds
edition: TopRun
depends_on: [125-rts-hive-ai, 136-rts-alien-tiers, 155-rts-warpacks, 168-rts-medics, 169-rts-recon, 199-rts-warpack-pit-2]
relates: [210-rts-swarm-wings-2, 211-rts-swarm-brain-2, 212-rts-swarm-art-2, 213-rts-swarm-balance-2]
source_files:
  - src/data/rts/swarm-kinds.ts
  - src/data/rts/match-kinds.ts
  - src/data/rts/families.ts
  - src/data/rts/research.ts
  - src/game/rts/match-combat.ts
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
tags: [rts, swarm, schwarm, aliens, enemy-family, units, suicide, ambush, snare, healer, anti-armour, capital-unit, ground-command]
path: Game/RTS/Swarm/BroodTwo
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Swarm II — Seven on the Ground

## Purpose
Wave 18 brings the Swarm from six kinds to seventeen (owner, 2026-12-29: *"Auch alle Gegner"*, *"Du entwirfst
sie"*), the last of the three enemy families. The nest grows seven new creatures on the ground, each filling a gap of a
StarCraft-sized roster the Swarm lacked: a runner that bursts, ground anti-air, an ambusher under the sand, crowd
control, a healer, anti-armour and a capital creature. Look and names are the game's own (doc 212): oxblood and
black-red chitin, bone ridges, acid green-yellow glow — beetles, ticks, mantises and grubs.

## The seven
| kind | DE / EN | role | needs | cost | fuel | time | supply | hp | armour | speed | weapon |
|---|---|---|---|---|---|---|---|---|---|---|---|
| burster | Platzer / Burster | runs in and bursts | — | 50 | 25 | 14 s | 1 | 55 | 0 | 4.0 | 30 (+45 vs infantry), touch, splash 1.5, once (`burst`) |
| quill | Stachler / Quill | ground anti-air | — | 75 | 25 | 20 s | 2 | 80 | 0 | 2.6 | 9 (+6 vs large), range 7, 0.6 s, fliers only (`spine`) |
| delver | Wühler / Delver | hides in the sand, splashes squads | evolution 2 | 125 | 50 | 26 s | 2 | 140 | 1 | 2.4 | 20, range 4, 1.4 s, splash 0.8, ground; camo (`spine`) |
| spinner | Spinner / Spinner | holds vehicles in a web | evolution 1 | 100 | 50 | 24 s | 2 | 90 | 0 | 2.4 | 5, range 6, 1.4 s, snare 2 s (`web`) |
| nurse | Amme / Nurse | heals the small ones | evolution 1 | 100 | 25 | 22 s | 2 | 90 | 0 | 2.4 | unarmed; heals 6 a second within 3 |
| borer | Bohrer / Borer | anti-armour acid | evolution 1 | 150 | 75 | 30 s | 3 | 200 | 1 | 2.0 | 8 (+75 vs large), range 5, 1.5 s (`bore`) |
| maw | Schlund / Maw | the capital creature | evolution 2 | 300 | 200 | 55 s | 8 | 1100 | 3 | 1.4 | bite 45 (+20 vs buildings), reach 0.6, 1.6 s, splash 0.8, feeds 0.3 |

All grown at the nest; none is metal (they leave no wreck, doc 157), none has a shield. The maw
is large (no carrier takes it, the nurse does not heal it).

### Burster (*Platzer*, `burster`)
A round, swollen grub on short legs with a glowing acid belly: it runs at the nearest fighter and bursts in a blast of
acid — the barrel runner's rule (`once`, doc 155), but it goes for fighters like any other gun (only a charge made for
buildings, `vsBuilding`, keeps the barrel runner's taste for walls and bunkers). Its blast is made for squads.

### Quill (*Stachler*, `quill`)
A low beetle with a fan of bone quills on its back that it flicks up at fliers in quick volleys; it cannot hit the
ground. The Swarm's answer to gunships, as the flak tank is the commander's and the glint the Stewards'.

### Delver (*Wühler*, `delver`)
A flat, many-legged digger that sinks into the sand: **camouflaged** like the commander's sniper (doc 169) — hidden
once it has stood still and held its fire for 3 s with no enemy within 3 cells, its first shot from hiding an ambush
(twice the damage, doc 183). Spines burst from the ground round its target. An enemy close by or a detector gives it
away (doc 169).

### Spinner (*Spinner*, `spinner`)
A long-legged creature with a silk sac that shoots sticky strands: **the snare** (doc 199) — a vehicle or large ground
unit it hits moves at half speed for 2 s. The strands do little harm.

### Nurse (*Amme*, `nurse`)
A soft, pale-bellied creature with feeding tubes that tends the brood: **the medic's rule** (doc 168) — it heals the
worst-off own small creature (not a vehicle, flier or large one) within 3 cells, 6 hit points a second. Unarmed.

### Borer (*Bohrer*, `borer`)
A heavy beetle with a drilling proboscis that squirts acid that eats through armour: the Swarm's anti-tank.

### Maw (*Schlund*, `maw`)
The Swarm's capital creature at evolution 2: a huge, slow, armoured grub-beetle with a vast toothed mouth. Its bite
hits everything close round its target and **feeds** it: a share (`feeds` 0.3) of the damage it deals comes back to it
as hit points — new rule, in `shoot` (`match-combat.ts`).

## Rules in code
- `swarm-kinds.ts`: the Swarm's seventeen and its three growths, moved out of `match-kinds.ts` (which keeps the
  types and the merge).
- `Weapon` gains `feeds?: number`; `shoot` gives the bearer back `done × feeds` (capped at its hit points).
- `tier` in `match-combat.ts`: a `once` weapon prefers walls, bunkers and armed buildings only when it carries a
  `vsBuilding` bonus (the barrel runner); the burster ranks targets like any gun.
- Camo (doc 169), the snare (doc 199) and healing (doc 168) are used as they are.
- New looks `burst`, `spine`, `web`, `bore` (doc 212).

## Texts
`rts.u.burster` *Platzer* / *Burster*, `rts.u.quill` *Stachler* / *Quill*, `rts.u.delver` *Wühler* / *Delver*,
`rts.u.spinner` *Spinner* / *Spinner*, `rts.u.nurse` *Amme* / *Nurse*, `rts.u.borer` *Bohrer* / *Borer*,
`rts.u.maw` *Schlund* / *Maw*.

## Tests (`rts-swarm-2.test.ts`)
- The nest grows all eleven: bursters and quills at once, six from evolution 1, delver, drifter and maw from 2.
- The family has seventeen kinds, all side 1, none metal, none shielded; four of the new ones fly.
- A burster runs into a rifle squad and dies in its blast, splashing the squad beside it.
- A quill shoots a gunship and never takes a tank.
- A delver hides once it has stood still with no enemy close; a burster never does.
- A spinner's web holds a tank at half speed.
- A nurse heals a hurt warrior near it, not a brute.
- A borer's acid takes far more off a tank than its base damage.
- A hurt maw feeds on what it bites: back a share of the damage it dealt.
