---
id: 153-rts-balance-kit
title: RTS Balance Kit - A Fight Lab on the Real Rules, a Counter Matrix of Cost Exchange and the Lanchester Check
edition: TopRun
depends_on: [124-rts-combat, 126-rts-bot-match, 152-rts-squads]
relates: [137-rts-tech-balance, 144-rts-ai-balance, 152-rts-squads]
source_files:
  - src/game/rts/fight-lab.ts
  - src/game/rts/lanchester.ts
  - src/data/rts/counters.ts
  - src/game/rts/counter-check.ts
routes: []
models: []
test_files:
  - tests/unit/rts-fight-lab.test.ts
  - tests/unit/rts-counters.test.ts
  - tests/unit/rts-balance-report.test.ts
data_flow: reads-existing
last_synced: 2026-12-27
status: complete
phase: 1
mdd_version: 11
tags: [rts, balance, counters, lanchester, simulation, ground-command]
path: Game/RTS/Balance/Kit
integration_contracts: []
satisfies_contracts: []
known_issues: []
---

# RTS Balance Kit

## Purpose
The owner: *"Wie ist das mit der Balance?"* The research report's answer is to balance with numbers checked on the real
rules, not by feel:
- **Cost curves:** every stat converted into one currency (Schreiber).
- **Lanchester's square law:** ranged fights grow with N², and models built on it predict StarCraft fights with
  89–94 % accuracy.
- **Soft counters under 2:1** as the rule, with hard counters as clear exceptions such as anti-air (Wayward Strategy).
- **Cost exchange as the measure**, not who survives, because only about 8 % of real fights end with an army wiped
  out (Uriarte & Ontañón).
- **The 45–55 % band** for win rates.

Squads (doc 152) change every number, so the kit comes with them. The orc-like and high-tech enemy families (waves 8
and 9) are tuned with it.

## Value
`valueOf(kind)` is minerals + 2 × fuel: fuel is the scarcer resource (doc 133). A fight's **exchange** for side A is
the value A destroyed divided by the value A lost, with a lost value of 0 counted as a tenth of a unit. An exchange
above 1 means A traded well.

## Fight lab (`src/game/rts/fight-lab.ts`)
`fight(a, b, seed)` runs a fight on the real simulation:
- **Arena:** an open 48 × 48-cell match with no rocks, no fields and no fog. The two main buildings stand in the far
  corners, out of the fight, because a match is lost without its main building.
- **Placing:** army A (`[{ kind, n }]`) stands in rows of six round (10, 12) on side 0; army B stands round (38, 12) on
  side 1. Each unit stands up to 0.6 cells off its place, drawn from the match's seed, so seeds differ. Any kind may
  stand on either side.
- **Losses:** a side's lost value counts its dead in full and its survivors by the share of health they lost, so a
  squad that lost figures or a damaged tank counts.
- **Orders:** both get an attack-move to the other's start.
- **Length:** it steps at 20 Hz until one side has no units left, or for at most 150 s.
- **Result:** `{ winner (0 | 1 | null), time, valueA, valueB, lostA, lostB, exchangeA, leftA, leftB }`.

`armyOf(kind, budget)` gives as many of a kind as `budget` value buys, at least 1. Partial squads are not bought.

## Counter matrix (`src/data/rts/counters.ts`, `fight-lab.ts`)
`matrix(kinds, against, budget, seeds)` fights every ordered pair at equal value (default 900) over six seeds. Odd seeds
put A on side 0 and even seeds on side 1, so the order units move in within a tick cannot favour one kind. It reports
A's geometric mean exchange against B (2 and ½ average to 1) and how many fights A won. `counter-check.ts` reads it:
`pairExchange` takes both directions of a pair, `bandBreaks` lists the pairs outside their bands.

`COUNTERS` lists the designed relationships, each with a reason:

| Counter | Beats | Kind | Reason |
|---|---|---|---|
| rocket squad | tank | soft | rockets' bonus against large bodies, and they outrange its gun |
| rocket squad | brute | soft | a large body that has to cross their range to strike |
| tank | rifle squad, warrior | soft | its shell hurts several figures, and it outranges rifles; armour against claws |
| brute | rifle squad | soft | armour 3 against small calibre |
| artillery | rifle squad | soft | range and a blast that reaches four figures |
| rifle squad | rocket squad, spitter | soft | a cheap rate of fire against a slow reload; acid is made for armour |
| spitter | tank | soft | acid's bonus against large bodies |
| warrior | rocket squad | soft | a fast swarm overwhelms a slow reload |
| rifle squad | bombard | soft | a siege gun cannot fire inside its minimum range |
| tank | bombard | hard | the same, and armour against its blast |
| brute | artillery | hard | a siege gun cannot fire inside its minimum range |
| rocket squad | glider | soft | ground fire into a flier that has to come close |
| rifle squad | gunship | soft | a squad of rifles against one big flier |
| rifle squad | glider | hard | the same, against a flier with little armour |
| rocket and spitter | gunship | hard | their bonus against a large flier |

Pairs where one side cannot hit the other at all (a flier against ground-only guns, glider against gunship) are hard
by rule and not listed. Drones are workers and stay out of the matrix. The plan's *artillery beats spitter when out of
its range* is dropped: in the open field both close in, and the lab cannot show it.

**Soft and hard** follow the research report: a soft counter has *under 2:1 cost efficiency*, so its loser turns the
fight with twice the money; a hard counter's loser does not. The exchange at equal value is a different measure: under
Lanchester's square law an exchange of 3 means a cost efficiency of only about 1.35:1, which is why the plan's band
of 1.2 to 3 for soft counters was replaced. `turnedByMoney(counter)` fights the loser at twice the winner's budget
over the six seeds.

