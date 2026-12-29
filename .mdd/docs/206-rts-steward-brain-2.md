---
id: 206-rts-steward-brain-2
title: RTS Stewards II Brain - The Mix by Shares, Weavers and Shrouds with the Army, Ferries, and the Missions
edition: TopRun
depends_on: [164-rts-steward-ai, 201-rts-pack-brain-2, 204-rts-steward-chamber-2, 205-rts-steward-cradle-2]
relates: [179-rts-campaign-balance, 208-rts-steward-balance-2]
source_files:
  - src/data/rts/difficulty-stewards.ts
  - src/data/rts/missions.ts
  - src/game/rts/steward-ai.ts
  - src/game/rts/steward-mix.ts
  - src/game/rts/pack-support.ts
  - src/game/rts/pack-mix.ts
routes: []
models: []
test_files:
  - tests/unit/rts-steward-brain-2.test.ts
  - tests/unit/rts-steward-ai.test.ts
  - tests/unit/rts-steward-balance.test.ts
  - tests/unit/rts-campaign-balance.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, ai, stewards, enemy-brain, difficulty, unit-mix, transport, support, ground-command]
path: Game/RTS/AI/StewardsTwo
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Stewards II — The Brain

## Purpose
The Steward brain (doc 164) trains wave 17's eleven for a reason, as the Warpack brain does since wave 16 (doc 201):
each by a share of what it answers, read from what the brain already reads (the commander's units and buildings).

## The mix (`steward-mix.ts`)
`StewardParams` gains `mix: Record<StewardMixKind, Share>` (`Share` and `NEVER_SHARE` from `difficulty-packs.ts`;
`fliersOf`, `vehiclesOf` and `hardPoints` from `pack-mix.ts`). The measure of each:

| kind | measure |
|---|---|
| duelist | lancers |
| glint | the commander's fliers |
| piercer | the commander's ground vehicles |
| binder | the commander's ground vehicles |
| weaver | the line: lancers, duelists and piercers |
| shroud | the line |
| glimmer | the commander's units that can hide (camouflaged or sneaking) and its nets, + 1 from ascension 1 |
| dart | the commander's fliers |
| ferry | the line, when the commander's base stands behind walls (hard points ≥ `WALLED`, 6) |
| sail | the commander's finished buildings |
| luminary | the line |

- **The chamber** (`chamberKind`): the caller as before (doc 164), then the anti-armour — piercer, binder — **before
  the seers** (a playtest of the brain test: against three tanks a seer came first, and seers lose to tanks), then the
  seer as before, then weaver, shroud, glint, duelist — the first under its share and allowed by ascension — else
  lancers.
- **The cradle** (`cradleKinds`): the bulwark as before, then luminary, sail, dart, glimmer, ferry, then skimmers. It
  trains the first of these it can pay for (doc 216): before, a want it could not afford — a ferry — held the cradle
  for the rest of the match, and against a turtle it never trained a skimmer.
- `shareKind` skips a kind whose research is still missing (`match-tech.ts`), so a share never stalls a queue.
- **Saving for the buildings** (`buildSaving` in `steward-ai.ts`): from ascension 1 the brain keeps back the price of
  the cradle and the renewal gate while they are not placed yet, on top of the troops' reserve. Without it the new
  light-paid beings starved the renewal gate: in the turtle test it stood only at 690 s; now at 489 s.

## Support (`pack-support.ts`, made family-neutral)
The Warpacks' support (doc 201) takes a `SupportKit {followers, carrier, riders, lurker}`: `PACK_KIT` (patcher and
drummer follow, the hauler carries brawlers and gunners, the skulker lurks) and `STEWARD_KIT`:
- **Weavers, shrouds and glimmers follow the army** as patchers do: to 1.5 cells behind the nearest armed being, out
  of the waves' orders (`followerIds(m, STEWARD_KIT)` keeps them out of `busy`). The glimmers thus go where the fight
  is, which is where the hidden are.
- **Ferries** (the carrier): while the waves are home or mustering, an empty idle ferry takes the nearest idle lancers
  and duelists within 8 cells; on the attack it flies with the wave and sets them down when a seen enemy is within 6
  cells or at half health.
- No lurker.

## The tables (start values; changes from the playtests in doc 208)
| kind | Easy | Normal | Hard | Brutal |
|---|---|---|---|---|
| duelist | 3/2 | 2/4 | 2/6 | 2/6 |
| glint | 1/1 | 1/3 | 1/4 | 1/4 |
| piercer | 3/1 | 2/3 | 2/4 | 2/4 |
| binder | 0/0 | 3/2 | 2/3 | 2/3 |
| weaver | 6/1 | 4/2 | 3/3 | 3/3 |
| shroud | 0/0 | 8/1 | 6/1 | 6/2 |
| glimmer | 0/0 | 1/1 | 1/2 | 1/2 |
| dart | 0/0 | 1/2 | 1/3 | 1/3 |
| ferry | 0/0 | 8/1 | 6/2 | 6/2 |
| sail | 0/0 | 6/1 | 5/2 | 5/2 |
| luminary | 0/0 | 10/1 | 8/1 | 8/2 |

## The campaign (doc 173)
World 1's Steward missions: **mission 5** (*first contact*) brings duelists and glints only (`onlyStewards`), and
ascends no further than 1; **mission 6** all of them. On Easy there are no cradle kinds at all (0/0), so Easy builds no
cradle. The skirmish uses the difficulty's table unchanged.

## Tests (`rts-steward-brain-2.test.ts`, and the balance tests)
- `chamberKind` at ascension 0 gives only lancers, duelists and glints; with three commander tanks at ascension 1 a
  piercer.
- `cradleKind` picks a dart against a gunship, and one glimmer to go with the army.
- Easy builds no cradle; Normal and up do.
- A weaver follows the army; a ferry at home takes two idle lancers aboard and on the attack sets them down near the
  commander.
- Mission 5 brings duelists and glints only, mission 6 all eleven.
- The turtle test (`rts-steward-ai.test.ts`): the renewal gate is finished and a `renewed` event comes.
- The Steward bands (`rts-steward-balance.test.ts`) and the campaign's (`rts-campaign-balance.test.ts`) hold.
