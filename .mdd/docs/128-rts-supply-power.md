---
id: 128-rts-supply-power
title: RTS Supply and Power - Units Draw Supply, Buildings Draw Power, Quarters and Generators, Short Power Slows Training and Switches Towers Off
edition: TopRun
depends_on: [123-rts-match-core]
relates: [123-rts-match-core, 129-rts-defences, 131-rts-hold-the-base]
source_files:
  - src/game/rts/match-power.ts
  - src/data/rts/match-kinds.ts
  - src/game/rts/match-economy.ts
  - src/game/rts/match-step.ts
  - src/scenes/rts/match-hud.ts
routes: []
models: []
test_files:
  - tests/unit/rts-supply-power.test.ts
data_flow: writes-existing
last_synced: 2026-12-27
status: complete
phase: 1
mdd_version: 11
tags: [rts, supply, power, energy, generator, quarters, economy, ground-command]
path: Game/RTS/SupplyPower
integration_contracts: []
satisfies_contracts: []
known_issues: []
---

# RTS Supply and Power

## Purpose
Wave 2 had one number called power that was really a supply limit: units drew it, generators raised it. The owner
asked for energy as its own thing ("Techtree mit Forschung, Energie"), so wave 3 splits it into two, as the classics
do: **supply** limits the army, **power** runs the buildings.

## Supply
- Every unit draws supply (engineer, rifleman, drone, warrior 1; spitter, glider 2; tank 3), counted while it lives
  and while it is being trained.
- The HQ gives 10, each **quarters** (new, 100 minerals, 20 s, 2 × 2) 8; for the hive: the hive 10, each nest 8. At
  most 100 a side.
- A building whose next unit would go over the limit waits; the side hears it once: "Supply is full — build quarters".
- `supply(m, side)` → `{ used, cap }` (wave 2's `power()`, renamed); `strengthOf` counts supply.

## Power (the commander only; the hive is alive and needs none)
- Finished buildings make or draw power: HQ +5, generator +10 (now power only, 100 minerals); quarters −1,
  barracks −2, depot −3, cannon tower −3, flak −2. Walls, fences, sandbags, trenches, MG nests and bunkers draw
  none (they are manned, not wired).
- `power(m, side)` → `{ made, drawn }`; `powerShare(m, side)` = made ÷ drawn, at most 1.
- Short power (share below 1): training runs at that share of its speed, and the powered defences (cannon tower,
  flak) do not fire. Building sites are not slowed (engineers build by hand).
- When the share falls below 1 the side hears it once ("Power is short — training slows, towers are off"), and again
  only after it was back to full.
- The top bar shows `SUPPLY used/cap` and `POWER drawn/made` (amber when short).

## Numbers at the start
HQ: supply 5 / 10, power 0 / 5. A barracks (−2) and a depot (−3) use the HQ's 5 up; a tower or a second barracks
needs a generator first.

## Test plan (`tests/unit/rts-supply-power.test.ts`)
- The start: supply 5/10 on both sides, power 0/5 for the commander, 0/0 for the hive.
- Quarters raise the supply cap by 8 when finished; a generator raises power made by 10, not supply.
- A building waits when supply is full and raises one supply event.
- With drawn > made, training takes longer by the share (a rifleman at share 0.5 takes 36 s, not 18) and one
  low-power event is raised; towers do not fire.
