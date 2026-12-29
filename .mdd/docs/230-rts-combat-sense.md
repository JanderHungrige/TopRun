---
id: 230-rts-combat-sense
title: RTS Combat Sense - Units Turn on What Threatens Them, Friends Answer a Call for Help
edition: TopRun
depends_on: [124-rts-combat, 129-rts-defences, 139-rts-fog]
relates: [144-rts-ai-balance, 216-rts-full-test-report, 229-rts-full-test-2]
source_files:
  - src/game/rts/match-combat.ts
  - src/game/rts/retarget.ts
  - src/game/rts/targeting.ts
  - src/game/rts/match-types.ts
  - src/game/rts/match.ts
  - src/game/rts/match-step.ts
routes: []
models: []
test_files:
  - tests/unit/rts-combat-sense.test.ts
  - tests/unit/rts-match-combat.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: in_progress
phase: 1
mdd_version: 11
tags: [rts, combat, targeting, behaviour, logic, ground-command]
path: Game/RTS/Combat/Sense
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Combat Sense

## Purpose
Full test 2 (doc 229) proved two holes in how units pick their fights:
1. **A unit kept its target until it was dead.** Six warriors tearing down quarters were shot by four rifle squads for
   ten seconds and never turned; a rifle line shelling a nest ignored the warriors running into it.
2. **Nobody helped.** Three idle rifle squads stood ten cells from a squad that spitters shot to pieces.

Both read as stupid units, on either side, and make fights feel random. This doc gives every fighter the two reflexes.

## Rules
### Looking again (`retarget.ts`)
Every `RELOOK` = 0.5 s a unit fighting a target it **found itself** (never one it was ordered to attack, never a unit
that dies in its own blast) looks again. It changes only for a better one:
- **A better tier** (doc 124: fighters and armed buildings, then workers, then buildings, then walls) within its range
  + `THREAT` = 2 cells.
- **Something it can hit now** of the same or a better tier, while its target is out of range: a chase does not run past
  an enemy at its feet.
- **Whoever hit it** since its last look, when that is a better tier than what it is fighting, as far as its side sees.
- **Whoever hits a friend** within `PACK` = 4 cells, while it works on a building or a wall itself: a pack turns
  together, not one after the other.
- Otherwise it keeps its target, so guns do not flicker between equals.

A unit breaking a wall that shuts it out (doc 129) looks only as far as its weapon reaches: it does not turn to a fighter
it cannot get to and back again.

### The call for help
- Whoever hurts a unit or building of a side raises a call there: where the victim stands and who did it. A call lasts
  `CALL_LIFE` = 1.5 s; one per victim.
- An idle fighter with no target of its own answers a call within `HELP` = 8 cells when its side sees the attacker and
  its gun can hit it. It takes the attacker as a found target and may chase it `HELP` cells beyond its usual leash, then
  goes back to its post.
- Units on STOP, workers, healers, hidden units (snipers, commandos, squads under a net: docs 169, 183, 196) and units
  on a move stay as they are. So an ambush is not given away.

### Back to the post
An idle unit that goes after something remembers where it stood; once nothing is left to fight it walks back there,
fighting on the way. Before, a guard stayed wherever a chase had led it, so a single scout could pull a line apart. A
new order forgets the post.

## Edge cases
- A building's attacker standing in the fog is not answered: nobody sees it.
- Building-breakers (gliders, borers, barrel runners) keep their own tiers, so they still go for buildings first.
- The rules are the same for both sides, run in the 20 Hz tick and use no randomness: replays stay exact. A mission saved
  under older rules is not continued (doc 231).

## Tests (`rts-combat-sense.test.ts`)
The two scenes above turned round; an ordered target is kept; equals are not swapped; a walled-in brawler keeps
breaking the wall; a stopped squad, a worker and a hidden sniper do not answer; helpers come back to their post.
