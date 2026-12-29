---
id: 201-rts-pack-brain-2
title: RTS Pack Brain II - How the Warpacks Use Their Eighteen Units, by Difficulty and Mission
edition: TopRun
depends_on: [158-rts-warpack-ai, 199-rts-warpack-pit-2, 200-rts-warpack-yard-2, 141-rts-difficulty]
relates: [179-rts-campaign-balance, 203-rts-warpack-balance-2]
source_files:
  - src/data/rts/difficulty-packs.ts
  - src/data/rts/missions.ts
  - src/game/rts/pack-ai.ts
  - src/game/rts/pack-tiers.ts
  - src/game/rts/pack-mix.ts
  - src/game/rts/pack-support.ts
  - src/game/rts/hive-raids.ts
  - src/game/rts/hive-ai.ts
  - src/game/rts/steward-ai.ts
routes: []
models: []
test_files:
  - tests/unit/rts-pack-ai.test.ts
  - tests/unit/rts-pack-brain-2.test.ts
  - tests/unit/rts-pack-balance.test.ts
  - tests/unit/rts-campaign-balance.test.ts
  - tests/unit/rts-difficulty.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, ai, warpacks, enemy-brain, difficulty, unit-mix, transport, healer, raids, ground-command]
path: Game/RTS/AI/PackBrainTwo
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Pack Brain II

