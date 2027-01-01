---
id: 274-rts-hewers
title: RTS Ice Hewers - The Winter's Own People, Who Live on the Cold and Lose Everything to a Fire
edition: TopRun
depends_on: [154-rts-enemy-families, 267-rts-cold, 268-rts-ice, 161-rts-shields]
relates: [155-rts-warpacks, 271-rts-winter-campaign, 275-rts-hewer-brain, 276-rts-hewer-art]
source_files:
  - src/data/rts/hewer-kinds.ts
  - src/data/rts/families.ts
  - src/data/rts/match-kinds.ts
  - src/data/rts/research.ts
  - src/data/rts/cold.ts
  - src/game/rts/ice-coat.ts
  - src/game/rts/douse.ts
  - src/game/rts/heat.ts
  - src/game/rts/shields.ts
  - src/game/rts/blizzard.ts
  - src/game/rts/match-economy.ts
routes: []
models: []
test_files:
  - tests/unit/rts-hewers.test.ts
data_flow: writes-existing
last_synced: 2027-01-01
status: in_progress
phase: 1
mdd_version: 11
tags: [rts, hewers, ice-orcs, enemy-family, winter, cold, ice, units, ground-command]
path: Game/RTS/Ice Hewers
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Ice Hewers

## Purpose
The owner (2027-01-01): *"Let's have a new winterrace. Ice orcs"*. A fourth enemy family, at home only in the winter. **Eishauer** in German (they hew everything they own from ice, and *Hauer* is also the word for
a tusk), **Ice Hewers** in English. Every name, look and rule here is the game's own.

They turn the winter round. For the commander warmth is life and cold is slow; for them **cold is strength and warmth is ruin**. So every fire the commander lights to keep the troops going is also the weapon that
beats them, and the first thing they come for.

They were here before the Stewards' lamps, and the lamps held them back. Nobody says so: but where a light of the Stewards goes out, their land grows.

## Look (doc 276)
Broad and heavy, a head taller than a soldier, blue-grey skin, shaggy white and grey pelts, rime in beard and brows, two short lower tusks bound with rings; tools and weapons of blue ice, bone and black iron.
Sleds on runners, no wheels, no engines, no smoke: nothing of theirs burns.

