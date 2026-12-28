---
id: 152-rts-squads
title: RTS Squads - Riflemen and Rocket Troopers as Squads With One Health Pool, Reinforce, Retreat and Veterancy
edition: TopRun
depends_on: [123-rts-match-core, 124-rts-combat, 129-rts-defences, 146-rts-infantry-art]
relates: [124-rts-combat, 129-rts-defences, 143-rts-control, 146-rts-infantry-art, 151-rts-grounding, 153-rts-balance-kit]
source_files:
  - src/data/rts/match-kinds.ts
  - src/game/rts/squads.ts
  - src/game/rts/squad-orders.ts
  - src/game/rts/match.ts
  - src/game/rts/match-combat.ts
  - src/game/rts/match-defence.ts
  - src/game/rts/match-orders.ts
  - src/game/rts/match-step.ts
  - src/render/rts/squad-figures.ts
  - src/render/rts/draw-unit.ts
  - src/render/rts/match-fx.ts
  - src/scenes/rts/match-panel.ts
  - src/scenes/rts/match-panel-squad.ts
  - src/scenes/rts/match-commands.ts
  - src/scenes/rts/match-view.ts
  - src/data/rts/art.ts
  - src/i18n/ui-en-rts.ts
  - src/i18n/ui-de-rts.ts
  - tools/blender/rts/assets/rifleman.py
  - tools/blender/rts/assets/rocket.py
  - tools/blender/rts/assets/squad_leader.py
routes: []
models: []
test_files:
  - tests/unit/rts-squads.test.ts
  - tests/unit/rts-squad-figures.test.ts
data_flow: writes-existing
last_synced: 2026-12-27
status: complete
phase: 1
mdd_version: 11
tags: [rts, squads, infantry, reinforce, retreat, veterancy, ground-command]
path: Game/RTS/Squads
integration_contracts: []
satisfies_contracts: []
known_issues: []
---

# RTS Squads

## Purpose
The owner, after wave 6: *"Kreiere nicht einzelne Soldaten sondern Trupps."* Asked how, the owner chose *"3–5 Figuren,
gemeinsame LP"*.

The research report gives the reasons:
- Relic's games make a squad a lasting unit that gathers upgrades and experience, so every squad matters.
- Typical squad sizes are 3 to 7 (Company of Heroes 2), 4 to 8 (Dawn of War) and 5 (Iron Harvest).
- Reinforcing is cheaper than a new squad, and retreat is a one-button order.
- On a tablet, single soldiers are a chore: picking out 25 men for one bunker assault was called pure drudgery in a
  review of the Company of Heroes iPad port.

The report recommends a hybrid: health as one pool for simple balance, and figures that visibly fall at fixed
thresholds for the drama.

## Squads (`src/data/rts/match-kinds.ts`)
`UnitStats.squad` is the number of figures. A squad's `hp` is the health of the whole squad; one figure is
`hp / squad`. A squad's weapon is one figure's.

The balance kit (doc 153) settled the values below; the Result section records what changed from the starting
values.

| Kind | Figures | Health | Cost | Fuel | Time | Supply | Radius | A figure's weapon |
|---|---|---|---|---|---|---|---|---|
| rifleman (rifle squad) | 5 | 5 × 45 = 225 | 200 | 0 | 30 s | 4 | 0.6 | 5 dmg, range 5, every 0.9 s, hits air |
| rocket (rocket squad) | 3 | 3 × 50 = 150 | 160 | 60 | 32 s | 3 | 0.5 | 13 dmg (+23 vs large), range 7, every 1.8 s, hits air |

The kinds keep their ids (`rifleman`, `rocket`), so research, sheets and tables stay the same. Their names become
*Schützentrupp* / *Rifle squad* and *Raketentrupp* / *Rocket squad*. Engineers stay single workers until the mining
crawler takes over mining (wave 10).

## Rules (`src/game/rts/squads.ts`, pure)
- **Figures alive:** `figures(u)` is `ceil(hp / figureHp)`, kept between 0 and `squad` (1 for a unit that is not a
  squad). A figure falls each time the health drops below a multiple of a figure's health.
- **Fire:** each volley is `figures(u)` hits, and armour counts against each hit. A full rifle squad's volley is
  5 × (5 − armour). The shot event carries `n`, the number of figures that fired, so the scene draws that many
  tracers.
- **Splash against a squad:** a weapon with `splash` hits `splashFigures(w, t)` of the squad's figures:
  - the count is `1 + floor(splash / FIGURE_GAP)`, with `FIGURE_GAP` 0.35 cells, capped at the figures alive;
  - this holds for the direct hit and for the half-damage ring;
  - the hit figure takes the full damage, each further figure `EXTRA_FIGURES` (0.5) of it, so the squad loses
    `1 + (n − 1) × 0.5` hits' worth (`splashShare`).

  So area fire hurts squads more than single bodies. A tank's shell (splash 0.6) hits 2 figures; a bombard's blast
  hits more.
- **Melee** strikes one figure at a time.
- **Cover** works as before, from the cell under the squad's middle.
- **Veterancy:** `u.dealt` adds up the damage a squad deals to enemies.
  - Ranks 1, 2 and 3 come at `VET_STEPS` = 1.5, 4 and 8 times the squad's full health.
  - A rank multiplies the squad's damage by `VET_DAMAGE` (1.1, 1.2, 1.3) and the damage it takes by `VET_TAKEN`
    (0.95, 0.9, 0.85).
  - The rank stays through reinforcement and is lost only with the squad.

