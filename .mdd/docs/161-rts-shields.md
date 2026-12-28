---
id: 161-rts-shields
title: RTS Shields - Shield Pools That Soak Hits First and Come Back When Calm
edition: TopRun
depends_on: [160-rts-stewards, 124-rts-combat]
relates: [162-rts-glow, 163-rts-rifts-renewal, 166-rts-steward-art]
source_files:
  - src/game/rts/shields.ts
  - src/game/rts/match-combat.ts
  - src/game/rts/match-step.ts
  - src/game/rts/match-types.ts
  - src/game/rts/match.ts
  - src/data/rts/match-kinds.ts
  - src/scenes/rts/match-view.ts
routes: []
models: []
test_files:
  - tests/unit/rts-shields.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: complete
phase: 1
mdd_version: 11
tags: [rts, stewards, shields, regeneration, combat, ground-command]
path: Game/RTS/Shields
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Shields

## Purpose
The Stewards' toughness (report: *"Schilde, die Schaden zuerst schlucken und sich außerhalb des Kampfes erneuern, was
das Zurückziehen angeschlagener Einheiten belohnt"*): every Steward unit and building carries a **shield** on top of its
hit points. It soaks hits first and comes back when the bearer has been calm for a while — so pulling a hurt Steward
back pays, and burst damage (many guns on one target) beats it. Its visible source is the **shield spire**, which
keeps shields coming back even under fire; its counter is to destroy the spire.

## Rules (`shields.ts`)
- `UnitStats.shield` and `BuildingStats.shield` (0 when not given) set the pool; `Unit.shield`, `Building.shield` hold
  what is left, `calm` the seconds since the last hit (counted in the once-a-second step). A site has no shield; a
  finished building has it whole.
- **A hit on a shield ignores armour** (rifles' small calibre hurts a shield fully): the hit's damage with its
  bonuses, times cover, splash share, rank and storm as before, goes to the shield; what the shield cannot hold goes
  on to hit points, also without armour. A hit on an empty shield is a normal hit (armour, at least 0.5).
- **Calm regeneration:** after `CALM` = 5 seconds without a hit the shield comes back at 8 % of its pool a second
  (full in about 12 seconds).
- **On their own ground** (a lit glow cell under it, doc 162): calm after 3 seconds, 12 % a second.
- **Shield field:** within 6 cells of a finished shield spire of its side a Steward's shield comes back at 3 % a
  second even under fire (the higher of the two rates counts, they do not add).
- Shields come back once a second (`GLOW_EVERY` in `match-step.ts`, only in a match whose family glows), in steps;
  finished buildings like units.
- A renewed unit (doc 163) returns with its full shield.

## Events and look
- `{ type: 'shield', side, x, y, broke }` when a hit lands on a shield (`broke` when it empties it): the scene draws a
  short magenta shimmer round the bearer and, when it breaks, a crack of light (doc 166).
- The health bar of a shielded thing gets a thin violet shield bar on top, and the bars show while the shield is down
  (`match-view.ts`). The commander cannot select enemy units, so no panel line.

## Code
- `hurt()` in `match-combat.ts` takes the weapon and share: with a shield up it calls `soak(m, t, raw)` with `rawFor`
  (the unarmoured hit, `shields.ts`), which takes it off the shield first and the rest off hit points; with the shield
  empty it takes `hitFor` (armoured) as before. Every hit sets `calm` to 0.
- `stepShields(m)` runs once a second for every shielded thing; `shieldMax(t)` gives a thing's whole pool.
- Two shooters in the same tick on a full shield both land on it; the shield is not a separate thing to target.

## Test plan
- A lancer hit by a tank loses shield first, hit points only once the shield is gone; armour does not count on the
  shield.
- Five calm seconds later the shield comes back at 8 % a second; three on its own glow at 12 %.
- Next to a spire it comes back under fire at 3 %; the spire destroyed, it does not.
- Units and buildings without a shield are hurt exactly as before (the existing combat tests pass).