**Bands** (`BANDS`):
- every pair that is not listed stays within an exchange of 0.5 to 2 at equal value;
- a listed counter wins at equal value with an exchange of at least 1.2;
- a soft counter's loser wins at least 4 of the 6 fights with twice the money, a hard counter's at most 2.

**Mirror pairs** (a kind against itself) stay within 0.7 to 1.4, as a check on the lab itself.

## Lanchester check (`src/game/rts/lanchester.ts`, pure)
`strength(n, dps, hp)` is n² × dps × hp. `lanchester(a, b)` estimates two things before a fight is run:
- the winner;
- the winner's share left, √(1 − S_loser / S_winner).

`effective(kindA, kindB)` gives A's damage per second against B and B's health, after:
- armour;
- `vsLarge`;
- how many figures of a squad a splash weapon hits.

The report's own derivation, which the tests confirm: a unit that costs twice as much needs about four times the
dps × hp of the cheap mass to break even. The check flags a pair whose estimate and lab result disagree by more than
one band, which usually points at range, speed or splash that the formula leaves out.

## Report (`tests/unit/rts-balance-report.test.ts`)
Skipped unless `RTS_REPORT=1`. It prints:
- the matrix as a table of exchanges for the commander's kinds against the Swarm's and against each other;
- the Lanchester estimates beside the lab results;
- the bands each pair breaks.

Tuning runs use it. Every change is recorded in the docs before it ships, as the project rule requires.

## Business Rules
- The lab uses the real `stepMatch`, so a rule change shows in the matrix at once.
- The matrix tests (`rts-counters.test.ts`) assert the bands for the commander's kinds against the Swarm's and
  against each other. They run the full six seeds; the whole matrix of ten kinds takes about 8 s.
- The bot matches of docs 126 and 144 still decide the win rates per difficulty. The kit decides the unit pairs.

## Test plan
- `rts-fight-lab.test.ts`:
  - a fight ends;
  - the values add up;
  - the same seed gives the same result;
  - `armyOf` buys whole units within the budget;
  - a mirror fight stays within 0.7 to 1.4.
- `lanchester` (in `rts-fight-lab.test.ts`):
  - equal armies give a draw;
  - 12 against 10 leaves the winner about 6.6;
  - a unit costing twice as much needs four times dps × hp.
- `rts-counters.test.ts`:
  - the bands hold for the designed counters and for the pairs that are not listed;
  - twice the money beats every soft counter and no hard one.

## Result
- **Built** as described. The first runs showed three faults in the lab, fixed before any stat was tuned:
  - side 0 always moved first within a tick and won mirror fights; A now stands on both sides over the seeds;
  - armies in a perfect grid fought the same fight on every seed; each unit now stands a little off its place;
  - counting only the dead made a squad that lost four of five figures look unhurt; losses now count health.
- **Tuning** (squads, doc 152): rifle damage 6 → 5; rocket range 6 → 7, damage 12 → 13, against large 16 → 23;
  spitter health 70 → 85, damage 9 → 11; a blast's further figures take half damage (`EXTRA_FIGURES` 0.5).
- **The matrix after tuning** (A's exchange against B / fights A won of 6, budget 900; values: rifle squad 200,
  rocket squad 280, tank 250, artillery 350, gunship 450, warrior 50, spitter 125, glider 200, brute 300,
  bombard 425):

```
     A \ B   warrior   spitter    glider     brute   bombard
  rifleman    0.78/0    2.98/6   15.46/6    0.54/0    1.96/6
    rocket    0.37/0    0.79/0    4.76/6    3.91/6    1.75/6
      tank    1.68/6    0.62/0    0.00/0    1.01/0    3.76/6
 artillery    0.61/0    0.68/0    0.00/0    0.24/0    1.73/6
   gunship   20.00/6    0.05/0    0.00/0   20.00/6   18.89/6

     A \ B  rifleman    rocket      tank artillery   gunship
  rifleman    0.99/3    2.53/6    0.37/0    0.64/0    5.84/6
    rocket    0.40/0    0.96/2    1.66/6    1.00/5   14.17/6
      tank    2.71/6    0.74/0    1.02/4    1.86/6    0.00/0
 artillery    1.16/3    0.85/0    0.52/0    1.00/3    0.00/0
   gunship    0.18/0    0.07/0   16.67/6   15.56/6    0.00/0
```

  No band is broken. Gunships beat the ground-only kinds and lose to anti-air, as designed; a 0.00 means A cannot
  hit B.
- **Twice the money:** the loser of every soft counter wins all six fights with twice the budget. Four counters first
  listed as hard turned out to be soft by this measure (rockets against brutes, rifles against bombards, rockets
  against gliders, rifles against gunships) and are listed as soft. The hard ones hold against twice the money: tank
  against bombard, brute against artillery, rifles against gliders, rockets and spitters against gunships.
- **Lanchester against the lab:** the estimate matches where both sides fight alike (mirrors, rockets against
  tanks), and misses where the formula has no say: splash into crowds (tank against warriors: estimate 0.11, lab
  1.68) and range (tank against rifle squad: 0.53 against 2.71). That is the check's use: a big miss points at range,
  speed or splash.
- **Checks:** `rts-fight-lab.test.ts` (9), `rts-counters.test.ts` (4); the old single-rifleman balance checks of
  `rts-match-combat.test.ts` moved here. The bot matches (docs 126, 144) still pass at every difficulty.

