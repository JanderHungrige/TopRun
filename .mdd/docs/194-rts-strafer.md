---
id: 194-rts-strafer
title: RTS Ground-Attack Plane - A Rocket Salvo Against Armour and Buildings, Circling While It Waits
edition: TopRun
depends_on: [130-rts-air, 152-rts-squads, 189-rts-carrier-flak]
relates: [193-rts-lifter, 197-rts-units-2-art, 198-rts-units-2-balance]
source_files:
  - src/data/rts/commander-kinds.ts
  - src/data/rts/match-kinds.ts
  - src/data/rts/research.ts
  - src/render/rts/draw-unit.ts
  - src/render/rts/fire-look.ts
  - src/i18n/ui-en-rts.ts
  - src/i18n/ui-de-rts.ts
routes: []
models: []
test_files:
  - tests/unit/rts-lifter-strafer.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, units, air, plane, rockets, salvo, anti-armour, ground-command]
path: Game/RTS/Units/Strafer
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Ground-Attack Plane

Wave 15's strafer: where the gunship sprays infantry with its MG, the plane hits hard and seldom — a salvo of four
rockets into armour and buildings, then a long reload. Fast, so it strikes and leaves; fragile against flak.

## Ground-attack plane (*Erdkampfflieger*, `strafer`)
| | |
|---|---|
| Cost | 200 minerals, 125 fuel, 40 s, supply 4 |
| Body | 200 hp, armour 1, speed 4.2, radius 0.6, sight 9, a flier, a vehicle, large |
| Weapon | a rocket salvo: 36, +30 against large, +20 against buildings, range 5, cooldown 5, no splash, **ground only**, +4 a weapons level, look `salvo` |
| Made at | the airfield; needs the lab |

- One shot is the whole salvo of four rockets (drawn as four trails), so its damage is dealt at once and the rules stay
  one shot per cooldown. No splash: with it the salvo caught several figures of a squad and hit a rifle squad (72)
  harder than a tank (64) — the plane is for armour, so its rockets hit the one target.
- It cannot hit fliers: the commander's fliers stay the gunship (infantry) and the plane (armour), and the flak
  tank, the flak tower and the rocket team hunt the enemy's.
- **Circling:** in the rules it can stop over a spot as every flier does; drawn, a plane that is not moving flies a
  small circle (0.6 cells, one turn in 3 s) round where it is, nose along the circle — the look of a plane waiting
  for a target. Drawing only: the rules, the fog and every test see where it really is.

## Tests (`rts-lifter-strafer.test.ts`)
- The airfield trains the plane once a lab stands.
- One salvo takes more than 60 off a tank and more than 1.5 times what it takes off a rifle squad (its large bonus);
  a building takes its building bonus.
- It takes no order against a glider and does not fire at one.
- The circle is drawn round the real spot, and only while it stands (`circleOffset`).

## Built (2026-12-29)
Plain data in `commander-kinds.ts` with the new `salvo` look (four rocket trails, then bursts, in `fire-look.ts`);
the airfield trains it, the lab unlocks it. `flight-look.ts`'s `circleOffset` draws a waiting plane on a 0.6-cell
circle (one turn in 3 s, nose along it) and is used by `match-view.ts` for both the body and the rings; the rules
never see it. The lab numbers and the splash change are in doc 198.
