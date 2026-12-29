---
id: 164-rts-steward-ai
title: RTS Steward AI - The Steward Brain on Four Difficulties, Its Counters in the Fight Lab and Its Bot Balance
edition: TopRun
depends_on: [160-rts-stewards, 161-rts-shields, 162-rts-glow, 163-rts-rifts-renewal, 165-rts-maps, 141-rts-difficulty, 153-rts-balance-kit]
relates: [158-rts-warpack-ai, 125-rts-hive-ai, 144-rts-ai-balance, 126-rts-bot-match]
source_files:
  - src/game/rts/steward-ai.ts
  - src/game/rts/steward-ground.ts
  - src/game/rts/steward-mix.ts
  - src/data/rts/difficulty-stewards.ts
  - src/data/rts/steward-kinds.ts
  - src/data/rts/counters.ts
  - src/game/rts/enemy-brain.ts
  - src/scenes/rts/match-menu.ts
  - src/i18n/ui-en-rts.ts
  - src/i18n/ui-de-rts.ts
routes: []
models: []
test_files:
  - tests/unit/rts-steward-ai.test.ts
  - tests/unit/rts-counters.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: complete
phase: 1
mdd_version: 11
tags: [rts, stewards, ai, difficulty, balance, fight-lab, ground-command]
path: Game/RTS/Steward AI
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues:
  - Brutal is beaten by the steady bot on the mesas, which holds the middle mesa (11 minutes; wave 19)
---

# RTS Steward AI

## Purpose
The Stewards' brain plays by the same rules as the commander (no cheats below Hard, which mines 2 % more since wave 10, doc 172), on the four difficulties of doc
141, and is balanced against the steady, turtle and passive bots to the same targets as the Swarm and the Warpacks.
Its character: it **grows its ground first** (spires toward its patches and the middle), fights with few, dear units,
**pulls hurt units back** onto its glow to let their shields come back, **opens a rift** at the front when a wave is
under way, and gets stronger the longer the match lasts.

## Brain (`steward-ai.ts`)
Thinks every 20 ticks like the others and reuses the hive's wave, scout, raid and expansion steps (docs 141, 158):
- **Economy:** gleaners to `gleaners` mining; light comes from the glow; ascension at the difficulty's times
  (`tierUp`).
- **Ground** (`steward-ground.ts`): once its first chamber is planned, a spire whenever its light income is below
  the difficulty's `lightWant` (at most `spiresMax`, one at a time), on the lit cell nearest the next goal and at
  least 4 cells from every glow source — the contested field, then the middle, then the way to the commander, each
  reached when a source stands within 6 cells; a new beacon at the contested field from `expandAt` (its expansion is a
  beacon, doc 162).
- **Buildings:** a chamber at `firstChamberGleaners` gleaners, a second at `secondChamberAt`, chambers for supply; the
  cradle and the renewal gate after ascension 1.
- **Mix** (`steward-mix.ts`): lancers as the core; one seer for `seersPer` lancers; the callers of the tier
  (`callers`, from two lancers); skimmers for raids on Hard and Brutal and one for each commander gunship; a bulwark
  for `bulwarksPer` lancers after ascension 2. When the commander's tanks are worth at least its rifle squads, a seer
  for every lancer and a bulwark for every two; against a walled base (six or more walls, gates, bunkers and armed
  buildings) a seer for every two lancers. Light-hungry kinds give way to lancers when light is short.
- **Shields:** a fighter at home or in a wave that has lost its shield and half its hit points walks back to the
  nearest lit cell of its own ground until its shield is full (`pullBack`, not on Easy).
- **Rifts:** when a wave attacks and a caller is within 10 cells of the front, it opens a rift there; the waiting army
  at home and new units come through.
- **Waves:** the hive's waves (doc 141) with the difficulty's `firstWave`, `waveEvery`, `minWave`, counted in supply
  (a Steward is worth more than a pack figure).

## Difficulties (`difficulty-stewards.ts`)
`STEWARDS: Record<Difficulty, StewardParams>` extending the shared `WaveParams`; start values from the Warpacks'
table with later waves (the Stewards are strong late), set by the playtests below. **Since doc 229** Hard's first
wave comes at 5:30 with six supply growing by three, and Hard mines ×1.35; Easy and Normal mine ×0.9.

## Balance
- **Fight lab and counter matrix** (doc 153) take the Steward units (the caller is left out of the bands: its worth is
  the rift, not its beam). The counters as measured (`counters.ts`):

  | winner | loser | kind | why |
  |---|---|---|---|
  | tank | lancer | soft | splash and a heavy shell burst through the shield; armour against a light beam |
  | lancer | rocket | soft | quick beams against a slow reload, and no large body for the rockets' bonus |
  | lancer | artillery | soft | the shield soaks the first shells while it walks inside the minimum range |
  | lancer | gunship | soft | beams reach fliers, and one big flier cannot dodge them |
  | seer | rocket | soft | orbs burst among a slow-loading team from beyond its range |
  | rocket | bulwark | soft | rockets into a large body |
  | bulwark | tank | soft | a deep shield and a beam made for large bodies |
  | bulwark | rifleman | soft | armour 3 against rifles' small calibre (doc 229) |
  | bulwark | artillery | soft | the shield holds while it walks inside the minimum range |
  | rifleman | skimmer | hard | ground fire into a light flier that has to come close to strike |
  | skimmer | gunship | hard | the gunship cannot shoot at fliers |

  Bands as in doc 153 (even pairs 0.5–2, soft counters at 1.2 or more and turned by twice the money).
