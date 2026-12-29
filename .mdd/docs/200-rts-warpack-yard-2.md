---
id: 200-rts-warpack-yard-2
title: RTS Warpacks II, the Scrapyard - Dust Racer, Rattler, Scrap Hauler, Bomb Blimp and Scrap Hurler
edition: TopRun
depends_on: [155-rts-warpacks, 157-rts-wrecks, 189-rts-carrier-flak, 130-rts-air]
relates: [199-rts-warpack-pit-2, 201-rts-pack-brain-2, 202-rts-warpack-art-2, 203-rts-warpack-balance-2]
source_files:
  - src/data/rts/warpack-kinds.ts
  - src/data/rts/match-kinds.ts
  - src/data/rts/research.ts
  - src/game/rts/carrier.ts
  - src/game/rts/match-defence.ts
  - src/render/rts/match-fx.ts
  - src/render/rts/pack-fx.ts
  - src/render/rts/standins-roles.ts
  - src/render/rts/standins-bodies.ts
  - src/scenes/rts/match-events.ts
  - src/i18n/ui-en-rts.ts
  - src/i18n/ui-de-rts.ts
routes: []
models: []
test_files:
  - tests/unit/rts-warpacks-2.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, warpacks, rotten, enemy-family, vehicles, fliers, anti-air, transport, bomber, siege, ground-command]
path: Game/RTS/Warpacks/YardTwo
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Warpacks II — the Scrapyard

## Purpose
The other five of wave 16's eleven Warpack units (doc 199 has the pit's six): what the scrapyard welds together from
wrecks. Before this wave it made only the scrap glider and the scrap walker; the family had no fast raider, no
anti-air of its own beyond lobbers and gliders, no transport, no bomber and no long-range siege. Each fills one gap
and has its answer in the commander's army.

## Units
`fuel` is paid in scrap. All five are `metal` and leave a wreck the scavengers can loot (doc 157). Start values; the
lab's changes are in doc 203.

| kind | DE / EN | role | needs | cost | scrap | supply | hp | armour | speed | weapon |
|---|---|---|---|---|---|---|---|---|---|---|
| racer | Staubflitzer / Dust racer | fast raider: a trike with a sidecar gun | yard | 75 | 25 | 2 | 130 | 1 | 4.4 | 4, range 4, 0.4 s (`slug`); vehicle |
| rattler | Ratterkarre / Rattler | anti-air cart, a drum of pipes firing flak | yard | 125 | 50 | 3 | 240 | 2 | 2.2 | 10 (+6 vs large), range 8, 0.45 s, splash 0.5, fliers only (`flak`); vehicle, large |
| hauler | Schrottlaster / Scrap hauler | armoured truck with a ram, carries two packs | yard | 150 | 50 | 3 | 420 | 3 | 2.6 | 4, range 5, 0.35 s (`slug`); holds 10; vehicle, large |
| blimp | Bombenballon / Bomb blimp | slow patched gasbag dropping barrel bombs | renown 2 | 175 | 100 | 4 | 380 | 1 | 1.6 | 28 (+40 vs buildings), range 0.8, 3 s, splash 1.1, ground only (`bomb`); flier, large |
| hurler | Schrottschleuder / Scrap hurler | wheeled catapult throwing burning scrap | renown 2 | 175 | 100 | 4 | 180 | 1 | 1.3 | 38 (+30 vs buildings), range 11, min 3, 4 s, splash 1.2 (`hurl`); vehicle, large |

The scrapyard needs renown 1 (doc 155), so racer, rattler and hauler need it too; blimp and hurler need renown 2 (as
the walker). `yard.trains` gains all five.

### Dust racer (*Staubflitzer*, `racer`)
A three-wheeled scrap trike, a driver and a gunner in a sidecar tub. The fastest Warpack (4.4, the commander's buggy
is 4.2), light and lightly armed: it raids the commander's crawlers and turns away from a fight. Like the buggy it aims
by turning the whole trike (a vehicle with no turret sheet).

