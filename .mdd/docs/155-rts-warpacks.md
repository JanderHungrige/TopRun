---
id: 155-rts-warpacks
title: RTS Warpacks - The Orc-like Enemy Family's Units, Buildings and Renown
edition: TopRun
depends_on: [154-rts-enemy-families, 152-rts-squads, 124-rts-combat, 134-rts-tech-tree]
relates: [156-rts-war-cry, 157-rts-wrecks, 158-rts-warpack-ai, 159-rts-warpack-art, 153-rts-balance-kit]
source_files:
  - src/data/rts/match-kinds.ts
  - src/data/rts/warpack-kinds.ts
  - src/data/rts/research.ts
  - src/game/rts/match-combat.ts
  - src/game/rts/squads.ts
  - src/game/rts/match-economy.ts
  - src/render/rts/match-fx.ts
  - src/i18n/ui-en-rts.ts
  - src/i18n/ui-de-rts.ts
  - src/game/rts/match-tech.ts
  - src/data/rts/counters.ts
routes: []
models: []
test_files:
  - tests/unit/rts-warpacks.test.ts
  - tests/unit/rts-counters.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: complete
phase: 1
mdd_version: 11
tags: [rts, warpacks, rotten, enemy-family, units, sapper, ground-command]
path: Game/RTS/Warpacks
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Warpacks

## Purpose
The orc-like enemy family the owner asked for (*"mehr an Orcs und High-Tech-Aliens orientieren als an Ameisen"*),
named by the owner (2026-12-28): **Rotten** in German, **Warpacks** in English. Big, scarred, almost human-shaped
brutes who fight in packs, live on scrap and noise, and grow bolder the more they fight. The research report's
design ("Unser Entwurf: Rotten und Aufseher") is the base; every name and look here is the game's own.

## Look (for doc 159)
- Owner (2026-12-28): *"Aschgrau-braun"*. Ash-grey-brown, scarred skin; near-human proportions with huge shoulders,
  hands and feet, hunched, heavy brow and broad jaw; **no green skin, no tusks**.
- Armour bolted together from scrap: dark iron plates, bone-white paint marks and stripes, rust only as an accent.
  Dark masses read on the light sand; the bone-white marks read on dark ground (later worlds).
- Silhouette rule: every Warpack unit is a broad, stooped trapezoid; the commander's squads stay compact groups.
- Their shots are slow, chunky and glow orange (thrown charges, scrap slugs); the commander's are fast and thin.

## Units
Values after the fight lab and the bot playtests (doc 158; the start values and why they changed are below the
table). `fuel` is paid in **scrap** for the Warpacks (doc 157). Ranges edge to edge, speeds in cells a second.

| kind | DE / EN | role | cost | scrap | supply | hp | armour | speed | weapon |
|---|---|---|---|---|---|---|---|---|---|
| scav | Plünderer / Scavenger | worker: mines, loots scrap, builds | 50 | 0 | 1 | 45 | 0 | 2.5 | melee 4 / 1.2 s |
| brawler | Raufbolde / Brawlers | squad of 5, melee pack | 200 | 0 | 3 | 280 | 1 | 2.6 | melee 7 / 1.0 s each |
| lobber | Werfer / Lobbers | squad of 3, thrown airburst charges | 100 | 25 | 3 | 150 | 0 | 2.2 | 8 (+20 vs large), range 5.5, splash 0.5, 2.4 s, ground and air |
| sapper | Sprengläufer / Barrel runner | runs a barrel charge into defences | 50 | 25 | 1 | 50 | 0 | 3.3 | blast 50 (+600 vs buildings), splash 1.5, **once** |
| ringleader | Rädelsführer / Ringleader | the pack's leader (doc 156) | 175 | 50 | 4 | 450 | 2 | 2.4 | melee 24 / 1.2 s; large |
| kite | Schrottgleiter / Scrap glider | air raider, also hits fliers | 100 | 40 | 2 | 100 | 0 | 3.4 | 8 (+6 vs buildings), range 3, 0.9 s, ground and air |
| walker | Schrottläufer / Scrap walker | siege anchor welded from wrecks | 200 | 150 | 6 | 600 | 3 | 1.5 | 32 (+30 vs buildings), range 8.5, splash 0.8, 2.5 s; large |

