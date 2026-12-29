---
id: 199-rts-warpack-pit-2
title: RTS Warpacks II, the Pit - Pipe Gunners, Torchers, Harpooners, Skulkers, Patchers and the Drummer
edition: TopRun
depends_on: [155-rts-warpacks, 152-rts-squads, 168-rts-medics, 169-rts-recon, 183-rts-camo-net, 188-rts-flamers-mortars]
relates: [200-rts-warpack-yard-2, 201-rts-pack-brain-2, 202-rts-warpack-art-2, 203-rts-warpack-balance-2]
source_files:
  - src/data/rts/warpack-kinds.ts
  - src/data/rts/match-kinds.ts
  - src/data/rts/families.ts
  - src/data/rts/research.ts
  - src/game/rts/drums.ts
  - src/game/rts/snares.ts
  - src/game/rts/match-combat.ts
  - src/game/rts/match-move.ts
  - src/game/rts/match-types.ts
  - src/game/rts/match-step.ts
  - src/game/rts/drums-types.ts
  - src/game/rts/ground-things.ts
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
tags: [rts, warpacks, rotten, enemy-family, units, squads, healer, aura, snare, camouflage, fire, ground-command]
path: Game/RTS/Warpacks/PitTwo
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Warpacks II — the Pit

## Purpose
The owner wants every enemy family at a StarCraft-sized roster (*"Wie StarCraft II: je 17–19"*, *"Auch alle Gegner"*,
2026-12-28/29), designed here (*"Du entwirfst sie"*). The Warpacks (doc 155) have seven units; wave 16 adds eleven,
to eighteen. This doc is the six the brawl pit trains; the scrapyard's five are doc 200.

What the seven lacked, measured against a StarCraft roster (a basic ranged unit, an anti-armour unit, a healer, a
support aura, fire against entrenched infantry, an ambusher) — each new unit fills one of those gaps and has a counter
in the commander's army. All of it stays in the Warpack look (doc 155): ash-grey-brown brutes, scrap armour,
bone-white marks, orange glow; no green, no tusks. The names are the game's own.

## Units
`fuel` is paid in scrap (doc 157). Ranges edge to edge, speeds in cells a second. Start values; the lab's changes
are in doc 203.

| kind | DE / EN | role | needs | cost | scrap | supply | hp | armour | speed | weapon |
|---|---|---|---|---|---|---|---|---|---|---|
| gunner | Rohrschützen / Pipe gunners | squad of 4, the pack's rifles; hits fliers | — | 150 | 0 | 3 | 170 | 0 | 2.3 | 5, range 4.5, 1 s, ground and air (`slug`) |
| torch | Zündler / Torchers | team of 2, fire that ignores cover | renown 1 | 125 | 25 | 2 | 170 | 1 | 2.2 | 8, range 2.5, 0.6 s, splash 0.9, burns (`flame`) |
| harpooner | Harpuniere / Harpooners | squad of 3, anti-armour; a hit snares | renown 1 | 125 | 50 | 3 | 190 | 0 | 2.2 | 9 (+32 vs large), range 6, 2.2 s, snare 2.5 s (`harpoon`) |
| skulker | Lauerer / Skulkers | squad of 3 under scrap sheets, ambushers | renown 1 | 125 | 25 | 2 | 150 | 1 | 2.4 | 9, range 3, 1.3 s, splash 0.4 (`slug`); camo |
| patcher | Flicker / Patchers | team of 2, mends own infantry | renown 1 | 100 | 0 | 2 | 120 | 0 | 2.3 | unarmed; heals 5 hp/s, reach 3 |
| drummer | Trommler / Drummer | one big figure with a war drum: the beat | renown 1 | 125 | 50 | 2 | 260 | 1 | 2.3 | unarmed; the beat, reach 5 |

All six are trained at the brawl pit (`pit.trains` gains them) and are infantry (not vehicles, not large): the
commander's sniper's bonus, flames and medics' rules apply to them as to any infantry. Gunners, harpooners and skulkers
are squads under doc 152 (one pool of health, figures fall at thresholds, `vetPace` 0.6 like every Warpack squad);
torchers and patchers are two-figure teams, the drummer one figure.

### Pipe gunners (*Rohrschützen*, `gunner`)
Four brutes with long pipe guns, a scrap slug at a time: the Warpacks' basic ranged squad, cheaper and shorter-ranged
than the commander's rifles and, like them, able to shoot at fliers. They are what the pack trains from the start
besides brawlers and lobbers.

