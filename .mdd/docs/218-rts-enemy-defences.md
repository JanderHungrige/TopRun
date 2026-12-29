---
id: 218-rts-enemy-defences
title: RTS Enemy Defences - A Ground Gun and an Anti-Air Gun for Each Family, Built by the Enemy Brains
edition: TopRun
depends_on: [129-rts-defences, 216-rts-full-test-report]
relates: [141-rts-difficulty, 144-rts-ai-balance, 161-rts-shields, 162-rts-glow, 199-rts-warpack-pit-2, 200-rts-warpack-yard-2, 206-rts-steward-brain-2, 210-rts-swarm-wings-2]
source_files:
  - src/data/rts/guards.ts
  - src/data/rts/families.ts
  - src/data/rts/art.ts
  - src/data/rts/swarm-kinds.ts
  - src/data/rts/warpack-kinds.ts
  - src/data/rts/steward-kinds.ts
  - src/data/rts/difficulty.ts
  - src/data/rts/difficulty-packs.ts
  - src/data/rts/difficulty-stewards.ts
  - src/game/rts/enemy-fortify.ts
  - src/game/rts/hive-ai.ts
  - src/game/rts/pack-ai.ts
  - src/game/rts/steward-ai.ts
  - src/render/rts/standins.ts
  - src/render/rts/standins-patch.ts
  - src/scenes/rts/match-scenery.ts
  - src/i18n/ui-en-rts.ts
  - src/i18n/ui-de-rts.ts
  - tools/blender/rts/render.py
  - tools/blender/rts/kit/scrap.py
  - tools/blender/rts/assets/lasher.py
  - tools/blender/rts/assets/stalk.py
  - tools/blender/rts/assets/redoubt.py
  - tools/blender/rts/assets/skyhook.py
  - tools/blender/rts/assets/ward.py
  - tools/blender/rts/assets/corona.py
routes: []
models: []
test_files:
  - tests/unit/rts-enemy-defences.test.ts
  - tests/unit/rts-art-sets.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: all
mdd_version: 11
tags: [rts, defences, towers, anti-air, enemy-ai, swarm, warpacks, stewards, balance, ground-command]
path: RTS/Enemies/Defences
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues:
  - "Warpacks on Hard: the steady bot wins 29 % (6 of 21 pairs), one under doc 144's band — wave 26."
---

# RTS Enemy Defences

## Purpose
Doc 216's full test found two things the enemy families lacked: a base fell the moment its army did, and the
commander's siege units (artillery, mortar teams) had nothing to besiege. StarCraft's three races each hold their
ground with static defence — a ground gun and an anti-air gun — and both give a beaten defender a few seconds to
rebuild and give the attacker a reason to bring range. Each family now has two of its own, in its own look, and its
brain builds them by difficulty.

## The six (original designs, no names from other games)
| Family | Kind | Name (EN / DE) | Hits | What it is |
|--------|------|----------------|------|------------|
| Swarm | `lasher` | Lasher / Peitscher | ground | A rooted chitin mound with a toothed maw and three curling, barbed tendrils with glowing hooks that whip what comes close. |
| Swarm | `stalk` | Acid Stalk / Säurestängel | air | A tall ribbed flesh stalk with side sacs; its glowing acid head spits globs at fliers. |
| Warpacks | `redoubt` | Scrap Redoubt / Schrottschanze | ground | A mound of trodden earth walled with leaning scrap plates and hide sacks; a squat slug cannon behind a riveted shield with the family's three slash marks turns on it. |
| Warpacks | `skyhook` | Skyhook / Himmelshaken | air | A splayed scaffold of girders with a junk crane jib and a hook on a chain; a ganged four-barrel flak mount turns on its platform. |
| Stewards | `ward` | Ward / Wächterstein | ground | A hexagonal plinth with three blades leaning in like a claw round a burning orb, a halo under it; the beam leaves from the orb. |
| Stewards | `corona` | Corona / Lichtkranz | air | A slender stem with three halos of falling size and a crown of five blades round a burning core that throws its chain of light at fliers. |

