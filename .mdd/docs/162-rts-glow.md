---
id: 162-rts-glow
title: RTS Glow - The Stewards' Glowing Ground, Its Spread, Light Income and Burning
edition: TopRun
depends_on: [160-rts-stewards, 124-rts-combat, 139-rts-fog]
relates: [161-rts-shields, 164-rts-steward-ai, 166-rts-steward-art, 132-rts-battle-marks]
source_files:
  - src/game/rts/glow.ts
  - src/game/rts/glow-burn.ts
  - src/game/rts/match-step.ts
  - src/game/rts/match-sites.ts
  - src/game/rts/match-combat.ts
  - src/game/rts/match-types.ts
  - src/game/rts/match.ts
  - src/data/rts/steward-kinds.ts
routes: []
models: []
test_files:
  - tests/unit/rts-glow.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: complete
phase: 1
mdd_version: 11
tags: [rts, stewards, glow, economy, light, burning, ground-command]
path: Game/RTS/Glow
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Glow

## Purpose
The report's *"leuchtender Bodenbelag, von dem ihre Wirtschaft lebt und den der Spieler ausbrennen kann"*: the
Stewards' beacon and shield spires spread a glowing magenta ground. It pays their **light** (their second resource) by
the area it covers, it is the only ground they build on, and on it their shields come back sooner (doc 161). The owner
chose how it is fought: *"Explosionen und Feuer"* — the commander's shells and rockets burn it out, and it withers
when its source falls. No new commander unit is needed.

## State (`glow.ts`)
- `Match.glow: Uint8Array` — every cell's glow, 0 to 255; a cell is **lit** at 128 or more.
- `Match.scorch: Uint8Array` — seconds a burnt cell cannot glow again.
- `Match.lit: number` — the lit cells at the last glow step (income, the brain, the panel).
- The glow steps once a second (`GLOW_EVERY` = 20 ticks), only in a match whose family glows.

## Spread and withering
- **Sources:** a finished beacon (9 cells from its middle) and a finished shield spire (5 cells). Sites do not spread.
- **Growth:** a cell inside a source's reach and not rock grows by 64 a step when it touches the source's footprint
  (within 1.5 cells of its edge) or one of its four neighbours glows at 200 or more; so the edge moves about a cell
  every three seconds and a beacon's round is full after half a minute. A scorched cell does not grow.
- **Withering:** a glowing cell no source reaches loses 16 a step (gone in 16 seconds).
- **Scorch** counts down a second a step.
- **At the start** of a match the beacon's whole round is lit already (`seedGlow`, they have lived there), so the
  Stewards can build their first chamber at once.
- Cells that are blocked and under no building (rocks, patches, vents) never glow; cells under buildings do.

## Building on it
Every Steward building but the beacon needs every cell of its footprint lit (`canPlace`, doc 123's placing). The
beacon stands anywhere a main building may (a new beacon is how they expand). A building whose glow is burnt from
under it keeps standing.

## Light
Each glow step pays `lit × 0.004 × income` light (a full beacon round about 1 a second; a spire's round about 0.3
more). Start values, settled by the bot playtests (doc 164).

## Burning (`glow-burn.ts`)
- Every **explosive hit** — a weapon with splash or the look `cannon` or `rocket` — burns the glow round the point it
  hits: every cell within `max(splash, 0.5) + 0.5` cells goes to 0 and is scorched for 20 seconds.
- **Burning by themselves:** a commander unit with an explosive weapon (tank, artillery, rocket squad) that is idle,
  holding or attack-moving and has no target shoots at the nearest lit enemy glow cell it sees within its range
  (looked for once a second); the shot is a normal shot event at the cell's middle. So tanks and artillery burn the
  ground on their own when nothing else is to be done, and the bots need no new orders.
- A shot that hits a Steward unit or building on the glow burns the ground round it the same way (`burnHit` in
  `shoot`). The Stewards' own orbs do not burn their ground.
- Only units burn by themselves: the cannon tower fires at Stewards, not at the ground.

## Fog
The commander sees the glow only in cells it has explored; outside its sight it is drawn dimmer (doc 166). Burning by
itself needs the cell in sight.

## Test plan
- A beacon's glow grows outward from its footprint and fills its 9-cell round in about 30 seconds; rocks do not glow.
- A spire spreads 5 cells; when it dies its cells wither within 16 seconds.
- Light is paid by lit cells; a chamber cannot be placed off the glow, the beacon can.
- A tank shell burns the cells round its hit and they stay dark while scorched.
- An idle tank next to lit glow with no enemy in range shoots the glow; an idle rifle squad does not.
- A match with another family has no glow step (the existing matches play as before).
