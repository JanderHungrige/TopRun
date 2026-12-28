---
id: 167-rts-crawler-pioneers
title: RTS Crawler and Pioneers - The Commander's Worker Split, Mining Crawlers Gather, Pioneer Teams Build and Repair
edition: TopRun
depends_on: [123-rts-match-core, 129-rts-defences, 133-rts-fuel, 152-rts-squads]
relates: [168-rts-medics, 126-rts-bot-match, 131-rts-hold-the-base, 172-rts-roles-balance]
source_files:
  - src/data/rts/commander-kinds.ts
  - src/data/rts/match-kinds.ts
  - src/data/rts/kind-helpers.ts
  - src/data/rts/families.ts
  - src/game/rts/match.ts
  - src/game/rts/match-economy.ts
  - src/game/rts/match-orders.ts
  - src/game/rts/match-works.ts
  - src/game/rts/match-works-orders.ts
  - src/game/rts/match-intent.ts
  - src/game/rts/brain-kit.ts
  - src/game/rts/bot-commander.ts
  - src/game/rts/bot-fortify.ts
  - src/scenes/rts/match-panel.ts
  - src/scenes/rts/match-place.ts
routes: []
models: []
test_files:
  - tests/unit/rts-crawler-pioneers.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: complete
phase: 1
mdd_version: 11
tags: [rts, economy, workers, crawler, pioneers, repair, ground-command]
path: Game/RTS/Crawler and Pioneers
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Crawler and Pioneers

## Purpose
Until wave 9 the commander's engineer did everything: mine, pump, build, repair. The initiative splits it into two
roles (owner, wave-10 row): a **mining crawler** (*Abbauraupe*) that only gathers, and the engineer becoming a
**pioneer team** (*Pioniertrupp*) that only builds and repairs — buildings and now vehicles too. The enemy families'
workers keep doing both.

## Rules
- **Jobs.** A unit row may carry `job: 'gather' | 'build'`; a worker without one does both (every enemy worker).
  `gathers(kind)` = worker and not a builder only; `builds(kind)` = worker and not a gatherer only. Every place that
  asked "is it a worker" for mining, pumping or looting asks `gathers`, every place that asked it for building, lines,
  resuming a site or repairing asks `builds`. "Is it a worker" itself still means "not part of the army" (army
  selection, retreat button, target tiers, brains' army).
- **Mining crawler** (`crawler`, from the HQ): a tracked vehicle, unarmed, `haul: 2` — it carries `CARRY × 2` = 10
  minerals and `FUEL_CARRY × 2` = 8 fuel, and mines (`MINE_TIME × 2` = 5 s) and pumps (`PUMP_TIME × 2`) twice as long,
  so at the patch it earns what an engineer did but drives half as many trips. 50 minerals, 14 s, 1 supply, 120 hp,
  armour 1, speed 2.2, sight 6 (the price the engineer had: the split must not make the economy dearer, see Bots).
- **Pioneer team** (kind id stays `engineer`, so its art and every test keep working; players see "Pioneer team"):
  three figures (doc 152), 135 hp, carbines (3 damage, range 4), 75 minerals, 18 s, 1 supply, from the HQ. It builds
  at one builder's pace like the engineer did (a site takes one builder's work a tick).
- **Repairing vehicles.** A pioneer repair order may also target an own damaged ground vehicle (fliers are not mended
  in this wave): it pays as for buildings (doc 129, `REPAIR_PRICE` 0.25 of the vehicle's price from nothing to full)
  and mends 8 hp a second; the pioneers walk up to it. A vehicle being repaired may move; the pioneers follow.
- **Mending on their own.** An idle pioneer team mends the most damaged own building or vehicle within 6 cells while
  no enemy is within 6 cells of it (once a think, 1 s); it goes back to idle when done.
- **Start of a match.** The commander starts with `ceil(workers × 0.7)` crawlers (4 on both maps) and one pioneer
  team; the enemy families as before. `putIdleToWork` sends idle gatherers mining (crawlers; enemy workers).
- **Taps.** Crawlers tapped onto a patch, vent or wreck gather; pioneers tapped onto a damaged own building or vehicle
  repair it, onto an unfinished own site resume it; the build menu shows when the selection has a pioneer team.
- **Rally.** A unit trained with its building's rally on a patch gathers only if it gathers.

## Bots
- The commander bot keeps `crawlers` (14) plus its pump crews in crawlers (`ceil(PUMP_CREW / haul)` = 2 a pump) and
  3 pioneer teams (4 once the depot stands; a bot that fortifies one more for every 300 minerals it has not spent, up
  to 5, the turtle up to 6 — doc 172). It trains its first pioneer team only once it has 7 crawlers (`EARLY_CRAWLERS`). Every building and line it
  puts up and every repair goes to an idle pioneer team (none idle: it waits); idle pioneers are parked behind the
  base (more than 4 cells from the staging point 3 cells behind the front go home), so they do not die at the front.
- **Playtest (2026-12-28, Swarm Normal, seeds 1–8, steady bot):** with the first prices (crawler 75, pioneers 100 /
  2 supply) and 11 crawlers the bot won 0 of 8 — idle pioneers walked to the front and died, and the economy cost
  more. Income probe: 16 engineers 715 minerals a minute; crawlers ×8 470, ×11 630, ×16 810. With the prices above,
  14 crawlers, parking and pump crews by haul it won 7 of 8 in 14.1–19.2 min (wave 9's engineers: 6 of 8,
  15.4–16.4). The turtle bot held 17.5 min against the Swarm (wave 9: 18.5) and 18.8 against the Stewards (18.3).
- Enemy brains are untouched: their workers do both jobs.

## Tests (`tests/unit/rts-crawler-pioneers.test.ts`)
- `gathers`/`builds` per kind; a crawler gathers and refuses a build order; a pioneer builds and refuses gathering.
- A crawler carries 10 minerals and mines for 5 s; the match starts with 4 crawlers and a pioneer team.
- Pioneers repair a damaged tank and money is paid; idle pioneers mend a damaged building nearby on their own and not
  with an enemy close.
- A headless bot match against each family still finishes (the long bot tests).