## Orders (`src/game/rts/squad-orders.ts`)
- **Reinforce** (`{ type: 'reinforce', ids }`) sets `u.reinforce` on every selected squad that is not full. While it
  is set, the squad refills whenever it stands within `REINFORCE_REACH` (4 cells from the edge) of a finished HQ,
  barracks or bunker of its side. The refill is piecewise:
  - Each piece is the missing health up to one figure.
  - A piece costs `REFILL_PRICE` (0.7) of the squad's price for each figure's worth of health; minerals and fuel are
    paid when the piece starts.
  - A piece takes `REFILL_TIME` (0.6) of the squad's training time per figure, shared out over its figures.
  - The flag clears when the squad is full.
  - Without the money, the squad waits (`u.reinforce` becomes `broke`) and the side gets one `refused` event with
    the reason `cost` or `fuel`; it goes on by itself once the money is there.
- **Retreat** (`{ type: 'retreat', ids }`) applies to every selected unit that is not a worker. The unit drops its
  target and order and heads for the nearest finished HQ, barracks, depot, airfield or bunker of its side:
  - it moves at `RETREAT_SPEED` (1.3) times its speed;
  - it takes `RETREAT_TAKEN` (0.6) of the damage it is hit with;
  - it does not fire;
  - it turns idle within `REINFORCE_REACH` of that building, so a squad can reinforce at once.

  A new order cancels the retreat.
- **Bunkers** hold figures, not units: `holds` becomes 8, room for a rifle squad and a rocket squad. A squad in a
  bunker fires its whole volley from inside, as before.

## Drawing (`src/render/rts/squad-figures.ts`, pure layout; `draw-unit.ts`)
- **Slots.** Figures stand in fixed slots round the squad's middle, turned with the squad's facing. Slot 0 is the
  leader, at the front; the others form a loose wedge behind. The spread is 0.45 cells for five figures and 0.35 for
  three. Each slot sways a little on its own, seeded by the unit's id and the slot, and has its own walk phase.
- **Losses.** Figures are lost from the last slot first, so the leader falls last.
- **Look.** Every figure draws from its kind's sheet with the squad's pose (doc 145's `unitPose`). The leader draws
  from `army/squad_leader`, a rifleman with a radio whip and a small pennant, so a squad reads as one even when small.
- **Falling.** When the view sees the figure count drop, the lost figure stays where it stood. It plays the new
  `down` pose (lying in the sand) for `FALL_TIME` (1.5 s) and then fades out over 2 s. Infantry sheets gain `down` as
  their eighth pose.
- **Contact shadows:** each figure has its own (doc 151).
- **Selection ring and health bar:** one for the squad. The ring is the squad's radius. The bar shows the pool, and
  above it, chevrons for the rank.
- **Picking:** a tap anywhere on the squad's radius picks it. The squad is a bigger target than a single soldier
  was.

## Panel (`src/scenes/rts/match-panel.ts`)
- A selected squad shows its name, its figures (`4/5`) and its rank.
- Two buttons:
  - *Verstärken* / *Reinforce*, with the price of one figure. It is greyed out when the squad is full or is already
    reinforcing.
  - *Rückzug* / *Retreat*.
- Both work on every selected squad, and the hotkeys follow the buttons' places as before (doc 143).

## Business Rules
- A squad is one unit to the rules: one id, one order, one target, one supply cost.
- Losing figures never changes the supply, and reinforcing never raises it.
- A squad dies when its pool reaches 0, like any unit.
- The Swarm keeps single creatures. The orc-like family's packs (wave 8) use the same squad rules.

## Test plan (`tests/unit/rts-squads.test.ts`, `rts-squad-figures.test.ts`)
- **Figures:** figures alive at thresholds (225 → 5, 181 → 5, 180 → 4, 1 → 1, 0 → 0); `figures` of a single unit is 1.
- **Fire:** a volley is `figures` × the hit, with armour subtracted per figure.
- **Splash:** `splashFigures` for splash 0.6, 1.2 and none, capped by the figures alive.
- **Veterancy:** ranks at the steps; damage and damage taken scaled; the rank kept through reinforcement.
- **Reinforce:**
  - refills only near a reinforcement point;
  - pays per piece and waits without money;
  - clears its flag when full.
- **Retreat:**
  - heads for the nearest reinforcement point;
  - holds fire and takes 0.6 of the damage;
  - turns idle on arrival;
  - is cancelled by a move.
- **Bunker:** a bunker takes a rifle squad and a rocket squad (8 figures), but not a third squad.
- **Layout:**
  - slot offsets turn with the facing;
  - the leader is in front;
  - lost figures leave from the back;
  - slots are stable from frame to frame (same id and slot, same sway).

## Result
- **Built** as described, with two changes from the plan:
  - the hit figure of a blast takes the full damage and each further figure half (`EXTRA_FIGURES`), because with
    full damage on every figure a tank's shell killed rocket squads at twice the planned rate;
  - a squad without money says so with the match's `refused` event (reason `cost` or `fuel`), not a new
    `noMinerals` event.
- **Stats after the fight lab** (doc 153), from the starting values:
  - rifle squad damage 6 → 5 (five rifles at 6 beat everything at equal value);
  - rocket squad range 6 → 7, damage 12 → 13, bonus against large bodies 16 → 23, so rockets beat tanks and brutes as
    designed;
  - the spitter's health 70 → 85 and damage 9 → 11, so the hive's anti-armour holds against rifle squads at a fair
    rate.
- **Pieces of the scene:** `squad-figures.ts` keeps the fallen figures (`FallenFigures`), and the scene watches for
  falls in `match-view.ts`. A squad's volley draws a tracer from each figure (`match-fx.ts`). The health bar sits
  above the leader, with gold chevrons for the rank.
- **Checks:** `rts-squads.test.ts` (9) and `rts-squad-figures.test.ts` (6); the bunker, hive and supply tests were
  updated for squads. The bot matches at every difficulty still win and lose as before.

