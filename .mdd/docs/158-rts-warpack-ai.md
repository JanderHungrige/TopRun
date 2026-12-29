---
id: 158-rts-warpack-ai
title: RTS Warpack AI - The Pack Brain on Four Difficulties, Its Counters in the Fight Lab and Its Bot Balance
edition: TopRun
depends_on: [154-rts-enemy-families, 155-rts-warpacks, 156-rts-war-cry, 157-rts-wrecks, 141-rts-difficulty, 153-rts-balance-kit]
relates: [125-rts-hive-ai, 144-rts-ai-balance, 126-rts-bot-commander]
source_files:
  - src/game/rts/pack-ai.ts
  - src/game/rts/pack-tiers.ts
  - src/game/rts/pack-loot.ts
  - src/data/rts/difficulty-packs.ts
  - src/data/rts/difficulty.ts
  - src/data/rts/counters.ts
  - src/game/rts/hive-war.ts
  - src/game/rts/hive-intel.ts
  - src/game/rts/hive-raids.ts
  - src/game/rts/hive-expand.ts
  - src/game/rts/bot-fortify.ts
  - src/game/rts/bot-commander.ts
  - src/game/rts/enemy-brain.ts
  - src/game/rts/hive-tiers.ts
  - src/scenes/rts/match-menu.ts
  - src/i18n/ui-en-rts.ts
  - src/i18n/ui-de-rts.ts
routes: []
models: []
test_files:
  - tests/unit/rts-pack-ai.test.ts
  - tests/unit/rts-pack-balance.test.ts
  - tests/unit/rts-counters.test.ts
  - tests/unit/rts-balance-report.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: complete
phase: 1
mdd_version: 11
tags: [rts, warpacks, ai, difficulty, balance, fight-lab, ground-command]
path: Game/RTS/Warpack AI
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues:
  - Brutal is beaten by the steady bot on the pass, the narrowest choke (15 minutes; wave 19)
  - Wave 19 (doc 216, Brutal x1.8) - the pass now holds on Brutal; the vents do not (the steady bot wins at 11.5)
---

# RTS Warpack AI

## Purpose
The Warpacks' brain (`packBrain`), playing by the rules through `issue()` like the hive's (docs 125, 141), with the
family's own character: it attacks often, times its storm, loots the battlefield, sends barrel runners at walls and
walkers late. Balanced on the four difficulties to the same targets as the Swarm (doc 144) and checked in the fight
lab (doc 153).

## Brain
- **Economy:** scavs mine minerals (the hive's chore), a crew loots scrap — the heaps near home first, then wrecks
  near home — and grows with the tier: 3 scavs, then 5 at renown 1, 7 at renown 2. From Normal, after a fight it sends
  two scavs to loot fresh wrecks out in the field when no enemy is near them.
- **Buildings:** a pit once it has its first scavs, more pits when supply runs short and at a set time, the yard at
  renown 1, a second camp at the free mineral field from the difficulty's time (Hard, Brutal).
- **Renown** at the difficulty's times, saving for it a minute before (like the hive's evolution).
- **Mix:** brawlers and lobbers by a ratio (more lobbers when the commander leans on tanks); from renown 1 one
  ringleader for every few packs (at most the difficulty's number), barrel runners when the commander has walls or
  armed buildings (one for every few of them), kites when it has gunships or by a share; from renown 2 walkers by a
  share.
- **Waves:** the hive's wave logic (doc 141: muster, attack, fall back, defend) with the difficulty's times; it also
  starts a wave when the war cry is full and the army is big enough. The **storm** is called when the meter is full
  and at least 8 Warpack figures are at the front, or the wave is within 10 cells of the commander's HQ.
- **Scouting and raids:** a scav scouts (a kite once it has one, Hard and Brutal); kites raid the mineral line (Hard,
  Brutal), as the hive's gliders do.

## Difficulties (`src/data/rts/difficulty-packs.ts`)
Code: `src/game/rts/pack-ai.ts` (the brain), `pack-loot.ts` (loot crew), `pack-tiers.ts` (the mix), `enemy-brain.ts`
(the brain for a family); the Swarm's wave, scouting, raid and expansion steps (`hive-war`, `hive-intel`, `hive-raids`,
`hive-expand`, the tier steps of `hive-tiers`) read the family's kinds and serve both.