### Rattler (*Ratterkarre*, `rattler`)
A flatbed cart with a drum of six welded pipes that turns and rattles flak at fliers: the Warpacks' flak tank
(doc 189's rule, `hits: 'air'`). It cannot hit anything on the ground, so a rifle squad or a tank walks up to it.

### Scrap hauler (*Schrottlaster*, `hauler`)
An armoured truck with a ram plough, plates bolted over the cab and an MG on its roof. It carries **10 figures** — two
brawler packs, or a pack and a squad of gunners — by the infantry carrier's rules (doc 189, `holds`): own infantry
boards it with the `enter` order (`canEnter` now lets either side's infantry board its own carriers), UNLOAD lets them
out of the back, and when it is destroyed its riders get out hurt
(or fall with it where no ground unit can stand). It brings packs through the commander's fire to the walls.

### Bomb blimp (*Bombenballon*, `blimp`)
A patched gasbag over a gondola of scrap with two propellers, dropping barrel bombs: the Warpacks' bomber. A flier,
large, slow (1.6) and tough for a flier (380), it has to stand right over its target to drop (range 0.8, edge to edge)
and cannot hit fliers. Strong against buildings and clumps; rockets, rifles, flak and the flak tank bring it down.

### Scrap hurler (*Schrottschleuder*, `hurler`)
A big wheeled catapult with a girder arm and a counterweight of scrap, throwing a burning chunk on a high arc: the
Warpacks' long-range siege (the commander's artillery, the Swarm's bombard): range 11 with a minimum of 3, splash, a
bonus against buildings. Fragile and slow; it needs another unit's sight to use its range, and anything inside its
minimum range is safe from it.

## New shot looks and sounds
Four looks join the `Weapon.look` union (drawn in `match-fx.ts`, sounded through `SHOT_SOUND`, doc 202):
- `slug` — a short, chunky orange tracer (gunners, skulkers, racer, hauler); silent like rifles and MGs.
- `harpoon` — a barb on a chain line that stays a moment; silent.
- `bomb` — a barrel falling from the blimp, then a blast; sound `barrel` (the barrel runner's blast).
- `hurl` — a tumbling, burning chunk on a high arc, then a blast; sound `mortar`.

## Names (i18n)
`rts.u.racer` *Staubflitzer* / *Dust racer*, `rts.u.rattler` *Ratterkarre* / *Rattler*, `rts.u.hauler`
*Schrottlaster* / *Scrap hauler*, `rts.u.blimp` *Bombenballon* / *Bomb blimp*, `rts.u.hurler` *Schrottschleuder* /
*Scrap hurler*.

## Built (2026-12-29)
`warpack-kinds.ts` holds the five (`YARD_TWO`); the yard trains them; blimp and hurler need renown 2. The hauler is the
carrier's rules for the Warpacks: `canEnter` lets either side's infantry board its own carriers (bunkers stay the
commander's, since the enter order checks the side). The four looks are drawn in `pack-fx.ts` (slug tracer, harpoon on
a dashed chain, a falling barrel and a burst, a burning chunk on a high arc); `match-events.ts` sounds the bomb as the
barrel runner's blast and the hurl as a mortar. The stand-ins (`standins-roles.ts`, `standins-bodies.ts`) draw all
eleven until a sheet loads.

## Tests (`rts-warpacks-2.test.ts`)
- The yard trains all five; racer, rattler and hauler need the yard, blimp and hurler renown 2.
- A rattler hits a gunship and cannot take a tank as its target.
- Two brawler packs board a hauler (10 figures), a third does not fit; UNLOAD lets both out behind it; a hauler
  destroyed on open ground lets its riders out hurt.
- A blimp's bomb hurts a pit-sized building more than its damage and cannot be aimed at a flier.
- A hurler cannot fire at a tank inside 3 cells, and hits one at 9.
- Every new kind is `metal` and leaves a wreck.
