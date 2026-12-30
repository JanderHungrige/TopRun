---
id: 238-rts-soft-lines
title: RTS Soft Lines - Trenches, Walls, Fences and Sandbags that Bend
edition: TopRun
depends_on: [145-rts-art-sets, 149-rts-defence-art, 180-rts-sandbag-art, 181-rts-trench-art]
relates: [151-rts-grounding, 237-rts-living-buildings]
source_files:
  - src/render/rts/line-bends.ts
  - src/render/rts/line-pieces.ts
  - src/render/rts/line-shadows.ts
  - src/render/rts/art-variant.ts
  - tools/blender/rts/kit/bends.py
  - tools/blender/rts/kit/line_run.py
  - tools/blender/rts/kit/pieces.py
  - tools/blender/rts/kit/trench_shape.py
  - tools/blender/rts/kit/trench_rim.py
  - tools/blender/rts/assets/lines.py
  - tools/blender/rts/assets/trench.py
routes: []
models: []
test_files:
  - tests/unit/rts-line-pieces.test.ts
  - tests/unit/rts-art-sets.test.ts
data_flow: greenfield
last_synced: 2026-12-30
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, lines, trench, wall, fence, sandbags, blender, ground-command]
path: RTS/Art/Lines
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues:
  - "A line's crossings (three or four arms) and dead ends still meet at right angles; a gate stands straight."
---

# RTS Soft Lines

## Purpose
Owner, 2026-12-30: *"Vieles scheint auch rechtwinklig zu sein. Das wirkt unnatürlich, also Straßen, Gräben. Hier ein bisschen
mehr Spielraum, auch wenn es natürlich reinpassen muss."*

## The rule stays, the picture bends
A line is still built cell by cell, and a cell blocks, covers and costs what it did. Only the picture changes: a cell the line
crosses **from edge to edge** (joins to exactly two sides) is one whole frame along a curve.

- **A corner** runs from the middle of one edge to the middle of the other in a soft curve that stays well inside the cell.
  A stair of cells therefore reads as **one slanting line**, which the grid could not show before.
- **A straight cell** has a slight bow or S of its own, a few hundredths of a cell, picked by its look.
- At the edge every line has the same middle and width, so any look joins any other.
- Ends, crossings and lone pieces are drawn from the post and its arms as before (doc 145); a gate stands straight.

Frames: `r<mask>` (n 1, e 2, s 4, w 8: 5, 10, 3, 6, 12, 9), with `_v1` … and `_dmg` like every other frame. The trench keeps
`m<mask>`; its masks with two arms are dug along the same curves.

## One curve, two places
`line-bends.ts` (the game: which cells cross, and the shadow's strips) and `kit/bends.py` (Blender: the models) hold the same
numbers, `CONTROL` and `BOW`. A test reads both files and fails when they differ (it is skipped in the Docker
build, which has no `tools/`).

## What the lines are made of now
- **Walls** (three looks): three precast blocks a cell, each set down by hand and a degree or two off, with their own plates
  and stripes; a look with a coil of wire on top, one with planks laid over the joints.
- **Fences** (three looks): posts not quite upright, the mesh hung between them; a hole mended with tin; a rag and a tyre.
- **Sandbags** (four looks): the courses of doc 180 laid along the bend, headers turning with it.
- **Trenches** (three looks): walls, duckboards, parapet and spoil follow the bend; the parapet is two courses high where the
  rim faces north, one at the sides, and where it faces south only spoil lies, so the camera looks in.

## Playtest
Looks only: no rule changes, so `RULES_VERSION` stays.
