---
id: 229-rts-full-test-2
title: RTS Full Test 2 - Logic, Balance, Fun, Units, Progression and Atmosphere of Ground Command, What Was Found and What Changed
edition: TopRun
depends_on: [144-rts-ai-balance, 215-rts-full-test-harness, 216-rts-full-test-report, 226-rts-jungle-campaign]
relates: [230-rts-combat-sense, 231-rts-control-clarity, 232-rts-field-report, 233-rts-battlefield-sound, 234-rts-doctrines, 141-rts-difficulty, 158-rts-warpack-ai, 164-rts-steward-ai, 173-rts-missions, 224-rts-jungle-art, 228-rts-world-handbook]
source_files:
  - src/game/rts/hive-war.ts
  - src/game/rts/hive-expand.ts
  - src/game/rts/hive-tiers.ts
  - src/game/rts/match-economy.ts
  - src/game/rts/mission-cues.ts
  - src/data/rts/difficulty.ts
  - src/data/rts/difficulty-packs.ts
  - src/data/rts/difficulty-stewards.ts
  - src/data/rts/missions.ts
  - src/data/rts/missions-jungle.ts
  - src/data/rts/steward-kinds.ts
  - src/data/rts/counters.ts
  - src/data/rts/map-ids.ts
  - src/render/rts/resoil.ts
routes: []
models: []
test_files:
  - tests/unit/rts-bled-dry.test.ts
  - tests/unit/rts-hold-the-base.test.ts
  - tests/unit/rts-campaign-balance.test.ts
  - tests/unit/rts-resoil.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, balance, playtest, full-test, combat, progression, atmosphere, sound, ground-command]
path: Game/RTS/Balance/FullTest/Report2
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues:
  - "Hard is still steep for the average player in a free skirmish (casual bot 23–38 %), and Brutal for everybody (0–15 %); in the campaign it wins 17 of 24 on Hard (wave 26)"
  - "The desert's finale (c1m6) on Hard is lost by both bots at 16–34 minutes; they never use the late kit it unlocks (wave 26)"
  - "The bots stand in for people: nobody but the owner has played the new balance by hand for whole matches (wave 26)"
  - "The buggy, commando, artillery and flak tank lose most straight duels against Warpacks of equal cost; they are specialists, which the duel table cannot show"
  - "A tower base that is never followed by an attack still holds for good; the match then waits for the player to march (by design, see below)"
---

# RTS Full Test 2

## Purpose
The owner asked, before the third world is built, for a thorough test and improvement of the game's logic, balance, fun
(challenge against success), units, progression and atmosphere. Doc 216 had measured balance only. This doc holds the
method, the findings and the numbers before and after; docs 230–234 hold what was built for them.

## Method
- **Two bots** (doc 216): the *steady* bot sets the win bands of doc 144, the *casual* bot stands for the average
  player. Both played all 13 maps against all three families on all four levels, and all twelve missions on every level
  with two seeds.
- **Traces** of single matches: who shoots whom, who stands idle, what the enemy does with its money.
- **The unit audit**: every commander kind against every enemy kind at equal cost on the real rules (14 fighting kinds × 40 enemy
  kinds; what counts is the value each side loses).
- **A tower base** that never attacks (`BOT_TURTLE`), three maps, three families, three seeds on Normal.
- **By hand and eye** in the browser: whole missions and skirmishes, every panel in both languages, both worlds' look.
- **By ear, measured**: every sound and song rendered offline and its level compared.

## Findings and answers
| Area | Found | Answer |
|---|---|---|
| Logic | A unit kept its target until it was dead, whoever shot it; idle neighbours watched a squad die | doc 230: units look again and answer calls for help, both sides |
| Logic | A misplaced building could not be taken back | doc 231: cancel a site, its money back |
| Logic | Two missions started over their supply: nothing could be trained until quarters stood | quarters at the start (docs 173, 226) |
| Logic | A mission left and continued under changed rules replayed into nonsense | saves carry the rules' version (doc 175) |
| Logic | The enemy starved on its money: workers of a mined-out field walked from crystal to crystal across the map into the commander's towers; a second base was planned at his door; money was kept for one that could not be built | below, *The enemy's fields* |
| Clarity | The base alarm rang for a fight elsewhere; the enemy's losses were nowhere; no word on what beats what; texts overlapped in the briefing; panels let the map shine through; a par time on a hold that means nothing | doc 231, doc 232 |
| Fun | The par star was a gift: par was about twice what a steady player needed | pars set to 1.4–1.8 times the average player's time |
| Fun | A wave beaten off passed in silence, a skirmish left nothing behind | doc 232: the count of the beaten, the unit of the battle, records |
| Fun | Hard was a cliff: every family's first wave at 4:00, the campaign's Hard half lost by the steady bot | later first waves that grow faster; the full camps eased on Hard and Brutal |
| Units | Rifle squads alone beat 11 of 12 Steward kinds at equal cost | the bulwark's armour 2 → 3 and its counter (doc 164) |
| Progression | Stars opened camouflage and nothing else | doc 234: eight doctrines |
| Atmosphere | The menu's song ran through the battle, guns, claws and tanks were silent, nobody answered an order, the worlds had no air, no sound for winning or losing | doc 233 |
| Atmosphere | Every vehicle and building stood on a patch of desert sand in the jungle; after a desert match the jungle showed desert footprints | the sand takes the world's soil (`resoil.ts`, `WorldLook.soil`); the footprint cache is keyed by its colour |

## The enemy's fields
Against a base of towers the trace showed the enemy with 19 workers, no army and no income from minute 14 on, for the
rest of the 45 minutes. Three rules (`hive-expand.ts`, `match-economy.ts`, `hive-war.ts`):
1. **A gatherer goes on only to a crystal near one of its side's drop-offs** (14 cells); else it stands idle. This holds
   for the commander's crawlers too: they no longer wander off into the dark when a field is empty.
