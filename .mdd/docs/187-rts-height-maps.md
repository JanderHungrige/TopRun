---
id: 187-rts-height-maps
title: RTS Height Maps - All Six Maps Rebuilt With Plateaus, Ramps, Canyons, Rivers and Bridges, and a Seventh
edition: TopRun
depends_on: [165-rts-maps, 174-rts-campaign-maps, 184-rts-height-terrain, 185-rts-bridges, 179-rts-campaign-balance]
relates: [186-rts-terrain-art, 173-rts-missions, 144-rts-ai-balance]
source_files:
  - src/data/rts/match-map.ts
  - src/data/rts/saltpan-map.ts
  - src/data/rts/campaign-maps.ts
  - src/data/rts/mesas-map.ts
  - src/data/rts/maps.ts
  - src/data/rts/missions.ts
  - src/game/rts/brain-route.ts
  - src/game/rts/brain-kit.ts
  - src/game/rts/bot-commander.ts
  - src/game/rts/bot-fortify.ts
  - src/game/rts/bot-tech.ts
  - src/game/rts/hive-war.ts
  - src/game/rts/hive-ai.ts
  - src/game/rts/pack-ai.ts
  - src/game/rts/steward-ai.ts
  - src/game/rts/match-sites.ts
  - src/game/rts/glow.ts
  - src/data/rts/difficulty-stewards.ts
  - src/data/rts/difficulty-packs.ts
  - src/game/rts/det-trig.ts
  - src/game/rts/facing.ts
  - src/game/rts/match-move.ts
routes: []
models: []
test_files:
  - tests/unit/rts-campaign-maps.test.ts
  - tests/unit/rts-maps.test.ts
  - tests/unit/rts-campaign-balance.test.ts
  - tests/unit/rts-bot-match.test.ts
  - tests/unit/rts-ai-balance.test.ts
  - tests/unit/rts-pack-balance.test.ts
  - tests/unit/rts-steward-ai.test.ts
  - tests/unit/rts-height-maps.test.ts
  - tests/unit/rts-hive-ai.test.ts
  - tests/unit/rts-tech-tree.test.ts
  - tests/unit/rts-det-trig.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, maps, terrain, plateau, canyon, river, bridge, campaign, balance, ground-command]