## Figures
Set so one of them stops a lone unit of its tier and a few slow a wave; two of each cost about what the commander pays
for an MG nest and a flak gun (doc 129), so an enemy that fortifies has fewer units to send.

| Kind | Cost | Time | HP (+shield) | Armour | Size | Weapon |
|------|------|------|--------------|--------|------|--------|
| lasher | 100 | 30 | 700 | 2 | 2 | 18 dmg, range 3, 1.1 s, splash 0.4, ground |
| stalk | 75 | 25 | 450 | 1 | 2 | 11 dmg, range 8, 0.7 s, splash 0.5, air |
| redoubt | 125 | 30 | 700 | 2 | 2 | 20 dmg, range 6, 2.0 s, splash 0.5, vsLarge 8, ground |
| skyhook | 100 | 25 | 550 | 2 | 2 | 10 dmg, range 9, 0.5 s, splash 0.6, air |
| ward | 125 | 30 | 400 + 400 | 1 | 2 | 20 dmg, range 7, 1.5 s, ground |
| corona | 100 | 25 | 350 + 350 | 1 | 2 | 9 dmg, range 9, 0.45 s, air |

Steward defences need glow to be placed like every Steward building (doc 162) and their shields come back in a spire's
field (doc 161). Warpack defences leave rubble when they fall, like every Warpack building (`wreckOfBuilding`: the
family scavenges, doc 200); the Swarm's living guns leave none.

