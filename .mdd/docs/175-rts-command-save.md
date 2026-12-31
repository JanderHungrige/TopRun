---
id: 175-rts-command-save
title: RTS Command Save - The Pilot's COMMAND Progress, Camo Unlocks by Stars, and a Mission in Progress Kept as a Seed and a Command Log
edition: TopRun
depends_on: [173-rts-missions, 34-cloud-pilots]
relates: [176-rts-mission-scene, 177-rts-command-map, 47-admin-pilot]
source_files:
  - src/game/command-save.ts
  - src/data/rts/camo.ts
  - src/game/field-worlds.ts
  - src/game/rts/replay.ts
  - src/game/save.ts
  - src/main.ts
routes: []
models: []
test_files:
  - tests/unit/rts-command-save.test.ts
  - tests/unit/rts-replay.test.ts
  - tests/unit/admin.test.ts
data_flow: writes-existing
last_synced: 2026-12-31
status: complete
phase: 1
mdd_version: 11
tags: [rts, campaign, save, progress, camo, replay, resume, cloud, ground-command]
path: RTS/Campaign/Save
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues:
  - After an update that changes the rules a mission left half-way starts over (its play is dropped when its
    `rules` differ from `RULES_VERSION`, doc 231) — bump the version with every change to the simulation or its numbers.
---

# RTS Command Save

## Purpose
Progress in the COMMAND campaign belongs to the pilot (initiative): which missions are won and with how many stars,
the difficulty picked at the world's start, the camo scheme, whether the opening was seen — and, because a mission
runs 10–30 minutes and tablet sessions are short (owner: *"Ja, automatisch"*), the mission left half-way, so CONTINUE
can pick it up.

## The save field (`src/game/command-save.ts`)
`SaveData.command: CommandSave`, parsed tolerantly like every other field (doc 05's pattern: defaults for missing or
bad parts, never a dropped save):

| Field | What |
|---|---|
| `difficulty` | the difficulty picked at the world's start (`null` until then) |
| `camo` | the camo scheme the pilot picked (`desert` until then; an id it does not know, or one not open, reads as no pick) |
| `camoPicked` | whether the pilot picked it; without a pick the troops wear their world's own scheme |
| `stars` | best stars per mission id (1–3 for a won mission) |
| `opened` | the opening was seen |
| `play` | a mission in progress, or `null` |
| `admin` | runtime only, the admin pilot's view (doc 47): never parsed, never stored |

COMMAND stars stay apart from the flying campaign's `progress` (which feeds the rating, the ladder and medals); they
open missions and camo schemes only.

**Rules (pure):**
- `missionOpen`: mission 1 always; mission n once mission n − 1 has a star; every mission for the admin pilot.
- `nextMission`: the first open mission without stars, else the last one.
- `commandStars`: the stars summed (18 at most in world 1).
- Camo (owner: *"Mit Sternen freischalten"*): `desert`, `sand` and `olive` are open from the start; `steppe` at 3
  stars, `jungle` at 6, `urban` at 10, `winter` at 14. `pickCamo` refuses a scheme that is not open.
  The admin pilot has every scheme open (`camoOpen`).
- **The world's own scheme** (owner, 2026-12-31: the troops of world 9 in jungle camo from the start): as long as the
  pilot has picked nothing, the army wears what its world is made for — `WORLD_CAMO` in `src/data/rts/camo.ts`, desert
  camo in the desert, jungle camo in the jungle, whatever the stars. `wornCamo(c, world)` answers what is worn; a pick
  goes for every world until `unpickCamo` takes it back. A save from before `camoPicked` counts as picked only when it
  holds another scheme than `desert`, which was everybody's default.
- **The jungle scheme is the crew's foliage green** (doc 245): sage, pale khaki, dark leaf. The first jungle scheme (olive,
  brown, near black) was darker than the jungle's wet earth itself (a rifleman's mean brightness 49 of 255 on ground of
  57), so squads were lost on it; the new one stands at 67, close to the desert scheme's 73.
- `recordResult(c, mission, stars)` keeps the best stars and clears the play.

## A mission in progress
`MissionPlay = { mission, seed, difficulty, log, tick, check }`:
- `seed` and `difficulty`: how the mission started;
- `log`: every player command with the tick it was given at (`{ t, c }`), and every difficulty change (`{ t, d }`), in
  order;
- `tick`: how far it was played; `check`: a checksum of the match at that tick (`matchCheck`: the tick, both sides'
  minerals and fuel, every unit's kind, health and cell).

The simulation is deterministic and the player changes it only through `issue()` (wave 11 research), and the enemy's
brain keeps its state in closures where a snapshot cannot reach it — so the match is rebuilt by **replaying** the log
from the start (`src/game/rts/replay.ts`): `startReplay(play)` makes the mission's match, its tamed brain on a
difficulty holder and a fresh run; `advanceReplay(r, ticks)` applies each entry at its tick (a difficulty change also
goes into the run's hardest difficulty) and ticks the mission, a slice at a time, so the scene can show a progress bar;
it is done at `play.tick`. A log that does not parse or a command that throws drops the play (the mission starts again).

Measured (wave 11): 0.13–0.20 ms a tick on the Mac, so a 30-minute mission replays in under 10 s; the scene gives the
replay 2 500 ticks a frame.

**Size and the cloud:** a log grows by a few thousand entries in a long mission — fine for the profile store on the
device, but the cloud save is capped at 40 KB (doc 34). The cloud copy therefore leaves the play out (`cloudCopy`); a
mission in progress continues on the device it was left on.

## Tests
- `rts-command-save.test.ts`: a fresh pilot; parsing junk, missing and partial fields; mission opening; next mission;
  stars kept at best; camo opening at 3/6/10/14 stars and `pickCamo`; the world's own scheme until a pick, the pick kept by the
  save, old saves; every mission's map lies on its world's land; the play parsed (bad entries drop it); the cloud
  copy without the play; `parseSave` round-trips the field.
- `admin.test.ts`: the admin's view opens all six missions and all seven camo schemes and starts at the first mission
  without stars; the stored save carries no flag; a stored `admin: true` is not parsed.
- `rts-replay.test.ts`: mission 1 played by a script for three minutes (a generator, a barracks, a crawler, rifle
  squads, a march, a difficulty change to Hard on the way) replays in slices to the same checksum, objectives, trained
  counts and hardest difficulty; the checksum tells two matches apart; an order given after the last tick is applied
  when the replay finishes.
