---
id: 185-rts-bridges
title: RTS Bridges - Pioneers Blow a Bridge to Cut a Way and Rebuild It; Units On It Fall
edition: TopRun
depends_on: [184-rts-height-terrain, 167-rts-crawler-pioneers, 178-rts-touch-radial]
relates: [186-rts-terrain-art, 187-rts-height-maps]
source_files:
  - src/game/rts/terrain-types.ts
  - src/game/rts/bridges.ts
  - src/game/rts/match-types.ts
  - src/game/rts/match-orders.ts
  - src/game/rts/match-step.ts
  - src/scenes/rts/match-commands.ts
  - src/scenes/rts/match-panel.ts
  - src/scenes/rts/match-events.ts
  - src/scenes/rts/match-panel-squad.ts
  - src/scenes/rts/match-place.ts
  - src/render/rts/bridge-look.ts
  - src/render/rts/match-fx.ts
  - tools/blender/rts/assets/bridges.py
  - src/i18n/ui-en-rts.ts
  - src/i18n/ui-de-rts.ts
routes: []
models: []
test_files:
  - tests/unit/rts-bridges.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, bridge, demolition, pioneers, terrain, canyon, river, choke-point, ground-command]
path: Game/RTS/Map/Bridges
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Bridges

Question round, 2026-12-29: bridges *"Sprengbar + Furten"* — a bridge can be destroyed and the pioneer team rebuilds
it; fords cross rivers slowly (doc 184). A choke point becomes a decision: blow the bridge and the enemy takes the long
way round, or keep it for your own push.

## Rules
- A bridge (doc 184) stands at the start. Its cells are open while it stands.
- **Blowing it:** a pioneer team (the commander's builder, doc 167) ordered to a standing bridge walks to the nearer
  end, sets its charges for `BLOW_WORK = 4` seconds, and the fuse burns `FUSE = 3` seconds — the team is free to go.
  Then the bridge falls: its cells are blocked, the flow fields are made again, and every ground unit on it falls with
  it and dies (fliers do not).
- **Rebuilding it:** the same order on a fallen bridge pays `MEND_COST = 150` minerals when the team starts and takes
  `MEND_WORK = 20` seconds of work at the bridge's end; more teams on it work faster (each adds its seconds). Then the
  cells open again. Too few minerals: refused (`'minerals'`).
- A unit standing on the cells when a bridge is rebuilt is not harmed (nothing can stand there).
- Bridges belong to no side: either side's pioneers would do it, but only the commander has pioneers. The enemy
  brains route round a fallen bridge (the flow fields know) and never rebuild one.
- **Every map stays connected with every bridge down** (doc 187's test), so blowing bridges can slow the enemy but
  never lock it out.

## Orders and the panel
- Command: `{ type: 'bridge', ids, bridge }`; the unit order `{ type: 'bridge', bridge, t }`.
- With pioneers chosen on a map with bridges, the panel shows **BRÜCKE** (EN *BRIDGE*, `bridgeSpecs` in
  `match-panel-squad.ts`): the button puts the view in bridge mode (like the flare) with the hint *Tippe auf eine
  Brücke: sprengen oder wieder aufbauen (150 Mineralien)*; a tap within 2 cells of a bridge (`bridgeNear`) gives the
  order to the chosen pioneers (blow a standing one, rebuild a fallen one) with a ping; a tap elsewhere says *Dort ist
  keine Brücke* and leaves the mode, a right click leaves it. Built (2026-12-29): the radial menu (doc 178) keeps its
  five orders — the panel button is a big touch target already, and a sixth wedge would make the ring's wedges smaller
  for every order.
- Events: `bridge` (`up: false` when it falls — a building's blast at the bridge, the barrel sound and *Brücke
  gesprengt!*; `up: true` when rebuilt, *Brücke wieder aufgebaut*).

## Look (doc 186)
- A single-span steel Warren truss of worn olive paint over a plank deck (stringers, planks with gaps, a few missing
  or darker, two steel tread plates, kerbs), portal beams with hazard plates and an amber lamp at each end, concrete
  abutments with wing walls and sandbags on both rims. Rendered in Blender (`tools/blender/rts/assets/bridges.py`) to
  the desert's `bridges` sheet, frames `ns3`, `ns4`, `ew3`, `ew4` and each `_down` (the two end spans torn off,
  sagging into the gap, scorched at the break); anchored at the bridge's north-west corner.
- No piers or trestles: the terrain is rendered sheared (doc 186), so a canyon's floor lies in the bridge's own rows
  and a pier would hang below the canyon on the screen. The deck's shadow on the gap is drawn in code (darker over a
  canyon than over water), and the same code draws a plain deck until the sheet has arrived.

## Tests (`rts-bridges.test.ts`)
- Blowing: the team walks there, works 4 s, the fuse 3 s, then the cells are blocked and a rifleman on the bridge
  dies while a gunship over it lives; a path across now goes round.
- Rebuilding: 150 minerals paid at the start, 20 s of work (two teams: about 10 s), then the cells open; refused
  without the minerals.
- A bridge order on a standing bridge by a unit that is not a pioneer is ignored.
- The panel offers pioneers, and only them, the Bridge button (marked while in bridge mode); a tap on the bridge's
  cells finds it, one far away finds none.