- Brawlers and lobbers are **squads** under doc 152's rules: one pool of health, figures fall at thresholds, splash
  hits several figures, ranks from damage dealt. Warpack squads earn their ranks faster: `vetPace` 0.6 (the rank steps
  of doc 152 times 0.6). The Warpack brain does not reinforce in this wave.
- **The barrel runner's blast** (`once`): it fires once, at touching distance, and dies in its own blast; the blast
  hurts every enemy within its splash. It goes for walls, gates, bunkers and armed buildings first, then other
  buildings, then units. It is fast and fragile: MG nests and riflemen stop it, its blinking barrel warns.
- The ringleader is one big figure, not a squad; it is large (rockets hit it hard). Its aura and its fall are doc 156.
- Lobbers and kites are the family's anti-air; brawlers, walkers and ringleaders cannot hit fliers.

**Changed by the playtests (doc 158, 2026-12-28)** — start values in brackets:
- Brawler 200 minerals (125): at 125 a pack had more health than a rifle squad for 200 and beat everything in the fight
  lab (riflemen 2.87, even tanks 1.57). At 200 it lands on its counters (riflemen 1.49, tanks win 1.49). It costs no
  scrap, so the pack can always train its base unit when the scrap runs out (a short-lived try at 150 + 25 scrap
  starved the brain against a walled base).
- Lobber 8 (+20 vs large), range 5.5, 2.4 s (10, +16, range 6, 2.2 s): it outranged the rifles and beat them 2.34; now
  riflemen win 1.30 and lobbers still beat tanks 1.40. It hits fliers too (airburst charges): without ground anti-air a
  single gunship wore a whole Warpack army down at home.
- Barrel runner +600 vs buildings (+150): a runner (75) took only a third off a wall piece (30); now one blast blows a
  wall piece away and nearly fells a tower — what it is for.
- Walker 600 hp (700), range 8.5 (6): rockets need to beat it at equal value (now 1.20), and it is the family's answer
  to towers (range 8), the way the Swarm's bombard is.

## Buildings
| kind | DE / EN | cost | scrap | supply | hp | armour | size | trains | notes |
|---|---|---|---|---|---|---|---|---|---|
| camp | Kriegslager / War camp | 400 | 0 | 10 | 2000 | 2 | 3 | scav | main building, drop-off, researches renown |
| pit | Raufgrube / Brawl pit | 150 | 0 | 8 | 900 | 1 | 2 | brawler, lobber, sapper, ringleader | |
| yard | Schrottplatz / Scrapyard | 150 | 50 | 0 | 1000 | 2 | 3 | kite, walker | drop-off; presses 1.25 scrap a second (doc 157); needs renown 1 |

- A scav builds a Warpack building like an engineer: it stays and hammers the site up (sites do not grow by
  themselves as the Swarm's do).
- The Warpacks build no defences of their own.

## Renown (the tier research)
- `renown` (DE *Ruf*), researched at the camp in two levels: 150 minerals + 75 scrap, 60 s; then 200 + 125, 90 s.
- Renown 1 unlocks the yard (and with it kites), ringleaders and barrel runners; renown 2 unlocks walkers.
- Each renown level gives every Warpack unit +1 armour, as each evolution does for the Swarm (`match-tech.ts`).

## Projectiles and effects
- Weapon looks `charge` (a lobbed, glowing orange charge on a high slow arc) and `blast` (a barrel's fireball and
  scrap). The walker's slug uses `cannon` with sparks. Drawn in `match-fx.ts`.

## Test plan
- Every Warpack unit and building is side 1, trained where the table says, with the needs above.
- A barrel runner next to a wall blasts once: the wall piece is gone, the runner is dead, enemy units within the
  splash are hurt (splash hurts units only).
- A barrel runner with a wall and a rifle squad in sight goes for the wall.
- A brawler squad reaches rank 1 after dealing 0.6 × 1.5 × its health.
- A scav builds a pit only while it stands at the site.

## Wave 16 (2026-12-29)
Eleven more kinds bring the family to eighteen: the pit's pipe gunners, torchers, harpooners (the snare), skulkers,
patchers and the drummer (the beat) — doc 199 — and the scrapyard's dust racer, rattler, scrap hauler, bomb blimp and
scrap hurler — doc 200. The brain's use of them: doc 201; art: doc 202; counters and bands: doc 203.
