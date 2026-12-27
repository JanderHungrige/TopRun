---
id: 133-rts-fuel
title: RTS Fuel - A Second Resource from Fuel Vents, the Commander's Pump and the Hive's Tap, Prices in Minerals and Fuel
edition: TopRun
depends_on: [123-rts-match-core, 128-rts-supply-power]
relates: [123-rts-match-core, 134-rts-tech-tree, 138-rts-tech-scene]
source_files:
  - src/data/rts/match-kinds.ts
  - src/data/rts/match-map.ts
  - src/game/rts/match.ts
  - src/game/rts/match-cost.ts
  - src/game/rts/match-economy.ts
  - src/game/rts/match-orders.ts
  - src/game/rts/match-sites.ts
  - src/game/rts/brain-kit.ts
routes: []
models: []
test_files:
  - tests/unit/rts-fuel.test.ts
data_flow: writes-existing
last_synced: 2026-12-27
status: complete
phase: 1
mdd_version: 11
tags: [rts, fuel, resource, economy, vent, pump, ground-command]
path: Game/RTS/Fuel
integration_contracts: []
satisfies_contracts: []
known_issues: []
---

# RTS Fuel

## Purpose
StarCraft's economy has two resources: the common one everything costs, and a rarer one that only advanced units,
buildings and research need, so a player must decide when to start on it. Ground Command's second resource is
**fuel**, pumped from vents in the ground. Basic units stay minerals-only; everything of the tech tree costs fuel too.

## Vents
- A **fuel vent** is a 2 × 2 patch on the map holding 2500 fuel; its cells are blocked like a mineral patch.
- The skirmish map has three per side, turned about the middle like everything else: two at home within 6 cells of
  the main building ((13, 55) and (11, 46) for the commander) and one by the side field ((6, 38)).
- Nobody mines a vent by hand: a side first puts its extractor on it. The commander's **pump** (75 minerals, 20 s,
  550 hp, armour 1, power 0) and the hive's **tap** (50 minerals, 20 s, 450 hp; a drone becomes it like a nest) must
  stand exactly on a free vent. When the extractor dies the vent stays and can take a new one.

## Pumping
- A worker sent to gather at a vent (or tapping an own pump with workers selected) walks to the pump, works it for
  2.4 s — one worker at a time, the others wait their turn — and carries 4 fuel to the nearest drop-off (HQ or
  hive). Three workers keep one pump busy (about 100 fuel a minute; one pump gives at most 4 fuel every 2.4 s).
- When the vent is empty its workers go idle (and back to minerals by a brain's chores).

## Prices
- Every unit, building and research has a price in minerals and fuel (`fuel` 0 when it needs none).
  Minerals-only: engineer, drone, rifleman, warrior, every wave-3 defence, the base buildings. With fuel: spitter
  75 + 25, tank 150 + 50, glider 100 + 50 and the new things of docs 134–136.
- `priceOf(kind)`, `canPay(m, side, price)`, `pay` and `refund` (`match-cost.ts`) replace the minerals-only checks
  everywhere (orders, line building, cancels, repairs stay minerals-only).
- An order that lacks minerals is refused with `cost` ("Not enough minerals"), one that lacks only fuel with `fuel`
  ("Not enough fuel").
- Both sides start with 0 fuel.

## Brains
- `putIdleToWork` first fills each own finished extractor to three workers, then sends the rest to minerals; a
  finished extractor with fewer than three takes mining workers that carry nothing.

## Test plan (`tests/unit/rts-fuel.test.ts`)
- The map has six vents, three per side, 2500 each, blocked.
- A pump can stand only on a free vent; on open ground it is refused, a second on the same vent too.
- Three engineers on a pump bring about 100 fuel a minute (between 80 and 120); they take turns.
- A tank costs 150 minerals and 50 fuel: refused with `fuel` without fuel, paid with both, refunded with both.
- When the pump dies the vent stays blocked and takes a new pump.
- The hive's drone becomes a tap and fills the hive's fuel.