2. **A further main building** (up to four) when less than 1500 minerals are left where it mines — only at a field
   nearer to its own main than to the commander's, and nothing is saved for one when no such field is left.
3. **Empty fields** and no main growing (`fieldsEmpty`): it saves for no further tier and spends what it has on its last
   units. **Bled dry** (`bledDry`: under 200 minerals as well) a due wave goes with whatever is there. The game says so once, on the field and over the radio (`rts.m.dry`, `cmd.dry`), so the player knows it is
   time to march.

**A base of towers on Normal** (27 matches, 45 minutes at most):

| family | before | after |
|---|---|---|
| Swarm | 5 fall (minute 16–29), 4 without end | 1 falls (24), 6 leave the enemy without an army (17–38), 2 bled dry with a few units left |
| Warpacks | 9 without end | 8 leave the enemy without an army (14–38), 1 bled dry with a few units left |
| Stewards | 6 fall (17–39), 3 without end | 5 fall (23–29), 1 leaves it without an army (38), 3 bled dry with a guard left |

A tower base is a fair way to hold and no way to win: whoever survives on it finds an enemy without an army and ends the
match himself. Tried and not kept: waves that grow with every broken one (six more units from the third on) — the enemy
gathered longer and lost the matches it had won.

## Balance
Better reflexes (doc 230) help many small bodies more than a player's few squads: with them alone the steady bot's wins
on Hard against the Swarm fell from 53 % to 23 %. So the enemies' tables were eased and shaped anew (doc 141's table,
docs 158, 164): Easy's waves later and smaller; Normal's waves smaller and growing by two; Hard's first wave 45–90
seconds later, smaller, then growing faster, with less extra mining. On Easy and Normal every family mines a tenth less
(the Swarm on Easy 15 %): that alone took the average player from 27, 24 and 29 of 39 matches on Normal to 36 against
each family — the lost ones had ended in the eighth minute. Brutal is unchanged. In the campaign the four full
camps (missions 4 and 6 of both worlds) hold back on Hard and Brutal, the jungle's missions 2 and 6 on Easy and Normal
too (docs 173, 226).

**Steady bot** (sets the bands of doc 144), wins and median minutes, before → after, 13 maps a cell (after, Easy and Normal: three seeds):

| family | Easy | Normal | Hard | Brutal |
|---|---|---|---|---|
| Swarm | 100 % 10.2 → **100 % 9.9** | 92 % 11.7 → **100 % 11.3** | 54 % 11.6 → **62 % 11.9** | 8 % 8.2 → **0 % 6.8** |
| Warpacks | 100 % 9.9 → **100 % 9.8** | 100 % 11.7 → **100 % 11.2** | 23 % 8.0 → **46 % 10.7** | 8 % 5.3 → **15 % 5.3** |
| Stewards | 100 % 10.3 → **100 % 10.2** | 85 % 14.3 → **92 % 10.8** | 46 % 12.0 → **54 % 13.6** | 8 % 7.2 → **8 % 6.9** |

**Casual bot** (the average player), wins and median minutes, before → after, 13 maps a cell (after, Easy and Normal: three seeds):

| family | Easy | Normal | Hard | Brutal |
|---|---|---|---|---|
| Swarm | 100 % 13.3 → **100 % 12.1** | 85 % 14.4 → **92 % 14.8** | 31 % 14.3 → **23 % 8.9** | 23 % 10.5 → **8 % 6.8** |
| Warpacks | 100 % 11.5 → **100 % 11.6** | 62 % 12.3 → **92 % 12.2** | 23 % 11.0 → **31 % 9.8** | 0 % 6.1 → **0 % 5.9** |
| Stewards | 100 % 12.2 → **100 % 11.8** | 85 % 16.2 → **92 % 13.0** | 31 % 13.4 → **38 % 12.9** | 8 % 7.3 → **15 % 6.8** |

**Campaign**, missions won of 24 (twelve missions, two seeds), before → after:

| bot | Normal | Hard | Brutal |
|---|---|---|---|
| steady | 24 → **24** | 12 → **22** | 8 → **7** |
| casual | 21 → **24** | 10 → **17** | 6 → **9** |

Jungle mission 1 had shrunk to under five minutes with the fair start; its hive now mines four fifths of the usual pay
(half before): 8.1–9.1 minutes with both bots on Easy and Normal.

## Units
Equal cost, open ground; a kind is ahead when it destroys more value than it loses.
- Every enemy kind has at least three commander kinds that come out ahead of it; every commander kind is ahead of at
  least three kinds of each family.
- Strongest all round: the Stomper (29 of 40), the gunship and the strafer (24) — the late, dear ones, as it should be.
- Weakest in a straight duel, above all against the Warpacks: artillery, commando team and flak tank (3 of 15 each),
  the buggy (4 of 15) — the long gun, the charges, the anti-air gun and the scout, none made to stand alone.
- The one outlier was the rifle squad, the cheapest of all, ahead of 11 of the 12 Steward kinds (above).

## Progression
Stars now open doctrines at 2, 4, 7, 10, 14, 18, 23 and 28 of the 36 stars of two worlds; the debrief says what a
mission opened. The remaining worlds' stars have room for more (wave 26).

## Tests
`rts-bled-dry` (fields on its own side only, a second main due and not due, bled dry, nothing saved for a tier with
empty fields, the last storm, a gatherer that stays), `rts-difficulty` (the Hard and Brutal lines name the right figure), `rts-hold-the-base` (a tower base falls or bleeds the hive dry within 40 minutes), `rts-campaign-balance` (Easy
and Normal won inside the par on every mission), and the tests of docs 230–234.