## Purpose
The plan's wave 16 includes *brain use*: the Warpacks' brain (doc 158) trains and plays the eleven new units, so the
family a player meets is the eighteen-unit one. It stays a brain that plays by the rules (no free units) and reads
the same things it read before (the commander's units and buildings as the old brain already did).

## The mix (`pack-mix.ts`)
Each new kind has a **share** in the difficulty's table, `mix: Record<MixKind, Share>` with `Share = { per, max }`:
the brain wants `min(max, floor(measure / per))` of the kind (`per` 0 = never). The measure is what the kind answers:

| kind | measure | why |
|---|---|---|
| gunner | the brawler and lobber packs, +1 for each commander flier | the pack's rifles; more against fliers |
| patcher | packs (brawlers, lobbers, gunners) | mends the army |
| drummer | packs | the beat for a big army |
| harpooner | the commander's ground vehicles (not crawlers) | against tanks, carriers, Stompers |
| torch | the commander's sandbags, trenches and bunkers | fire against cover |
| skulker | packs | ambushers on the way in |
| rattler | the commander's fliers | anti-air only when there is something to shoot |
| hauler | packs | carries packs through the fire |
| racer | packs | raiders |
| hurler | the commander's walls, gates, bunkers and armed buildings | outranges towers |
| blimp | packs | bombs a big base |

- **The pit** (`pitKind`): ringleader and barrel runner as before (doc 158), then patcher, drummer, harpooner, torch,
  skulker — the first one still under its share — else the base mix: a gunner squad while gunners are under their
  share, else brawlers and lobbers by the old ratio. The renown a kind needs (doc 199) is kept: below renown 1 only
  the base mix.
- **The yard** (`yardKind`): walkers by their share (renown 2, as before), then rattler, hurler, blimp, hauler, racer
  — the first under its share and allowed by renown — else kites as before.
- Scrap-hungry picks give way to brawlers when the scrap runs short (doc 158's fallback, unchanged).

## Support (`pack-support.ts`)
Run with the brain's think (every second):
- **Patchers and drummers follow the army.** Each goes to the nearest own armed fighter that is not riding (or the
  home staging point if there is none): when it is more than 2.5 cells away, it moves to a point 1.5 cells behind
  it (toward home); within, it stays where it is (a patcher mends whoever is in reach, and an idle one walks to
  wounded infantry it sees, doc 168). They are taken out of the waves' orders so they never walk ahead into fire.
- **Haulers carry packs.** While the waves are at home or mustering, an empty, idle hauler takes the nearest idle
  brawler and gunner packs within 8 cells that fit (`enter`). On the attack it goes with the wave. It lets its riders
  out (`unload`) when an enemy unit or building it sees is within 6 cells or it is down to half its health; the
  riders, idle in the attack, are sent on to the commander's base by the waves (doc 141).
- **Skulkers lie in wait.** Between waves they walk to the staging point 16 cells out from home toward the commander
  (on the way in) and hide there (doc 199); a wave takes them along.

## Raids
- **Racers raid the commander's miners** like the kites on Hard and Brutal (doc 141's raids on the mineral line):
  a racer raid goes every `racerRaid` seconds when two racers are home (0 = they join the waves instead), and turns
  home when half are lost or its time is up. `raid()` takes the kind it sends.

## The tables (start values; the bot playtests' changes are in doc 203)
`Share` written `per/max`:

| kind | Easy | Normal | Hard | Brutal |
|---|---|---|---|---|
| gunner | 3/3 | 2/6 | 2/8 | 2/8 |
| patcher | 6/1 | 5/2 | 4/3 | 4/3 |
| drummer | 0/0 | 6/1 | 5/2 | 5/2 |
| harpooner | 3/2 | 2/4 | 2/5 | 2/5 |
| torch | 6/1 | 4/3 | 3/4 | 3/4 |
| skulker | 0/0 | 6/2 | 5/3 | 5/3 |
| rattler | 1/1 | 1/3 | 1/4 | 1/4 |
| hauler | 0/0 | 8/1 | 6/2 | 6/2 |
| racer | 8/1 | 6/2 | 5/3 | 5/3 |
| hurler | 0/0 | 4/2 | 3/3 | 3/3 |
| blimp | 0/0 | 8/2 | 6/3 | 6/3 |
| `racerRaid` (s) | 0 | 150 | 120 | 100 |

## The campaign (doc 173): the new units by mission
World 1's Warpack missions bring the new units in one lesson at a time; each mission's tune switches the rest off
(`per` 0), whatever the difficulty:
- **Mission 1** (*sleepy*): none.
- **Mission 2** (*waves*): pipe gunners from the start; patchers after renown 1 (six minutes). No torches: the
  mission teaches sandbags and bunkers.
- **Mission 3** (*camp*): gunners, patchers, harpooners (the player gets tanks here) and racers (the pumps need
  guarding).
- **Mission 4**: everything.
- The skirmish (doc 190) uses the difficulty's table unchanged.

## Built (2026-12-29)
`difficulty-packs.ts` has the shares (`mix`) and `racerRaid` per difficulty, `MIX_KINDS` and `onlyMix`; `pack-mix.ts`
the measures (`fliersOf`, `vehiclesOf`, `coverOf`, `hardPoints`) and `short`; `pack-tiers.ts` picks by them.
`pack-support.ts` (`support`, run after the storm in `packBrain`): followers go to their nearest armed ground fighter
and stand 1.5 cells behind it toward home; empty idle haulers outside an attack load the idle brawler and gunner packs
within 8 cells; loaded haulers unload with a seen enemy within 6 or at half health; between waves idle skulkers walk
to the staging point 16 cells out toward the commander, where they hide. `hive-raids.ts` raids take a `RaidSpec` (kind,
size, every): the fliers' raid as before (`flierRaid`) and a racer raid of two every `racerRaid` seconds; the busy
ids (scout, both raids, the followers) are kept out of the waves. `missions.ts` tunes the mix per mission with
`onlyMix`.

## Tests (`rts-pack-brain-2.test.ts`, and the balance tests)
- `pitKind` at renown 0 gives only brawlers, lobbers and gunners; at renown 1 with eleven packs it picks a patcher,
  and with three commander tanks a harpooner.
- `yardKind` with a commander gunship picks a rattler; with no fliers never.
- A hauler at home takes two idle brawler packs aboard; on the attack it unloads when the commander's units are near.
- A patcher follows the army: it moves to a pack far from it and stays idle next to it.
- Mission 1's tune gives no new kind; mission 2's no torch.
- The Warpack bands of doc 158 (`rts-pack-balance.test.ts`) and the campaign's (`rts-campaign-balance.test.ts`) hold.