path: Game/RTS/Map/HeightMaps
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues:
  - Normal skirmishes end in 9-13 minutes, under the 12-20 asked (wave 19)
  - A full turtle holds 40 minutes against Warpacks and Stewards on Normal (waves 16-19)
  - Brutal is beaten by the steady bot on two maps - Warpacks on the pass, Stewards on the mesas (wave 19)
  - Wave 19 (doc 216) - Normal now runs 12.1-13.0 minutes for the casual bot (the average player), 10.5-12.1 for the steady one
  - Wave 19 (doc 216) - the full turtle still holds on Normal on 11 of 21 family and map pairs (wave 21's enemy defences and siege)
  - Wave 19 (doc 216) - Brutal Warpacks now hold the pass; the steady bot beats Brutal on the vents (Warpacks) and the mesas (Stewards)
---

# RTS Height Maps

Question round, 2026-12-29: which maps get height — *"Alle 6, mach aber 7 draus"*: the dunes, the salt pan and the
four campaign maps are rebuilt, and a seventh map is made for height from the start.

## Principles (StarCraft's map craft, report *Echtzeitstrategie Design und Balance*)
- **A main on high ground with one ramp**, the natural expansion below it, near the ramp: the first defence is the
  ramp, the second base must be held on the low ground.
- **Several ways across**, of different kinds: an open gap, a bridge that can be blown, a slow ford, a long way round.
  Blowing every bridge never cuts a map in two (doc 185).
- **High ground in the middle** that is worth taking (sight over the routes) but open to fliers and flares.
- Turned maps stay exactly turned (the dunes, the salt pan, the seventh).
- The missions keep their lesson: the landing zone stays small and easy, the pass is still held through its gaps
  (now a gap and a bridge), the vents' fuel stays contested, the glass desert and the salt pan are the Stewards'.

## The maps
Built (2026-12-29). Rects are `[x0, y0, x1, y1]` cells, the turned maps listing one side's half. Each main's top holds
a whole base (435–513 open cells, measured) and its ramp lies 5–14 cells along the way from the HQ (the route's
*reach*, doc below), so the defence stands at the ramp's top and production behind it.

| Map | Plateaus (level 1, one side) | Ramps | Water and bridges | Main / reach |
|-----|------------------------------|-------|-------------------|--------------|
| Dunes (turned) | main `[0,43,24,63]`, middle mesa `[28,27,35,36]` | `[10,43,12,43]`, mesa `[29,36,31,36]` | canyon `[6,30,27,33]`, bridge `[16,30,18,33]` | 480 / 5.4 |
| Salt pan (turned) | main `[0,27,17,57]`, rise `[23,25,28,30]` | `[17,50,17,52]`, `[25,30,26,30]` | river `[10,0,12,19]`, `[10,20,33,22]`, `[30,23,33,31]`, fords `[10,8,12,10]`, `[30,28,33,31]`, bridge `[18,20,20,22]` | 493 / 8.2 |
| Landing zone | (doc 174's mains, the commander's open) | — | — | 2184 / 13.9 and 9.9 |
| Pass | south `[12,44,40,63]`, north `[12,0,40,18]` | `[29,44,31,44]`, `[40,53,40,55]`, `[29,18,31,18]` | the pass's canyon, bridge `[30,32,32,34]` | 513 and 486 / 6 and 7 |
| Vents | west `[0,16,15,46]`, east `[48,16,63,46]`, middle `[26,26,37,37]` | `[15,40,15,42]`, `[48,21,48,23]`, middle `[26,31,26,32]`, `[37,31,37,32]` | four canyons, four bridges (`ew`) | 435 / 9.2 and 8.2 |
| Glass desert (flats) | NW `[0,0,20,25]`, SE `[43,39,63,63]` | `[20,12,20,14]`, `[43,49,43,51]` | — | 500 and 480 / 9.2 and 7.4 |
| Mesas (turned, new) | main `[0,43,24,63]`, middle `[24,24,39,39]` with a level-2 crown `[29,29,34,34]`, west `[8,20,13,25]` | `[24,52,24,54]`, `[24,36,24,38]`, `[28,39,30,39]`, `[31,34,32,34]`, `[10,25,11,25]` | canyon `[0,30,14,33]`, bridge `[6,30,8,33]` | 480 / 11 |

What moved: rocks off the new ramps and cliffs (dunes `[14,39,15,39]`, `[28,52,29,53]`; mesas `[14,38,15,38]`; salt
pan `[2,23,3,24]`; pass `[6,42,7,44]`, `[7,17,9,18]`; flats `[17,28,19,29]`), the dunes' fourth field patch and a vent
onto the main, the mesas' natural below its ramp. A dunes ramp at `[17,43,19,43]` (nearer the middle) was tried and
dropped: the first hive wave came two minutes earlier and the bot lost all nine seeds.

## The seventh map: the mesas (*Tafelberge*)
64 × 64, turned about the middle, the Swarm's: both mains on mesas, a canyon round the middle mesa with bridges, a
river with fords on the flanks. Playable from the lab and (wave 14) the free skirmish. Built: the middle mesa has a
second level (its crown sees over the first), the canyon runs from the west edge to the middle mesa with one bridge a
side; no river (the salt pan has the rivers).

## How the brains use the height (built 2026-12-29)
StarCraft's lesson: hold the top of your ramp, never stand at a cliff's foot.
- **The way on foot** (`brain-route.ts`): every brain's staging points lie along the walking route between the two
  mains (a flow field to the enemy main's door, walked from the own main's), not on the straight line, which on a
  plateau ends at a cliff's foot. Cached per pair of mains, a 30-s slot and the bridges standing.
- **Home staging** (`homeStaging` in `brain-kit.ts`): points along the route but never past two cells short of where
  it first leaves the main's level or steps onto a ramp — the ramp's top. The commander's army rallies there (8) and,
  when the danger is on another level, holds it instead of running down; its defences stand there; its barracks and
  depot stand `BEHIND_FRONT = 3` cells further back, quarters and generators behind the HQ (−4). Each enemy family
  musters its home army there too (hive 7, pack 7, Stewards 6) and builds its production behind it.
- **Sites on the own level** (`findSite`): a building prefers the level of the point it is placed at, taking another
  level only if nothing is free within 6 more rings; defences take any level.
- **The sandbag line leaves the way out**: cells within 1.6 of the route stay open, so the army can leave; the turtle
  shuts its wall.
- **Waves against high ground** (`UPHILL = 1.5` in `hive-war.ts`): a wave against an HQ above its muster point waits
  until it is half as strong again as the army it knows.
- **Fighters keep their fights** (`unengaged`): an enemy army sent again at a moving danger leaves its fighting units
  on their targets (a new order drops a target until the next look round — a third of the army's fire was lost).
- **Glow**: cliffs glow (doc 184), and the Stewards keep one spire more (Easy 3, Normal 5, Hard 6, Brutal 7): on the
  plateau maps their light reached only 327–345 cells, short of the 350 their doc asks, and is 380 now. Brutal
  Steward income 1.25 → 1.4: their Brutal lost to the steady bot on the salt pan once the bot held its ramp.

## The same bits on every machine (added 2026-12-29, after the first image build)
The image build's tests (Linux, x86) and the Mac's (ARM) ended the same Brutal match differently: the Stewards took the
bot's base at 22 minutes on the Mac, the bot won inside 20 on the server. Math.sin, Math.cos and Math.atan2 come from
a C library whose last bit differs between processors (on this Mac 14 % of sines and 0.15 % of atan2 differ from
fdlibm's), and a 20-minute match grows one bit into another winner. The simulation now uses its own trigonometry
(`det-trig.ts`: fdlibm's kernels written in plain + − × ÷, which JavaScript rounds the same everywhere) for headings
(`angleOf`) and a vehicle's step (`match-move.ts`); `Math.hypot`, `Math.sqrt` and `%` are exact or JavaScript-built and
stay. A match now plays out bit for bit the same on the Mac, the server and the iPad. Drawing (tracks, the camera, the
radial) keeps Math's.

The new bits moved two Brutal matches across the line — the bot beat Brutal Warpacks on the dunes at 11.7 and Brutal
Stewards on the salt pan at 20.0, which the tests forbid. Brutal for both now mines 1.6 times as much (the Swarm's
Brutal figure; was 1.45 and 1.4) and their waves grow by three (docs 158, 164): the bot loses to Brutal on 6 of 7 maps
for each family, and to the Swarm's on all 7. The terrain-export check (doc 186) reads `tools/`, which the image build
leaves out: it runs where the art is made and skips in the image.

## Balance
The campaign bot (doc 179) must still win every mission on Easy and Normal inside its time band and not c1m6 on
Brutal; the skirmish bot tests (docs 126, 144, 158, 164) keep their bands. Measured before and after, recorded here.

**Measured 2026-12-29** (steady bot, seeds 1–3, minutes; *before* = the live game without height, *after* = this
wave with the same-bits trigonometry and the Brutal change above):

| Map, Normal | Swarm before → after | Warpacks before → after | Stewards before → after |
|-------------|----------------------|-------------------------|-------------------------|
| Dunes | won 13.4–16.8 → won 9.3 | won 10.3–18.5 → won 9.7–11.2 | won 11.5–15.3 → won 9.4–10.5 |
| Salt pan | won 13.9–16.3 → won 13.7–14.8 | won 11.8–12.0 → won 9.4–9.9 | won 12.4–16.2 → won 10.1 |
| Landing zone | won 15.9–17.1 → won 11.1 | won 12.3–14.2 → won 9.1 | won 8.2–8.6 → won 11.7–13.3 |
| Pass | won 10.3 → won 9.3 | won 9.1 → won 9.4–9.6 | won 8.7 → won 8.9 |
| Vents | lost 7.2 → won 10.8–11.1 | won 11.5–16.8 → won 9.1–9.8 | won 12.1–12.2 → won 10.7 |
| Glass desert | lost 10.3–10.5 → won 12.5–12.6 | lost 7.3 → won 10.6 | lost 8.9 → won 11.7–12.2 |
| Mesas (new) | — → won 13.6–17.4 | — → won 10.6–11.4 | — → won 10.5–11.2 |

Dunes, seed 1 (Swarm / Warpacks / Stewards): undefended base falls (Normal) 6.3 / 7.1 / 7.7 → 6.2 / 7.0 / 7.5; the
turtle falls at 17.1 / 25.6 / 17.7 → 19.9 / holds 40 / holds 40; Brutal beats the steady bot 9.3 / 11.5 / 10.9 →
6.5 / 13.3 / 7.1; Easy is won 9.3 / 9.1 / 9.6 → 9.7 / 9.2 / 10.1. Brutal on all seven maps: see docs 158 and 164 (the
bot loses to the Swarm on 7, to the Warpacks and the Stewards on 6). Campaign (campaign bot, seed 1, Easy / Normal /
Hard / Brutal): c1m1 6.4 6.4 6.5 6.7, c1m2 10.0 throughout, c1m3 8.9 9.0 10.6 lost 7.8, c1m4 9.2 9.5 11.3 lost 13.3,
c1m5 9.9 12.3 11.6 lost 7.1, c1m6 9.9 10.7 10.6 lost 6.5 — every band holds; with the stronger Brutal Warpacks the bot
now loses c1m3 and c1m4 on Brutal too (it won them before), which is what Brutal is for. The balance tests (campaign,
bot match, hold the base, Swarm, Warpack and Steward bands) all pass.

**What it shows.** Height is the defender's: the bot that holds its ramp top and the middle mesa loses almost nothing
to waves that come up a three-cell ramp or pass under the mesa (a hive wave of 13 died to an army of 11 that lost no
one), and the maps where the bot lost before (the vents, the glass desert) it now wins; the mesas, the Swarm's own map, are
the longest (13.6–17.4 against the Swarm). Matches on Normal got shorter
(about 9–13 minutes against 12–15) — under the 12–20 minutes the owner asked for. The full balance pass is wave 19's,
after the new units of waves 14–18 change every army; this wave keeps every measured band.

## Known issues
- Normal skirmishes end in 9–13 minutes against the 12–20 asked: the enemy families need to fight the high ground
  better (siege that outranges the ramp, waves that do not muster under a held mesa) — wave 19.
- A full turtle holds 40 minutes against the Warpacks and the Stewards on Normal: their waves of 11–16 cannot break
  ten MG nests and towers at a ramp — wave 16–18's siege units and wave 19.
- Brutal is beaten by the steady bot on two maps of seven: the Warpacks on the pass (15 minutes), the Stewards on the
  mesas (11) — the brains do not yet go round a held choke or mesa — wave 19.
