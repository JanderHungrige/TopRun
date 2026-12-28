---
id: 169-rts-recon
title: RTS Recon - The Scout Buggy and Its Flare, the Sniper Team and Its Camouflage, Long Guns Need Their Side's Sight
edition: TopRun
depends_on: [139-rts-fog, 124-rts-combat, 135-rts-new-units, 152-rts-squads, 168-rts-medics]
relates: [172-rts-roles-balance, 171-rts-roles-art, 143-rts-control, 183-rts-camo-net]
source_files:
  - src/data/rts/commander-kinds.ts
  - src/data/rts/match-kinds.ts
  - src/game/rts/recon.ts
  - src/game/rts/fog.ts
  - src/game/rts/match-combat.ts
  - src/game/rts/match-orders.ts
  - src/game/rts/match-step.ts
  - src/game/rts/match-types.ts
  - src/scenes/rts/match-commands.ts
  - src/scenes/rts/match-panel-squad.ts
routes: []
models: []
test_files:
  - tests/unit/rts-recon.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: complete
phase: 1
mdd_version: 11
tags: [rts, recon, fog, flare, camouflage, sniper, artillery, ground-command]
path: Game/RTS/Recon
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Recon

## Purpose
Owner, question round: *"1 und drei"* — both the **scout buggy with its flare** and the **sniper-spotter team**. The
initiative also asks that **artillery needs another unit's sight**: since doc 139 a found or ordered unit target must
be seen, but a remembered building in the fog could still be shelled from beyond the gun's own sight. That gap closes
here, which gives the spotters their job.

## Rules
- **Long guns need sight.** Any unit fires only at a target its side sees now — buildings too (`seesThing`). A gun in
  range of an unseen building keeps closing in (it will see it itself at its sight range) instead of firing. The
  minimum range stays (doc 135). This changes nothing for guns whose range is inside their own sight.
- **Scout buggy** (`buggy`, depot): a light, fast vehicle; 110 hp, armour 1, speed 4.2, sight 12; a light MG (3
  damage, range 5, cooldown 0.4); 75 minerals, 25 fuel, 18 s, 2 supply (fuel since the fight lab, doc 172: at 75
  alone it out-fought rockets 4.4 : 1).
- **Flare** (`flare` on the buggy's row): the command `{ type: 'flare', ids, x, y }` makes the first selected buggy
  that is ready fire a flare toward the point, landing there or `FLARE_REACH` = 14 cells away from the buggy, whichever
  is nearer. The flare lights `FLARE_RADIUS` = 7 cells for `FLARE_LIFE` = 10 s for its side's vision (stamped in
  `updateVision` like a unit's sight; units and buildings under it can be targeted). Then the buggy needs
  `FLARE_EVERY` = 30 s (`charge`). Refused: `'kind'` without a buggy, `'wait'` when none is ready. Event
  `{ type: 'flare', side, x, y }` (sound and the falling light, doc 171).
- **Sniper team** (`sniper`, barracks, needs the armoury like the rockets): two figures, 110 hp, speed 2.1, sight 11;
  a long rifle (6 damage, `vsInfantry` 34 more against infantry — doc 168's definition — range 9, cooldown 2.8,
  ground only); 125 minerals, 25 fuel, 30 s, 2 supply (doc 172: the first numbers, 80 hp, 26 and 3.2 s at 125 + 50,
  lost even to riflemen, 0.51 : 1).
- **Camouflage** (`camo` on the sniper's row): a camo unit is **hidden** while it has stood still and not fired for
  `CAMO_AFTER` = 3 s (`still`, reset by moving or firing) and no enemy unit or building stands within `DETECT` = 3
  cells. Hidden units are not seen by the enemy (`seesThing` is false, also without fog): no brain, gun or order can
  pick them. Worked out with vision every `VISION_EVERY` ticks (`hidden`). The commander's own hidden snipers are
  drawn faint, with a small "hidden" tag in the panel.
  Since doc 183 the same hiding covers every ground unit standing under its side's camo net, and the shot that gives
  a hidden unit away opens an ambush: double damage for 3 s (`AMBUSH`, `AMBUSH_FOR`) — the sniper's opening shot too.
- **The panel.** A selection with a buggy shows *Flare* (hotkey slot like the others, its wait in seconds when not
  ready); pressing it waits for a tap on the map (mode `flare`, like attack).

## Tests (`tests/unit/rts-recon.test.ts`)
- Artillery does not fire at a building in the fog that its side does not see, and does once a buggy sees it.
- A flare lights the fog round its point for its life and the buggy has to wait 30 s; one too far lands at reach.
- A sniper that stood still for 3 s is not seen by the enemy and cannot be targeted; it is seen again after firing,
  moving, or when an enemy comes within 3 cells.
- The sniper's shot kills infantry and hardly scratches a tank.