The same steps as the Swarm (doc 141): Easy attacks late and small, never expands or raids, reaches renown 1 late
and never renown 2; Normal plays the plain rules; Hard scouts with kites, raids, expands, renowns early and (since
wave 10, doc 172) mines a fifth more; Brutal is eager and has the open cheats (mines 1.6 times as much — 1.45 until wave 13, doc 187 — no fog) and its waves grow by three. Easy fires its storm as soon as the meter is full;
from Normal the storm is timed. Numbers settled by the bot playtests below.

**Since doc 229:** Normal (and Easy) mines ×0.9, its waves come every 165 s from five packs, renown at 5:40 and 11:30; Hard starts at 5:00 with
six packs growing by three, 17 scavengers, mining ×1.25. The camp moves to another field on its own side when its own
runs dry, and storms with all it has once it is bled dry (`hive-expand.ts`).

## Balance
- **Fight lab and counter matrix** (doc 153) take the Warpack units. New counters:

  | winner | loser | kind | why |
  |---|---|---|---|
  | tank | brawler | soft | armour against fists, and splash into the pack |
  | brawler | rifleman | soft | in the open a pack reaches the line (walls turn it, doc 129) |
  | brawler | rocket | soft | a fast pack overwhelms a slow reload |
  | brawler | artillery | soft | a pack runs inside a siege gun's minimum range |
  | rifleman | lobber | soft | five rifles against three throwers |
  | lobber | tank | soft | charges stuck on armour |
  | lobber | rocket | soft | charges burst among a slow-loading team |
  | lobber | gunship | hard | airburst charges and their bonus against a large, low flier |
  | rocket | ringleader | soft | rockets into a large body |
  | ringleader | artillery | hard | a siege gun cannot fire inside its minimum range |
  | rocket | walker | soft | rockets into a large body |
  | walker | rifleman | soft | armour 3 against rifles' small calibre |
  | walker | artillery | soft | armour 3 shrugs off shells while it walks into its own range |
  | rifleman | kite | hard | ground fire into a flier that has to come close |
  | rocket | kite | soft | ground fire into a flier that has to come close |
  | kite | gunship | hard | the gunship cannot shoot at fliers |

  Bands as in doc 153: even pairs inside 0.5–2, soft counters at 1.2 or more and turned by twice the money, mirror
  pairs inside 0.7–1.4.
