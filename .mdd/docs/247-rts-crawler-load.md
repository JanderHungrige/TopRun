---
id: 247-rts-crawler-load
title: RTS Crawler Load - the Mining Crawler Drives Empty, Fills Up as It Mines and Comes Home Full
edition: TopRun
depends_on: [171-rts-roles-art, 148-rts-base-art]
relates: [133-rts-fuel, 145-rts-art-sets]
source_files:
  - tools/blender/rts/assets/crawler.py
  - src/game/rts/crawler-load.ts
  - src/render/rts/crawler-look.ts
  - src/render/rts/draw-unit.ts
  - src/assets/rts/army/crawler_load.json
routes: []
models: []
test_files:
  - tests/unit/rts-crawler-load.test.ts
data_flow: reads-existing
last_synced: 2026-12-31
status: complete
phase: all
mdd_version: 11
tags: [rts, art, blender, crawler, economy, ground-command]
path: RTS/Match/Crawler
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
sister_projects: []
---

# RTS Crawler Load

## Purpose
Owner, 2026-12-30: *"Ernter leer, wenn leer, voll, wenn voll (+ Füll-Animation)."* One look at the field says which crawlers
are on their way home.

## How it looks
- The crawler's own sheet has an **empty hopper**. What lies in it is a second sheet, `crawler_load`, drawn over it in the
  same sixteen directions: four heights of crystal, two of fuel drums. The hopper's walls hide what is behind them.
- While it mines, the heap grows through its four heights; splinters fly from the drum in an arc into the hopper, and the
  drum throws dust. At the pump the drums come in one row after the other.
- At the drop-off the heap sinks within `UNLOAD` = 0.7 s, with the last splinters falling out behind.

## Rules
`loadOf(unit)` (pure) says what lies in the hopper and how full it is (0–1) from the match state alone: its cargo, or how
far its turn at the crystal or the pump is. `easeLoad` lets the shown heap sink instead of vanishing. The simulation is not
touched.

## Test plan
- `rts-crawler-load.test.ts`: empty on the way out, growing while mining, full with cargo, fuel apart from minerals, a cargo
  smaller than a full one (the last of a crystal), the sinking.
- In the browser: a crawler out, at the crystal, home, unloading; at a pump.
