---
id: 235-rts-picture-quality
title: RTS Picture Quality - Full or Reduced Sheets per Device, Offered after a Match That Broke Off
edition: TopRun
depends_on: [145-rts-art-pipeline, 151-rts-grounding]
relates: [143-rts-match-menu, 177-rts-command-map, 229-rts-full-test-2]
source_files:
  - src/game/rts/pictures.ts
  - src/game/settings.ts
  - src/render/rts/sheet-image.ts
  - src/render/rts/sheet.ts
  - src/render/rts/sheet-store.ts
  - src/scenes/rts/match-watch.ts
  - src/scenes/rts/match-core.ts
  - src/scenes/rts/match-menu.ts
  - src/scenes/rts/picture-offer.ts
  - src/scenes/rts/command-map.ts
  - src/i18n/pictures.ts
routes: []
models: []
test_files:
  - tests/unit/rts-pictures.test.ts
  - tests/unit/rts-art-sets.test.ts
data_flow: writes-existing
last_synced: 2026-12-30
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, memory, performance, settings, ipad, ground-command]
path: RTS/Art/PictureQuality
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues:
  - No iPad has run out of memory in front of us yet; the offer is tested by setting the mark by hand.
---

# RTS Picture Quality

## Purpose
Owner, 2026-12-30: *"Warum darf nur 20mb geladen werden? Kann man zur Not zwei Varianten machen? Voll (default) bei
problemen reduziert?"* The camp and the land (waves 22c and 22d) need room for many more pictures. The files are not the
limit, the memory is: unpacked, every pixel takes 4 bytes.

## The two qualities
| | Full (default) | Reduced |
|---|---|---|
| Pictures and camo masks | as rendered | half the width and height, a quarter of the memory |
| Shadows | half (they are soft: no difference to see) | a quarter |

- Both draw the same files. A smaller copy is made once when a picture has arrived; the large one is let go.
- Frames, anchors and sizes on screen do not change: a sheet always speaks in its own pixels (`Sheet.blit`).
- The setting is the device's (`Settings.pictures`), not the pilot's: a pilot can move to another device.

## Switching
- The match's MENU has PICTURES: FULL / REDUCED. It applies at once; the sheets come back from the browser's cache.
- **After a match that broke off** the campaign map offers it. A running match leaves a mark (`Settings.matchOpen`),
  taken away when the scene ends, the page is left or the app goes to the background, and set again when it comes back.
  A mark still there when the map opens means the page died under the match. REDUCED or KEEP FULL both answer the
  question; with reduced pictures already on, nothing is asked.

## The budget
`rts-art-sets.test.ts` guards both numbers for the worst match (army, one world, one family, the largest terrain):
download and unpacked memory. The figures are in the test and here; raise them only on purpose.
Raised on 2027-01-01 for the bursts (doc 277): 1050 MB unpacked with full pictures, 250 MB with reduced ones; 25 MB of download with
every burst's first look, 29 MB once all three looks have come.
