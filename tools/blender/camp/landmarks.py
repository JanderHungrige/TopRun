"""What rises over the camp (doc 220): the timber watchtower, the village of clay domes on its rise, the far mesas, and
dry scrub and stones. Metres."""
import math

import bmesh
from mathutils import Vector

import ground as G
from kit import camp as K
from kit import sacks as SK
from kit import shapes as S

R90 = math.radians(90)


def tower(o, m, k, tin, rnd, h=6.4):
    """Four legs leaning in, braced, a planked floor with sandbags round it, a tin roof, a ladder and a searchlight."""
    def leg(sx, sy, z):
        r = 1.45 - 0.45 * z / h
        return Vector((sx * r, sy * r, z))
    for sx in (-1, 1):
        for sy in (-1, 1):
            S.pipe('leg', [leg(sx, sy, 0), leg(sx, sy, h + 2.0)], 0.085, m['wood'], o)
    levels = [0.3, 2.3, 4.3, h - 0.1]
    for lo, hi in zip(levels, levels[1:]):
        for a, b in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1))):
            S.pipe('brace', [leg(*a, lo), leg(*b, hi)], 0.045, m['plank'], o)
            S.pipe('rail', [leg(*a, hi), leg(*b, hi)], 0.055, m['wood'], o)
    for i in range(9):
        S.box('floor', (0.29, 2.7, 0.07), (-1.2 + i * 0.3, 0, h), m['plank'], o, bevel=0.0, rot=(0, 0, rnd.uniform(-0.01, 0.01)))
    bags = SK.sand_mat()
    for c in range(3):
        for side in range(4):
            for i in range(4):
                a = side * R90
                x, y = -0.95 + i * 0.62 + (c % 2) * 0.15, -1.24
                S.sandbag('bag', (x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a), h + 0.16 + c * 0.2), bags, o, a, 0.36)
    for sx in (-1, 1):
        for i in range(12):
            slope = 0.2 * abs(sx * (i + 0.5) / 12)
            S.box('tin', (0.155, 3.4, 0.03), (sx * (i + 0.5) * 0.15, rnd.uniform(-0.05, 0.05), h + 2.45 - slope * 2.2), tin, o, bevel=0.0, rot=(0, sx * 0.24, 0))
    for sx in (-0.24, 0.24):
        S.pipe('ladder', [(sx - 0.2, -2.0, 0), (sx - 0.2, -1.25, h)], 0.04, m['wood'], o)
    for i in range(17):
        t = (i + 0.5) / 17
        S.cyl('rung', 0.025, 0.5, (-0.2, -2.0 + 0.75 * t, h * t), m['plank'], o, rot=(0, R90, 0), verts=6, bevel=0.0)
    S.cyl('searchlight', 0.24, 0.3, (0.85, -1.35, h + 1.0), m['iron'], o, rot=(R90 + 0.25, 0, -0.3), verts=16, r2=0.2)
    S.cyl('searchlight_glass', 0.2, 0.02, (0.9, -1.51, h + 0.96), m['bulb'], o, rot=(R90 + 0.25, 0, -0.3), verts=16, bevel=0.0)
    S.pipe('aerial', [(1.0, 1.0, h + 2.0), (1.05, 1.05, h + 5.0)], 0.025, m['iron'], o)
    K.put(o, k, K.crates, 1.9, -1.7, 0.3, 3.4, n=4)


HOUSES = [  # x, y, radius, height factor, chimney
    (-13.5, 112, 4.2, 0.95, True), (-21.0, 118, 3.3, 0.9, False), (-6.8, 119, 3.0, 1.0, True), (-28.5, 126, 3.8, 0.85, True),
    (-16.5, 131, 3.4, 1.05, False), (-1.5, 129, 2.6, 0.9, False), (-9.0, 138, 3.8, 1.1, True), (-24.0, 142, 3.0, 1.0, False),
    (-35.0, 134, 2.6, 0.9, False),
]