## How the brains build them (`enemy-fortify.ts`)
One shared rule (`fortify`), the family's two kinds (`FamilyKinds.guards` in `families.ts`) and the difficulty's numbers
(`GUARDS` in `guards.ts`, the `guards` field of each family's difficulty table):

| | Easy | Normal | Hard | Brutal |
|-|------|--------|------|--------|
| ground guns at the main | 0 | 1 | 2 | 3 |
| anti-air at the main | 0 | 1 (once fliers are seen) | 1, +1 once fliers are seen | 2, +1 once fliers are seen |
| at each new base | 0 | 0 | 1 ground | 1 ground, 1 air |
| not before (s) | — | 360 | 240 | 300 |

**The Swarm builds fewer and later** (`SWARM_GUARDS`): Hard 1 ground gun at the main from 300 s (anti-air once fliers
are seen, 1 ground gun at each new base), Brutal 2 ground and 1 anti-air from 360 s (+1 anti-air once fliers are seen,
1 ground gun at each new base). Each of its guns costs it a drone — a drone becomes the building — and its early waves
are its strength: with the shared table the steady bot won 71 % of Hard and 76 % of Brutal against it (before the
defences 43 % and 0 %).

- Ground guns go between the main and the commander (`homeStaging`, 7 cells toward the front), anti-air closer in
  and behind the front (5 cells); an outpost's guns stand at the outpost. A base counts the guns within 9 cells of it.
  At most one is under construction at a time, and none while the base is under attack (an enemy within 6 cells).
- Fliers are "seen" once any of the commander's fliers has been in the family's sight (latched for the match).
- They are bought only from what the wave and the economy leave over (the same `spare` rule the training uses), so a
  brain never starves its waves for them.

## The tournament (doc 215's harness, 3 seeds, 63 matches a cell)
Bot wins and median length in minutes: before (doc 216) → with the defences as first set → as kept.

**Steady bot** (doc 144's bands: Easy all inside 15, Normal ≥ 7/9, Hard 3–6/9, Brutal ≤ 2/9)

| family | Normal | Hard | Brutal |
|---|---|---|---|
| Swarm | 100 % 12.1 → 100 % 11.5 → **100 % 11.5** | 43 % 10.9 → 71 % 12.8 → **52 % 13.0** | 0 % 7.5 → 76 % 17.2 → **0 % 7.5** |
| Warpacks | 100 % 10.5 → 76 % 12.1 → **95 % 13.0** | 43 % 12.2 → 29 % 17.1 → **29 % 14.1** | 14 % 10.4 → 10 % 17.0 → **14 % 11.1** |
| Stewards | 100 % 10.9 → 100 % 10.9 → **100 % 10.9** | 43 % 11.2 → 43 % 11.1 → **43 % 11.1** | 14 % 7.0 → 19 % 11.9 → **14 % 6.9** |

**Casual bot** (the average player)

| family | Normal | Hard | Brutal |
|---|---|---|---|
| Swarm | 81 % 13.0 → 86 % 15.0 → **86 % 15.0** | 24 % 12.0 → 71 % 20.1 → **43 % 19.5** | 14 % 7.7 → 43 % 12.8 → **14 % 8.4** |
| Warpacks | 71 % 12.1 → 43 % 12.5 → **67 % 12.2** | 24 % 8.8 → 14 % 25.3 → **14 % 14.1** | 0 % 6.7 → 29 % 21.6 → **0 % 6.6** |
| Stewards | 81 % 12.8 → 90 % 12.9 → **90 % 12.9** | 43 % 12.3 → 43 % 13.7 → **43 % 13.7** | 14 % 6.9 → 14 % 12.7 → **14 % 6.9** |

- Easy is unchanged (no guns): 100 %, all inside 13.8 minutes for the steady bot.
- **Brutal waits until 300 s** (first set at 150 s): the money for three guns and two anti-air guns in the first minutes
  slowed the early push, so the Brutal Stewards no longer took a passive base inside 6 minutes (`rts-steward-ai`); from
  300 s they do, and Brutal's rows are back where they were before the defences.
- **The first redoubt (900 hp, armour 3, 28 damage) was the wall**: against a rifle (5 damage) armour 3 leaves 2 a hit,
  450 hits to break it, two and a half times a ward. The casual bot lost every Normal match on the dunes and the mesas
  against it (31–40 minutes of stalemate, then the Warpacks' tier 3); without the redoubt it won all six (12–16
  minutes), with 20 damage five of six (16–19 minutes) — the base now holds for a while, as it should.
- **Warpacks on Hard sit one match under the band** (29 %, 6 of 21 family and map pairs where 7 is the floor). Left for
  wave 26's balance pass rather than a third Warpack table.
- Normal matches with the Warpacks run longer for the steady bot (median 10.5 → 13.0, one of 36 minutes): their base no
  longer falls with their army.

## Art (`tools/blender/rts/assets/`)
- Swarm: `lasher.py` and `stalk.py` with the growth kit (`G.sheet`); the damaged state keeps the stalk's head (its parts
  are named `head*`, not `sac*`, so the damage pass does not knock them off).
- Warpacks: `redoubt.py` and `skyhook.py` with the scrap kit's new `W.turret` — the army's turret (doc 149) in scrap
  materials: a 16-direction gun sheet (`redoubt_gun`, `skyhook_gun`) over a still base, which faces the camera.
- Stewards: `ward.py` and `corona.py` with the lumen kit (`L.hall_sheet`), one still sheet each: the beam leaves from
  the orb or the crown, so nothing has to turn.
- The game's stand-ins (`standins.ts`) draw the six until their sheets load: heights 0.7 / 1.5 / 0.8 / 1.6 / 1.4 / 1.6.
  `drawPatch` moved to `standins-patch.ts` to keep the file under 300 lines.

## Test plan
- `rts-enemy-defences.test.ts`: every family's two kinds exist with weapons that hit what they should; the fortify
  rule builds nothing on Easy, the table's numbers on the others, waits for its time, adds anti-air once fliers are
  seen, and never more than one at a time.
- `rts-enemy-defences.test.ts` also: the Swarm's tables are `SWARM_GUARDS` (fewer and later on Hard and Brutal), the
  Warpacks' and the Stewards' the shared `GUARDS`.
- The doc 216 tournament again (`RTS_TOURNEY=1 RTS_SEEDS=3`, and `RTS_BOT=casual`): the results above.
- `rts-art-sets`: the six sheets exist and parse.
- In the game: each family's base shows its guns, and they fire.
