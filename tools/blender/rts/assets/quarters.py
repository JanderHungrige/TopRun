"""The quarters (docs 148, 237), 2 × 2, in three looks: two stacked habitat containers with a stair; a big mess tent with a
stove and a kitchen; a small nissen hut with a lean-to. People live here: washing, a table with cards, a plant in a tin."""
import math
import random

from kit import build as B
from kit import camp as C
from kit import camp_life as L
from kit import dress as D
from kit import shapes as S

SET = 'army'
R90 = math.radians(90)


def _box(r, m, size, loc, paint, rnd):
    w, d, h = size
    x, y, z = loc
    parts = C.put(r, m, C.container, x, y, 0.0, z=z - 0.03, size=size, mat=paint, seed=round(w * 97))
    for k in range(2):
        parts += D.window(r, m, x - w * 0.25 + k * w * 0.36, y + d / 2 + 0.014, z + h * 0.58, 0.2, 0.13, lit=rnd.random() < 0.8, shutter=k == 0)
    return parts


def _stacked(r, m, rnd):
    parts = _box(r, m, (1.55, 0.7, 0.55), (0, 0.24, 0), 'olive', rnd) + _box(r, m, (1.35, 0.6, 0.5), (-0.1, -0.44, 0), 'sand', rnd)
    parts += _box(r, m, (1.1, 0.62, 0.46), (0.08, -0.3, 0.56), 'blue', rnd) + D.door(r, m, 0.5, 0.6, 0.2, 0.38)
    for i in range(7):
        parts.append(S.box('stair', (0.2, 0.1, 0.02), (0.84, 0.4 - i * 0.085, 0.06 + i * 0.08), m['plank'], r, bevel=0.0))
    parts += [S.pipe('rail_stair', [(0.93, 0.42, 0.3), (0.93, -0.12, 0.86)], 0.009, m['steel'], r), S.box('landing', (0.24, 0.4, 0.02), (0.82, -0.32, 0.58), m['plank'], r, bevel=0.0)]
    parts += C.put(r, m, C.water_butt, -0.32, -0.36, 0.3, 0.7, z=1.03) + D.fan(r, m, 0.2, -0.38, 1.04, 0.13) + D.aerials(r, m, 0.48, -0.5, 1.04, rnd, 3)
    parts += C.put(r, m, L.washing, -0.42, 0.9, 0.06, 0.95, length=0.8) + C.put(r, m, L.plant, 0.3, 0.66) + C.put(r, m, L.table, 0.05, 0.86, 0.2, 0.75)
    parts += D.dish(r, m, -0.56, 0.1, 0.6, 0.11, -0.4) + C.put(r, m, C.tarp_load, 0.35, 0.14, 0.2, 0.7, z=0.6, mat='tarp') + D.bulbs(r, m, (-0.72, 0.62, 0.62), (0.6, 0.62, 0.6), 7, 0.08)
    return parts + D.patches(r, m, rnd, [(-0.62, 0.602, 0.2)]) + C.put(r, m, L.slabs, 0.5, 0.82, n=3, reach=0.2)


def _mess(r, m, rnd):
    """The mess tent: a long ridge tent with its sides rolled up, a stove, tables under a sail, a kitchen box."""
    parts = C.put(r, m, L.tent, 0.18, -0.2, R90, 1.0, w=1.05, d=1.35, h=0.78)
    parts += [S.cyl('pole_mess', 0.016, 0.86, (x, -0.2, 0.43), m['wood'], r, verts=7, bevel=0.0) for x in (-0.48, 0.84)]
    parts += D.chimney(r, m, 0.46, -0.42, 0.5, 0.5) + C.put(r, m, L.awning, 0.2, 0.3, 0.0, w=1.05, d=0.42, h=0.44, drop=0.07, mat='tarp')
    for x in (-0.1, 0.42):
        parts += C.put(r, m, L.bench, x, 0.52, rnd.uniform(-0.1, 0.1), 0.85)
    parts += C.put(r, m, C.container, -0.7, -0.38, R90 + 0.06, size=(0.75, 0.36, 0.42), mat='blue', open_door=True)
    parts += C.put(r, m, L.fire, -0.62, 0.42, s=0.95) + C.put(r, m, C.sacks, -0.68, 0.84, 0.3, 0.75) + C.put(r, m, C.water_butt, 0.86, 0.62, 0.2, 0.75)
    parts += D.bulbs(r, m, (-0.6, 0.12, 0.5), (0.8, 0.12, 0.52), 8, 0.06) + C.put(r, m, L.signpost, 0.55, 0.9, 0.3, 0.8) + C.put(r, m, L.football, -0.14, 0.86)
    return parts + C.put(r, m, C.planks, 0.15, 0.84, R90, 0.85, n=5, length=0.55)


def _nissen(r, m, rnd):
    parts = D.hut(r, m, m['tin'], 0.2, -0.08, 0.56, 1.3) + D.door(r, m, 0.2, 0.62, 0.2, 0.36) + D.window(r, m, 0.48, 0.615, 0.26, 0.12, 0.1) + D.window(r, m, -0.08, 0.615, 0.26, 0.12, 0.1)
    parts += D.chimney(r, m, 0.36, -0.3, 0.5, 0.42) + D.chimney(r, m, 0.06, 0.2, 0.54, 0.24) + D.patches(r, m, rnd, [(0.2, -0.1, 0.575), (0.24, 0.3, 0.575)], face='roof')
    parts += [S.box('lean_wall', (0.5, 1.0, 0.36), (-0.6, -0.15, 0.18), m['plank'], r, bevel=0.01)]
    for i in range(6):
        parts.append(S.box('lean_roof', (0.62, 0.18, 0.014), (-0.6, -0.6 + i * 0.18, 0.42 + (i % 2) * 0.006), m['tin' if i != 2 else 'crimson'], r, bevel=0.0, rot=(0, -0.2, rnd.uniform(-0.04, 0.04))))
    parts += D.window(r, m, -0.6, 0.36, 0.22, 0.2, 0.13, shutter=True) + C.put(r, m, L.bench, -0.62, 0.56, 0.1, 0.8) + C.put(r, m, L.washing, 0.5, 0.88, -0.1, 0.8, length=0.75)
    parts += C.put(r, m, L.timber, -0.6, 0.86, 0.1, 0.7) + C.put(r, m, L.plant, 0.42, 0.72) + C.put(r, m, L.plant, 0.0, 0.7, 1.0, 0.85) + C.put(r, m, L.slabs, 0.2, 0.84, n=4, reach=0.24)
    return parts + D.bags(r, m, rnd, [(0.84, -0.6), (0.86, 0.5)], rows=2) + D.aerials(r, m, -0.02, -0.5, 0.5, rnd, 2) + C.put(r, m, C.bucket, -0.28, 0.76)


def model(r, m, v):
    return (_stacked, _mess, _nissen)[v](r, m, random.Random(47 + v))


SHEETS = B.sheet('quarters', 2, model, height=1.4, variants=3)