## What makes them different
1. **The coat of ice.** Units and buildings carry a coat of ice over their hit points (`shield` in the tables, doc 161's pool). In the cold it grows back: after 3 s without a hit a tenth of it a second, in a blizzard even under fire.
   **Where a fire warms the ground it melts**, a quarter a second, and does not come back. Flames (`burns`) take it off twice as fast. The coat is about a third of what a Hewer can take, so a fire is worth a third more guns.
2. **Never cold, badly warm.** They carry no warmth and lose no pace in the cold; in a blizzard they are a **quarter faster**. On warm ground, once the coat is gone, they go at **70 %** and strike a third more slowly (`FROSTY.faint`).
3. **Sure on ice.** Nothing of theirs breaks a lake; their large ones drown only when a shell opens the ice under them; sleds run 1.4 times as fast on it. The commander's way round is their way across.
4. **Blue ice** is their second purse: it grows on their halls by itself (`presses`), **twice as fast in a blizzard, not at all where it is warm**. They need no vents and loot no wrecks. A heat plant beside their yard starves it.
5. **They chill.** Their blocks of ice take seconds of warmth from whom they hit (`chills`).
6. **They snuff fires out** (`douses`): a drum is out for good, a heat plant for 20 s, a field kitchen for 15 s.
7. **They call the snow.** A storm caller blows its horn for 6 s, standing, heard by all and marked on the minimap: then a blizzard begins at once. Killed or frightened off before, it does not. At most one blizzard every 120 s comes this way.
8. **They lie in the drift.** Drift stalkers are unseen while they stand still in the cold (`camo`, doc 169); warm ground gives them away.

## Units (`src/data/rts/hewer-kinds.ts`)
Tuned in the fight lab and by playtests (doc 275). `ice` is the blue ice, `coat` the pool over the hit points.

| kind | DE / EN | role | cost | ice | supply | hp | coat | armour | speed | weapon |
|---|---|---|---|---|---|---|---|---|---|---|
| cutter | Eisschneider / Ice Cutter | worker: mines and builds | 50 | 0 | 1 | 40 | 10 | 0 | 2.5 | melee 4 / 1.2 s |
| axer | Beilträger / Axe Bearers | squad of 4, the line | 175 | 0 | 3 | 170 | 100 | 1 | 2.5 | melee 7 / 1.1 s |
| icethrower | Brockenwerfer / Block Throwers | squad of 3, ground and air | 100 | 25 | 3 | 105 | 55 | 0 | 2.2 | 8 (+14 vs large), range 5.5, splash 0.4, 2.4 s, chills 6 s |
| damper | Löscher / Snuffers | squad of 2, puts fires out | 75 | 25 | 2 | 85 | 55 | 0 | 3.0 | 4, range 3.5, 1.2 s, chills 10 s, douses |
| driftstalker | Schneeschleicher / Drift Stalkers | squad of 3, lies in wait | 125 | 25 | 2 | 110 | 65 | 0 | 2.7 | melee 10 / 1.1 s, hidden |
| stormcaller | Sturmrufer / Storm Caller | calls a blizzard; large | 175 | 75 | 4 | 400 | 220 | 2 | 2.2 | melee 18 / 1.3 s |
| sledge | Jagdschlitten / Chase Sled | fast, harpoon that holds vehicles | 100 | 40 | 2 | 135 | 80 | 1 | 3.6 | 9 (+26 vs large), range 5.5, 2.2 s, snare 2 s |
| stormbird | Sturmvogel / Storm Bird | scouts and raids from the air | 100 | 40 | 2 | 75 | 35 | 0 | 3.4 | 8 (+4 vs buildings), range 3, 0.9 s, ground and air |
| shagback | Zottelbulle / Shagback | the beast that walks through walls; large | 225 | 125 | 6 | 560 | 280 | 2 | 1.8 | melee 30 (+40 vs buildings) / 1.7 s, splash 0.8 |
| glacier | Gletscherwerfer / Glacier Sling | siege on a sled; large | 175 | 100 | 4 | 140 | 85 | 1 | 1.3 | 32 (+30 vs buildings), range 11 (not inside 3), splash 1.2, 4 s, chills 12 s |

## Buildings
| kind | DE / EN | cost | ice | supply | hp | coat | armour | size | makes | notes |
|---|---|---|---|---|---|---|---|---|---|---|
| icehall | Eishalle / Ice Hall | 400 | 0 | 10 | 1600 | 400 | 2 | 3 | cutter | main building, drop-off, researches deep frost, 0.5 ice a second |
| lodge | Fellhaus / Pelt Lodge | 150 | 0 | 8 | 750 | 150 | 1 | 2 | axer, icethrower, damper, driftstalker, stormcaller | |
| sledyard | Schlittenhof / Sled Yard | 150 | 50 | 0 | 850 | 150 | 2 | 3 | sledge, stormbird, shagback, glacier | drop-off, 0.9 ice a second; deep frost 1 |
| icesling | Eisschleuder / Ice Sling | 125 | 0 | 0 | 560 | 140 | 1 | 2 | – | guard against the ground: 18 (+10 vs large), range 6, 2 s, splash 0.5, chills 5 s |
| spearmast | Speermast / Spear Mast | 100 | 0 | 0 | 440 | 110 | 1 | 2 | – | guard against fliers: 10, range 9, 0.5 s, splash 0.5 |

**Deep frost** (`deepfrost`, DE *Tiefer Frost*), the tier research at the hall: 150 + 75, 60 s; 200 + 125, 90 s. Level 1: the yard, snuffers, drift stalkers, the storm caller, sleds, birds. Level 2: shagbacks and glacier slings.
Each level gives every Hewer +1 armour, as the other families' tiers do.

Nothing of theirs leaves a fire when it falls (ice does not burn); no wrecks either.

## Only where it is cold
In a free battle the Ice Hewers are offered on winter maps only. Worlds stay separate.

## Tests
`rts-hewers.test.ts`: the tables (side, makers, needs); the coat grows back in the cold, faster in a blizzard, melts on warm ground and under a flame; the pace by blizzard, warmth and ice; no lake breaks under them; blue ice by cold, blizzard and warmth;
a block chills; a snuffer puts out drum, plant and kitchen, and the plant and the kitchen burn again after their time; a storm caller's blizzard, and none when it falls first; a drift stalker is given away by a fire; nothing burns after them; the same seed gives the same match.