- **Bot playtests** on the salt pan, fog on, 40-minute limit, the same targets as doc 158:

  | Stewards | steady bot (seeds 1–9) | turtle (seeds 1–3) | passive (seeds 1–3) |
  |---|---|---|---|
  | Easy | wins all, inside 15 min | holds 25 min or more | falls after 8 min or more |
  | Normal | wins 7 or more | falls between 14 and 25 min | falls inside 8 min |
  | Hard | wins 3 to 6, matches 10–30 min | falls inside 15 min | falls inside 7 min |
  | Brutal | wins 2 or fewer | falls inside 12 min | falls inside 6 min |

- The steady bot burns glow with its tanks and artillery by doc 162's rule and builds flak against skimmers.

## Texts
The difficulty menu's lines per family (`rts.d.easyGlow` … `rts.d.brutalGlow`).

## Measured (filled in by the playtests)
Headless, fog on, the salt pan, 40-minute limit; the steady bot's wins of nine seeds with the match lengths, the
turtle's and the passive base's fall in minutes (l = the Stewards won). 2026-12-28.

Fight lab first (doc 153 bands): the planned lancer (18 damage, 90 hit points, 80 shield) beat every commander unit at
equal value (riflemen 0.42, rockets 0.23, tanks 0.59 — the tank was meant to counter it) → 14 damage, 70 hit points,
60 shield. Seer orbs 30 → 20 with +25 against large bodies, range 10 → 9; the bulwark 250 + 175 light → 200 + 125,
300 + 400 → 250 + 300, its beam 40 → 30 with a 0.5 splash. Three planned counters did not hold and are even pairs now:
`lancer > rifleman` (1.49 the riflemen's way), `seer > tank` (1.26 the tank's), `artillery > seer` (0.77). Two
planned hard counters were turned by twice the money and are soft: `lancer > gunship`, `bulwark > artillery`.

What the playtests found and changed, in order:
- **Spires** at the nearest lit cell to the contested field crowded its patches (patches never glow, so the goal was
  never reached): eight spires lit 377 cells, and on Hard ten spires by 6:00 left an army of five. Spires now come
  after the first chamber, at least 4 cells from every glow source, on the lit cell nearest the goal; a goal counts as
  reached when a source stands within 6 cells; at most 2 / 4 / 5 / 6 by difficulty (`lightWant` 1.4 / 1.8 / 2 / 2.2).
- **Tanks**: the steady bot answers the Stewards with tanks (15–26 a match, the lancer's counter) → when its tanks are
  worth at least its rifle squads the Stewards want a seer for every lancer and a bulwark for every two (as the
  Warpacks' brawlers answer tanks, doc 158).
- **Walls**: against six or more walls, gates, bunkers and armed buildings a seer for every two lancers (their long
  siege orbs): Hard cracked the turtle at 13.7–17.0, now 13.2–14.1.
- **Hard** first wave 4:30 with eight units → 4:00 with seven (the steady bot won nine of nine, now six).
- An earlier ascension on Hard (4:00 / 8:30) made it weaker: research instead of units in the first waves.

Final tables:
| Stewards | steady | turtle | passive |
|---|---|---|---|
| Easy | 9/9, 9.0–10.4 | 29.4, 32.7, 33.8 | 8.5 |
| Normal | 9/9, 11.0–13.9 | 18.3–19.5 | 7.0 |
| Hard | 6/9, 12.8–14.4 (seeds 2, 3, 8: l18.4, l15.6, l16.9) | 13.2–14.1 | 5.7 |
| Brutal | 0/9, l7.3 | 12.7 | 5.6 |

Every target is met but one, by a little: Brutal cracks the turtle at 12.7 (target inside 12), as the Warpacks do
(12.6). Brutal's first wave at 4:00 with a quarter more income breaks the steady bot at 7:20 on every seed — harsh, and
inside its target. Seeds often play the same match (as for the other families). The probe and sweep scripts are dev
tools, not part of the suite.

## Brutal on the height (wave 13, doc 187)
With the height the defender's, the steady bot beat Brutal on the dunes (14.6 minutes), the salt pan (20.0, the test's
edge) and the mesas (10.7), and held the landing zone 30 minutes, once the simulation computed the same bits
everywhere (doc 187). Brutal now mines 1.6 times as much (was 1.4; the Swarm's Brutal figure) and its waves grow by
three: the bot loses on six of the seven maps (dunes 7.1, salt pan 6.6, landing 12.4, pass 6.2, vents 6.3, glass
desert 6.6) and wins only the mesas (10.8), where it holds the middle mesa — a known issue for wave 19. Normal, Hard and
Easy are unchanged.

## Test plan
- `stewardBrain` mines, spreads its glow with spires, builds a chamber, reaches ascension 1 and trains every unit of
  its tier; it opens a rift during a wave.
- Hurt units walk back onto the glow (Normal and up).
- Difficulty balance: the table's ends as tests (Easy is beaten by the steady bot inside 15 minutes; Brutal is not
  beaten inside 20; an undefended base lasts 8 minutes on Easy and falls inside 6 on Brutal).
- The counter matrix test covers the new pairs.