def village(m, clay, rnd):
    """Homes of clay, no two alike: a dome on a low drum, a doorway, small windows, some with a chimney; garden walls."""
    out = []
    for x, y, r, tall, chimney in ((h[0] - 25, *h[1:]) for h in HOUSES):
        z = float(G.height(x, y))
        o = K.holder(None, (x, y, z - 0.6), rnd.uniform(-0.5, 0.5))
        S.cyl('drum', r, 2.6, (0, 0, 1.3), clay, o, verts=28, r2=r * 0.97, bevel=0.0)
        S.sphere('dome', r * 0.97, (0, 0, 2.55), clay, o, scale=(1, 1, tall), seg=28)
        S.cyl('knob', r * 0.1, 0.9, (0, 0, 2.5 + r * tall), clay, o, verts=10, bevel=0.0)
        S.box('porch', (r * 0.7, 1.0, 2.7), (0, -r, 1.35), clay, o, bevel=0.12)
        S.box('door', (r * 0.36, 0.1, 2.0), (0, -r - 0.51, 1.1), m['window'], o, bevel=0.0)
        for a in (-0.75, 0.8):
            S.box('window', (0.7, 0.35, 0.8), (math.sin(a) * r, -math.cos(a) * r, 2.0), m['window'], o, bevel=0.0, rot=(0, 0, a))
        if chimney:
            S.cyl('chimney', 0.42, 3.6, (r * 0.62, 0.4, 2.6 + r * 0.72), clay, o, verts=12, r2=0.34, bevel=0.0)
            out.append((x + r * 0.62, y, z + 3.8 + r * 0.72))
    for x0, x1, y in ((-45, -33, 106), (-58, -48, 120), (-31, -22, 122)):
        n = 9
        pts = [(x0 + (x1 - x0) * i / n, y + 1.5 * math.sin(i), float(G.height(x0 + (x1 - x0) * i / n, y)) + 0.5) for i in range(n + 1)]
        S.pipe('garden_wall', pts, 0.55, clay, None)
    return out


MESAS = [(-330, 900, 170, 88, 5), (-120, 1050, 90, 60, 6), (190, 980, 230, 74, 8), (420, 860, 130, 105, 9), (560, 930, 200, 66, 3)]


def mesas(stone, rnd):
    """Table mountains at the edge of sight: stepped walls, broken outlines, a skirt of scree."""
    for x, y, r, h, seed in MESAS:
        bm = bmesh.new()
        rings, n = [], 44
        shape = [rnd.uniform(0.8, 1.15) for _ in range(n)]
        for z, k in ((0, 1.5), (0.3, 1.18), (0.36, 1.05), (0.68, 1.0), (0.72, 0.93), (1.0, 0.88)):
            rings.append([bm.verts.new((math.cos(i / n * math.tau) * r * k * shape[i], math.sin(i / n * math.tau) * r * 0.5 * k * shape[(i + seed) % n],
                                        h * z * (1 + (0.05 * math.sin(i * 1.7 + seed) if z == 1.0 else 0)))) for i in range(n)])
        for a, b in zip(rings, rings[1:]):
            for i in range(n):
                bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
        bm.faces.new(rings[-1])
        obj = S._mesh_object('mesa', bm, stone, None)
        obj.location = (x, y, 0)


def scrub(m, rnd, count=150):
    """Dry tufts and stones where nobody walks or drives."""
    for _ in range(count):
        y = 7 + 60 * rnd.random() ** 1.6
        x = rnd.choice((-1, 1)) * (2.5 + y * rnd.uniform(0.1, 0.75))
        o = K.holder(None, (x, y, float(G.height(x, y))), rnd.uniform(0, 6))
        if rnd.random() < 0.45:
            r = rnd.uniform(0.06, 0.24)
            S.sphere('stone', r, (0, 0, r * 0.25), m['pebble'], o, scale=(1.3, 0.9, 0.6), seg=8)
            continue
        size = rnd.uniform(0.18, 0.5)
        for i in range(rnd.randint(8, 15)):
            a, lean = rnd.uniform(0, 6.3), rnd.uniform(0.2, 0.9)
            tip = (math.cos(a) * size * lean, math.sin(a) * size * lean, size * rnd.uniform(0.6, 1.1))
            S.pipe('blade', [(0, 0, 0), (tip[0] * 0.4, tip[1] * 0.4, tip[2] * 0.7), tip], 0.012, m['straw'], o)
