---
id: 156-rts-war-cry
title: RTS War Cry - The Warpacks' Momentum Meter, the Storm, Ringleaders' Aura and the Pack Breaking When One Falls
edition: TopRun
depends_on: [155-rts-warpacks, 124-rts-combat, 127-rts-match-scene]
relates: [158-rts-warpack-ai, 159-rts-warpack-art, 152-rts-squads]
source_files:
  - src/game/rts/war-cry.ts
  - src/game/rts/match.ts
  - src/game/rts/match-step.ts
  - src/game/rts/match-orders.ts
  - src/game/rts/match-combat.ts
  - src/game/rts/match-move.ts
  - src/scenes/rts/match-events.ts
  - src/render/rts/war-cry-look.ts
  - src/i18n/ui-en-rts.ts
  - src/i18n/ui-de-rts.ts
  - src/game/rts/cry-state.ts
  - src/scenes/rts/match-scene.ts
  - src/scenes/rts/match-session.ts
  - src/scenes/rts/match-view.ts
  - src/game/rts/match-types.ts
  - src/data/rts/families.ts
routes: []
models: []
test_files:
  - tests/unit/rts-war-cry.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: complete
phase: 1
mdd_version: 11
tags: [rts, warpacks, war-cry, storm, ringleader, morale, ground-command]
path: Game/RTS/War cry
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS War Cry

## Purpose
The Warpacks live on momentum (research report: a war bar filled by warriors at the front and by kills, released as a
berserk state; leaders whose fall scatters the pack, exaggerated so nobody misses it). Two rules make that the
family's character instead of a hidden AI trick, and both are shown to the player so they can answer them:
**the war cry** (DE *Kriegsgeschrei*) and **ringleaders**.

## The war cry
- One meter for the Warpack side, 0–100 (`Match.cry`, pure rules in `src/game/rts/war-cry.ts`), stepped every tick.
- It fills:
  - by **0.05 a second for every Warpack figure at the front** — within 7 cells of a seen enemy unit or building
    (a full brawler squad counts five);
  - half again as fast for figures within a ringleader's aura;
  - by **an enemy's value ÷ 15** for every enemy unit or building the Warpacks kill (value = minerals + fuel);
  - by **0.08 a second** at all times: a pack that does not fight grows restless.
- It drains by **a Warpack fighter's value ÷ 30** for each one lost (not scavs, and not barrel runners, which die by
  design), and by 20 when a ringleader falls. Kills and losses do not count while a storm lasts.
- Full, it **holds at 100** until the Warpack side calls the **storm** (order `storm`, through `issue()` like any
  order; refused below 100 or while a storm lasts).
- **The storm** lasts 15 s: every Warpack unit moves 30 % faster and deals 25 % more damage; fleeing packs (below)
  stop fleeing and cannot break. Then the meter is empty again.
- Telegraph: the player always sees the meter (HUD, under the top bar, with the family's sigil) when facing the Warpacks; from
  80 it pulses and a message says the packs are working themselves up; the storm shows a banner (*STURM!* / *THEY
  STORM!*), a roar, and an orange glow round every Warpack unit.

## Ringleaders
- **Aura:** Warpack squads within 5 cells of a ringleader deal 20 % more damage and fill the war cry half again as fast.
  Auras do not stack.
- **The fall:** when a ringleader dies, every Warpack squad within 7 cells **breaks**: for 4 s it runs straight away
  from where the ringleader fell, holds its fire and cannot be ordered; then it goes back to what it was doing. The
  meter drops by 20. A storm in progress keeps them from breaking.
- The fall is exaggerated on purpose: a shout, *"!"* over every breaking squad, and a message
  (*"Rädelsführer gefallen – die Rotte flieht!"*).

- Code: the rules in `war-cry.ts` (`stepCry`, `cryOnDeath`, `stepFear`, `callStorm`); what movement and combat read in
  `cry-state.ts` (`stormPace`, `cryDamage`, `inAura`); the look in `src/render/rts/war-cry-look.ts`; the warning in
  `match-events.ts` (`watchCry`, once past 80 until it sinks under 50). When the brain calls the storm is doc 158.

## Counter-play (what the player learns)
- Thin the packs before they reach the front, kill ringleaders first (rockets: they are large), and pull back behind
  walls when the meter is full; a storm spent on a wall is wasted.

## Test plan
- A meter fills at the front by the figure count, faster in an aura, by kills, and slowly at rest; drains with losses.
- `storm` is refused below 100; at 100 it starts a 15 s storm with +30 % speed and +25 % damage and empties the meter.
- A ringleader's death breaks squads within 7 cells for 4 s (no fire, moving away) and not those further off; a storm
  keeps them from breaking.
- An aura gives +20 % damage to a squad within 5 cells and none to one at 6.