- **Bot playtests** with the steady, turtle and passive bots (doc 144's targets):

  | Warpacks | steady bot (seeds 1–9) | turtle (seeds 1–3) | passive (seeds 1–3) |
  |---|---|---|---|
  | Easy | wins all, inside 15 min | holds 25 min or more | falls after 8 min or more |
  | Normal | wins 7 or more | falls between 14 and 25 min | falls inside 8 min |
  | Hard | wins 3 to 6, matches 10–30 min | falls inside 15 min | falls inside 7 min |
  | Brutal | wins 2 or fewer | falls inside 12 min | falls inside 6 min |

- The steady bot plays against either family: it builds flak when it sees any enemy flier.

## Measured (filled in by the playtests)
Headless, fog on, skirmish map, 40-minute limit; the steady bot's wins of nine seeds with the match lengths, the turtle's
and the passive base's fall in minutes (l = the Warpacks won, n = no result). 2026-12-28.

Fight lab first (doc 153 bands; the unit changes are in doc 155): brawlers at 125 beat everything (riflemen 2.87, tanks
1.57), lobbers outranged the rifles (2.34); after the changes every listed counter holds, twice the money turns every
soft one, and two pairs became counters of their own: `walker > artillery` (soft, armour 3 walks into its range) and
`brawler > artillery` (soft, inside its minimum range) — the plan's `artillery > brawler` did not hold in the open
lab, as the Swarm's warriors already showed (1.65). New hard counters: `ringleader > artillery`, `lobber > gunship`.

First match (Normal, seed 1): the commander won at 10.6 — the brain built five pits for three packs and let 895 scrap
lie. What the playtests found and changed, in order:
- **Loot crew** counted its scavs by where they stood, not where they looted: every think it sent more to a wreck in
  mid-field, and fifteen walked into the commander's army. Now counted by their wreck. Field looting also keeps out of
  the range of the commander's guns (towers killed 54 scavs in one turtle match).
- **No ground anti-air**: one gunship wore a whole army down at home → lobbers hit fliers (doc 155).
- **First waves**: Normal's first wave of four packs at 5:00 broke the steady bot every time (L7.1 on nine of nine
  seeds); a pack has 45 % more health per mineral than the Swarm's warriors. Normal now waits for 6:00 and six packs
  with one brawler pack for each lobber squad (9/9 to the bot); Hard and Brutal wait for eight packs (a third of that
  against an open base with no army: *they smell weakness* — so the passive base falls in time without small waves
  dying on a turtle's towers).
- **Easy**: its storm goes off as soon as the meter is full, wherever its packs are (`smartStorm` false), and it has
  seven scavs; with nine it still beat the steady bot on three seeds.
- **Scrap**: against the turtle the heaps ran dry at 12:00 and every unit needed scrap → brawlers cost no scrap, the
  yard presses scrap (doc 157), the pits keep the price of a walker back while the yard waits for one, and scrap kept
  back no longer stops units that need none (minerals piled up to 4000).
- **Barrel runners** died by the dozen for a third of a wall piece → +600 vs buildings (doc 155).
- **Hard** reaches renown 2 at 8:30 (9:30) and wants a walker for every three packs (five) to crack the turtle.

Final tables:
| Warpacks | steady | turtle | passive |
|---|---|---|---|
| Easy | 9/9, 9.4–11.3 | l35.1, l38.5, l38.4 | 8.3 |
| Normal | 8/9, 10.5–20.1 (seed 6: l13.2) | 18.5–22.6 | 7.0 |
| Hard | 4/9, 10.1–18.3 | 14.3–15.4 | 5.9 |
| Brutal | 1/9, 10.2–15.8 | 12.6 | 5.8 |

Every target is met but two, by a little: Hard cracks the turtle at 14.3–15.4 (target inside 15) and Brutal at 12.6
(inside 12). The Warpacks have no long-range siege beyond the walker, so a walled base holds a little longer against
them than against the Swarm (14.1–14.8, 10.2); left as it is, recorded here.

Seeds 2 and 3, 5 and 6, 8 and 9 often play the same match: the seed moves little in these matches (as for the Swarm).
The sweep and probe scripts used for these tables are dev tools, not part of the suite.

## Brutal on the height (wave 13, doc 187)
With the height the defender's, the steady bot beat Brutal on the dunes (11.7 minutes), the pass (9.1) and the vents
(11.4) once the simulation computed the same bits everywhere (doc 187). Brutal now mines 1.6 times as much (the Swarm's
Brutal figure) and its waves grow by three: the bot loses on six of the seven maps (dunes 13.3, salt pan 4.9,
landing 7.2, vents 7.5, glass desert 4.9, mesas 11.6) and wins only the pass (15.0) — a known issue for wave 19.
Normal, Hard and Easy are unchanged.

## Test plan
- `packBrain` mines, loots scrap, builds a pit and a yard, reaches renown 1 and trains every unit of its tier.
- It calls the storm only with a full meter at the front.
- Barrel runners are trained when the commander has walls; none against an open base.
- Difficulty balance: the ends of the table above as tests (Easy is beaten by the steady bot inside 15 minutes; Brutal
  is not beaten inside 20; an undefended base lasts 8 minutes on Easy and falls inside 6 on Brutal).
- The counter matrix test covers the new pairs.

## Wave 16 (2026-12-29)
The brain trains wave 16's eleven by shares of what they answer, keeps patchers and drummers behind the army, carries
packs in haulers, sets skulkers in wait and raids with dust racers; world 1 brings them in by mission: doc 201. The
bands above still hold (doc 203).
