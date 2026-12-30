"""The barracks (docs 148, 237), 3 × 3, in three looks: two half-round huts of corrugated steel with a sandbagged annex; a
timber longhouse with a porch and a bell tent beside it; a tent row round a fire with a container for the sergeant.
All fly the flag, all have somebody's washing out."""
import math
import random

from kit import build as B
from kit import camp as C
from kit import camp_life as L
from kit import dress as D
from kit import shapes as S

SET = 'army'
R90 = math.radians(90)


def _target(o, m, rnd):
    """A straw target with a few good holes in it and many bad ones round it."""
    parts = [S.box('target', (0.32, 0.06, 0.4), (0, 0, 0.3), m['canvas'], o, bevel=0.01, rot=(-0.12, 0, 0)), S.cyl('bull', 0.11, 0.02, (0, 0.035, 0.32), m['cloth'], o, rot=(R90, 0, 0), verts=18, bevel=0.0),
             S.cyl('bull_in', 0.06, 0.026, (0, 0.035, 0.32), m['crimson'], o, rot=(R90, 0, 0), verts=16, bevel=0.0)]
    for _ in range(9):
        parts.append(S.cyl('hole', 0.007, 0.03, (rnd.uniform(-0.14, 0.14), 0.036, 0.32 + rnd.uniform(-0.15, 0.17)), m['black'], o, rot=(R90, 0, 0), verts=6, bevel=0.0))
    return parts + [S.pipe('target_leg', [(s * 0.13, 0, 0.42), (s * 0.17, -0.18, 0)], 0.012, m['wood'], o) for s in (-1, 1)]


def _rifles(o, m, rnd):
    """Rifles stacked in a pyramid."""
    return [S.pipe('rifle', [(math.cos(a) * 0.09, math.sin(a) * 0.09, 0), (0, 0, 0.27), (-math.cos(a) * 0.02, -math.sin(a) * 0.02, 0.33)], 0.009, m['black' if k % 2 else 'wood'], o)
            for k, a in enumerate((0.2, 1.4, 2.7, 3.9, 5.1))]


def _huts(r, m, rnd):
    parts = D.hut(r, m, m['paint'], -0.2, -0.1, 0.72, 1.7) + D.hut(r, m, m['tin'], 0.92, -0.3, 0.38, 1.15, 'shed')
    parts += [S.frustum('annex', (0.62, 0.46), (0.56, 0.4), 0.0, 0.5, (-0.2, 0.98, 0), m['sand'], r), S.box('annex_roof', (0.72, 0.56, 0.03), (-0.2, 0.99, 0.52), m['tin'], r, bevel=0.004, rot=(-0.06, 0, 0))]
    parts += D.door(r, m, -0.2, 1.2, 0.22, 0.38) + D.window(r, m, -0.66, 0.79, 0.3, 0.16, 0.12) + D.window(r, m, 0.26, 0.79, 0.3, 0.16, 0.12, shutter=True) + D.door(r, m, 0.92, 0.3, 0.2, 0.28, 'crimson')
    parts += D.chimney(r, m, -0.38, -0.5, 0.68, 0.42) + D.fan(r, m, -0.2, -0.05, 0.72, 0.12) + D.patches(r, m, rnd, [(-0.18, 0.4, 0.735), (0.94, -0.5, 0.4)], face='roof') + D.aerials(r, m, 0.02, -0.7, 0.66, rnd, 3)
    parts += D.bags(r, m, rnd, [(-1.05, 0.95), (-0.95, 1.2), (-0.55, 1.28)], rows=3, size=0.1) + D.bags(r, m, rnd, [(0.12, 1.28), (0.5, 1.2), (0.62, 0.95)], rows=2, size=0.1)
    parts += D.flag(r, m, 1.22, 0.62, 1.5) + C.put(r, m, _target, -1.2, 0.2, -0.5) + C.put(r, m, _rifles, 0.3, 0.98) + C.put(r, m, C.crates, -1.12, -0.55, 0.35) + C.put(r, m, L.washing, 0.95, 0.95, 0.1, length=0.75)
    parts += C.put(r, m, C.planks, -0.2, 1.4, 0.0, 0.8, n=6, length=0.3) + C.put(r, m, L.bench, 0.92, 0.55, 0.05, 0.7) + C.put(r, m, C.drum, -1.15, -0.95, mat='blue') + C.put(r, m, C.bucket, 0.45, 0.88)
    parts += D.bulbs(r, m, (-0.5, 1.2, 0.56), (1.22, 0.62, 0.9), 8, 0.12) + [B.sign(r, 'BKS-2', (-0.2, 0.8, 0.58), 0.1, m)]
    return parts + C.put(r, m, L.plant, 0.02, 1.32)