### Torchers (*Zündler*, `torch`)
Two brutes with a fuel drum on the back and a flame lance: the commander's flame team's rule (doc 188, `burns`) — cover
gives its targets nothing. Made for the commander's sandbags, trenches and their riflemen; short range, so a tank
outranges them.

### Harpooners (*Harpuniere*, `harpoon`)
Three brutes with harpoon guns on chains. A heavy barb with a bonus against large bodies, and **the snare**: a
harpoon that hits a **vehicle or a large unit** (on the ground) holds it — it moves at **half speed** (`SNARE_PACE`
0.5) for the weapon's `snare` seconds (2.5). A new hit renews the snare to its full length; snares do not stack. It
cannot reach fliers. A snared unit shows the chain (doc 202).
- New rule data: `Weapon.snare?: number` (seconds); unit state `snared` (seconds left), counted down every tick
  (`snares.ts`); `match-move` multiplies a snared unit's speed by `SNARE_PACE`.

### Skulkers (*Lauerer*, `skulker`)
Three brutes crouched under sheets of scrap, with scatter guns: the sniper's camouflage (doc 169, `camo`) — hidden once
they have stood still and held their fire for `CAMO_AFTER` seconds with no enemy within `DETECT` — and the camo net's
ambush (doc 183): the first shots from hiding do double damage. A short-ranged scatter shot with a little splash. The
brain sets them in the commander's path (doc 201).

### Patchers (*Flicker*, `patcher`)
Two brutes with a sack of rags, wire and staples: the medic team's rule (doc 168, `heal`) for their own side — they
mend the worst-off own infantry within reach (a pack short of figures at half the rate), and when idle they walk over
to wounded infantry they see. Unarmed (they never take a target). Weaker than the commander's medic team (5 hp a second
against 6), cheaper.

### The drummer (*Trommler*, `drummer`)
One big brute with a war drum on his back and two bone mallets. **The beat:** every own unit within `DRUM_REACH`
(5 cells, middle to middle) of a drummer fires faster — its weapons' cooldowns are times `DRUM_PACE` (0.8: a quarter
more shots). Beats do not stack (two drummers are one beat); a drummer riding in a hauler (doc 200) does not drum.
Unarmed. The ringleader's aura (doc 156: more damage for squads) and the beat stack: a pack round both hits harder and
faster — which is why both are worth killing first.
- New rule data: `UnitStats.drums?: boolean`; `drums.ts` gathers where the drummers stand each tick (`m.beats`) and
  `drumPace(m, u)` is read where a unit's weapon cools down (`match-combat`); any side may drum (only the Warpacks have
  drummers).

## Renown
Gunners need nothing past the pit. The other five need **renown 1** (`NEEDS`), as the ringleader and the barrel runner
do. Renown's +1 armour a level (doc 155) counts for all of them.

## Names (i18n)
`rts.u.gunner` *Rohrschützen* / *Pipe gunners*, `rts.u.torch` *Zündler* / *Torchers*, `rts.u.harpooner` *Harpuniere* /
*Harpooners*, `rts.u.skulker` *Lauerer* / *Skulkers*, `rts.u.patcher` *Flicker* / *Patchers*, `rts.u.drummer`
*Trommler* / *Drummer*.

## Built (2026-12-29)
`warpack-kinds.ts` holds the six (`PIT_TWO`) with the values in the table (the gunner's and harpooner's after the lab,
doc 203); the pit trains them; `research.ts` needs renown 1 for all but the gunner. `snares.ts`: a hit of a weapon
with `snare` on a vehicle or large ground unit sets `snared` (and `snaredBy`, for the chain) to the snare's length;
`stepSnares` counts it down, `snarePace` halves the speed in `advance`. `drums.ts`: `stepDrums` gathers the beats once
a tick (`m.beats`), and `fire` multiplies the cooldown by `drumPace` (0.8 in a beat). Patchers use the medic team's
`heal`, skulkers the camo and ambush of doc 169, torchers the flame team's `burns`. The names are in `ui-*-rts.ts`.

## Tests (`rts-warpacks-2.test.ts`)
- The pit trains all six; gunners need nothing, the other five renown 1.
- A harpoon hit on a tank snares it (at half speed until the snare runs out); a hit on a rifle squad snares nothing; a
  snared tank covers half the ground on the same way.
- A brawler pack within 5 cells of a drummer fires a quarter faster (its cooldown after a hit is 0.8 of the weapon's);
  two drummers are one beat; out of reach, none.
- Patchers heal a hurt brawler pack next to them, and walk over to one they see.
- Skulkers hide after standing still and lose it when they fire; the first shot from hiding does twice the damage.
- A torch team's flame hurts riflemen in a trench as much as in the open.