def _longhouse(r, m, rnd):
    parts = D.gable(r, m, m['plank'], m['tin'], -0.1, -0.45, 2.1, 0.95, 0.46, 0.34) + D.door(r, m, -0.1, 0.04, 0.24, 0.38)
    for k, x in enumerate((-0.92, -0.56, 0.36, 0.72)):
        parts += D.window(r, m, x, 0.04, 0.27, 0.18, 0.15, lit=k != 2, shutter=k % 2 == 1)
    parts += D.posts(r, m, [(-0.62, 0.42, 0.42), (-0.1, 0.44, 0.42), (0.42, 0.42, 0.42)]) + D.tin_roof(r, m, rnd, -0.1, 0.22, 0.46, 1.25, 0.5, -0.14, 'crimson') + C.put(r, m, C.planks, -0.1, 0.26, 0.0, 1.0, n=15, length=0.34)
    parts += D.chimney(r, m, 0.5, -0.55, 0.72, 0.4) + D.chimney(r, m, -0.7, -0.35, 0.72, 0.3) + D.patches(r, m, rnd, [(0.75, 0.05, 0.12)]) + D.dish(r, m, 0.15, -0.7, 0.72, 0.15, 0.4) + D.aerials(r, m, -0.95, -0.5, 0.78, rnd, 3)
    parts += C.put(r, m, L.tent, 0.92, 0.72, 0.18, 1.0, w=0.7, d=0.75, h=0.5) + C.put(r, m, L.table, 0.28, 0.86, 0.3) + C.put(r, m, _rifles, -0.42, 0.72) + C.put(r, m, _rifles, -0.62, 0.8, 0.7)
    parts += D.flag(r, m, -1.22, 0.5, 1.45, rag=True) + C.put(r, m, L.washing, -0.9, 1.12, -0.08, length=0.85) + C.put(r, m, C.water_butt, -1.18, 0.02, 0.2, 0.9) + C.put(r, m, L.timber, 0.9, 0.16, 0.05, 0.8)
    parts += D.bags(r, m, rnd, [(-0.25, 1.22), (0.1, 1.28), (0.45, 1.24)], rows=2) + C.put(r, m, C.crates, -1.15, -0.62, 0.7, 0.9) + C.put(r, m, C.cable_drum, 1.22, -0.35, s=0.9) + C.put(r, m, L.football, 0.62, 1.12)
    return parts + D.bulbs(r, m, (-0.62, 0.44, 0.42), (-1.22, 0.5, 0.8), 4, 0.04) + D.bulbs(r, m, (0.42, 0.44, 0.42), (0.92, 1.1, 0.5), 5, 0.05) + C.put(r, m, L.plant, 0.12, 0.42) + C.put(r, m, C.bucket, -0.34, 0.5)


def _tents(r, m, rnd):
    parts = []
    for x, y, turn, mat in ((-0.95, -0.75, 0.12, 'canvas'), (-0.05, -0.85, -0.06, 'tarp'), (0.88, -0.72, -0.2, 'canvas'), (-1.0, 0.28, 0.55, 'tarp')):
        parts += C.put(r, m, L.tent, x, y, turn, 1.0, w=0.78, d=0.86, h=0.58, mat=mat)
    parts += C.put(r, m, C.container, 0.9, 0.34, -0.14, size=(0.95, 0.46, 0.48), mat='olive') + D.window(r, m, 0.98, 0.6, 0.3, 0.18, 0.12) + D.aerials(r, m, 0.62, 0.3, 0.52, rnd, 3) + D.fan(r, m, 1.08, 0.3, 0.5, 0.11)
    parts += C.put(r, m, L.fire, -0.02, 0.36, s=1.25) + C.put(r, m, L.table, 0.32, 0.86, 0.2) + C.put(r, m, _rifles, -0.42, 0.0) + C.put(r, m, _rifles, 0.42, -0.1) + C.put(r, m, _target, 1.15, 0.92, 0.5)
    parts += D.flag(r, m, 0.42, 0.55, 1.5) + C.put(r, m, L.washing, -0.72, 1.0, 0.12, length=0.95) + C.put(r, m, C.sacks, -1.18, 0.85, 0.4, 0.85) + C.put(r, m, C.water_butt, 0.48, -0.42, 0.1, 0.8) + C.put(r, m, L.signpost, -0.35, 0.86, 0.3, 0.9)
    parts += D.bags(r, m, rnd, [(-0.15, 1.24), (0.3, 1.3), (0.85, 1.22), (1.2, 1.05)], rows=2, size=0.095) + C.put(r, m, C.crates, 0.42, -0.95, 0.2, 0.7, n=3)
    return parts + D.bulbs(r, m, (-0.95, -0.3, 0.58), (-0.05, -0.4, 0.56), 5, 0.1) + D.bulbs(r, m, (-0.05, -0.4, 0.56), (0.88, -0.28, 0.58), 5, 0.1) + C.put(r, m, L.football, 0.16, 0.0) + C.put(r, m, L.plant, 1.2, 0.66)


def model(r, m, v):
    return (_huts, _longhouse, _tents)[v](r, m, random.Random(83 + v))


SHEETS = B.sheet('barracks', 3, model, height=1.7, variants=3)
