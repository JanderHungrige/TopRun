"""The MG nest (docs 149, 237), 2 × 2, in four looks: a ring of sandbags; a horseshoe of crates, tyres and bags under a rag of
netting; a breastwork of logs and earth; baskets of stones. Inside: duckboards, ammunition, a mug gone cold. A heavy machine
gun on a tripod with a gunner and a loader turns in 16 directions (mg_gun). Built for the camera in the south (-y).

Kept for later (doc 255): the side that faces the camera, as our enemies' would if the army ever fights another army of
people. The game does not load it; its pictures lie in ../later/facing/. The game's own is assets/mg.py, from behind."""
import math
import random

from kit import build as B
from kit import camp as C
from kit import camp_life as L
from kit import crew
from kit import dress as D
from kit import shapes as S

SET = 'army'
PIVOT_Z = 0.3
R90 = math.radians(90)


def _arc(a0, a1, radius, n=12, squash=1.0):
    """Points along a ring from a0 to a1 (degrees; -90 is towards the camera)."""
    return [(math.cos(math.radians(a0 + (a1 - a0) * i / n)) * radius, math.sin(math.radians(a0 + (a1 - a0) * i / n)) * radius * squash) for i in range(n + 1)]


def _inside(r, m, rnd):
    """What lies about in every nest: boards, open ammunition, spent cases, a mug, a can."""
    parts = C.put(r, m, C.planks, 0.02, -0.1, rnd.uniform(-0.1, 0.1), 1.0, n=9, length=0.7) + C.put(r, m, C.crate_open, -0.32, 0.26, 0.3, 0.6) + C.put(r, m, C.crate, 0.3, 0.32, -0.3, 0.75)
    for _ in range(26):
        a, d = rnd.uniform(-0.6, 1.4), rnd.uniform(0.14, 0.42)
        parts.append(S.cyl('case', 0.006, 0.03, (math.cos(a) * d, math.sin(a) * d - 0.1, 0.045), m['yellow'], r, rot=(R90, 0, rnd.uniform(0, 3)), verts=6, bevel=0.0))
    return parts + [S.cyl('mug', 0.018, 0.035, (0.4, 0.02, 0.05), m['blue'], r, verts=10, bevel=0.0)] + C.put(r, m, C.jerrycans, -0.42, 0.0, R90, 0.7, n=1)


def _ring(r, m, rnd):
    parts = D.bags(r, m, rnd, _arc(-248, 62, 0.68), rows=4, size=0.115) + D.bags(r, m, rnd, _arc(-215, 30, 0.8), rows=2, size=0.115)
    parts += C.put(r, m, L.tools, 0.82, 0.42, 0.4, 0.75) + C.put(r, m, C.crates, -0.72, 0.62, 0.6, 0.62, n=3) + C.put(r, m, C.sacks, 0.28, 0.82, 0.2, 0.62)
    return parts + [L._cloth('rag', ((-0.55, -0.62, 0.36), (-0.15, -0.76, 0.37), (-0.1, -0.88, 0.14), (-0.62, -0.74, 0.12)), m['tarp'], r, sag=-0.02, cuts=8)]


def _horseshoe(r, m, rnd):
    parts = D.bags(r, m, rnd, _arc(-205, -128, 0.7), rows=4, size=0.115) + D.bags(r, m, rnd, _arc(-62, 22, 0.7), rows=4, size=0.115) + D.bags(r, m, rnd, _arc(-128, -62, 0.7), rows=2, size=0.115)
    for i, x in enumerate((-0.2, 0.06, 0.3)):
        parts += C.put(r, m, C.crate, x, -0.8 + 0.03 * i, rnd.uniform(-0.15, 0.15), 1.0, mat=('olive', 'wood', 'sand')[i])
    parts += C.put(r, m, C.tyres, 0.74, -0.42, 0.3, 0.8) + C.put(r, m, C.drum, -0.82, -0.36, mat='rust') + C.put(r, m, C.drum, -0.84, 0.1, 0.2, mat='blue', lying=True)
    parts += D.posts(r, m, [(-0.68, 0.62, 0.75), (0.7, 0.6, 0.7)], rad=0.018) + [L._cloth('net_rag', ((-0.7, 0.62, 0.74), (0.72, 0.6, 0.69), (0.5, 0.22, 0.6), (-0.42, 0.26, 0.63)), m['tarp'], r, sag=0.06, cuts=14)]
    return parts + [S.pipe('guy_net', [(s * 0.7, 0.61, 0.72), (s * 0.86, 0.9, 0.0)], 0.005, m['rope'], r) for s in (-1, 1)] + C.put(r, m, L.signpost, 0.88, 0.5, 0.4, 0.75)


def _logs(r, m, rnd):
    """Logs laid between stakes, earth heaped against them."""
    parts = []
    for k, (a, b) in enumerate((((-0.74, 0.3), (-0.66, -0.46)), ((-0.7, -0.44), (0.0, -0.74)), ((-0.04, -0.74), (0.68, -0.46)), ((0.66, -0.48), (0.76, 0.28)))):
        length, turn = math.hypot(b[0] - a[0], b[1] - a[1]) + 0.12, math.atan2(b[1] - a[1], b[0] - a[0])
        for i in range(4):
            parts.append(S.cyl('log', 0.05 + rnd.uniform(-0.006, 0.008), length * rnd.uniform(0.94, 1.06), ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.05 + i * 0.09), m['wood' if (i + k) % 3 else 'plank'], r, rot=(0, R90, turn + rnd.uniform(-0.03, 0.03)), verts=10))
        for t in (0.2, 0.8):
            parts.append(S.cyl('stake', 0.024, 0.46, (a[0] + (b[0] - a[0]) * t * 1.02 + math.sin(turn) * 0.07, a[1] + (b[1] - a[1]) * t - math.cos(turn) * 0.07, 0.21), m['wood'], r, verts=8, rot=(rnd.uniform(-0.06, 0.06), rnd.uniform(-0.06, 0.06), 0)))
    parts += D.bags(r, m, rnd, [(-0.6, -0.56), (0.0, -0.8), (0.6, -0.56)], rows=1, size=0.11, z=0.36) + D.bags(r, m, rnd, [(-0.72, -0.62), (0.0, -0.95), (0.7, -0.62)], rows=1, size=0.12)
    return parts + C.put(r, m, L.timber, 0.55, 0.72, 0.2, 0.7) + C.put(r, m, L.tools, -0.86, 0.5, 0.4, 0.75) + C.put(r, m, C.crates, -0.35, 0.78, 0.1, 0.6, n=2) + C.put(r, m, C.bucket, 0.88, 0.42)


def _gabion(o, m, rnd):
    """A wire basket of stones."""
    parts = [S.box('gab_core', (0.27, 0.27, 0.3), (0, 0, 0.16), m['stone'], o, bevel=0.03)]
    for _ in range(20):
        side = rnd.randrange(3)
        u, v = rnd.uniform(-0.12, 0.12), rnd.uniform(0.04, 0.3)
        at = ((u, -0.135, v), (0.135 * rnd.choice((-1, 1)), u, v), (u, rnd.uniform(-0.12, 0.12), 0.315))[side]
        parts.append(S.sphere('gab_stone', rnd.uniform(0.028, 0.05), at, m['stone' if rnd.random() < 0.7 else 'cloth'], o, scale=(1.2, 1.0, 0.8), rot=(0, 0, rnd.uniform(0, 3)), seg=8))
    for z in (0.02, 0.17, 0.32):
        parts.append(S.pipe('gab_wire', [(-0.15, -0.15, z), (0.15, -0.15, z), (0.15, 0.15, z), (-0.15, 0.15, z), (-0.15, -0.15, z)], 0.006, m['rust'], o))
    for x, y in ((-0.15, -0.15), (0.15, -0.15), (0.15, 0.15), (-0.15, 0.15), (0, -0.155)):
        parts.append(S.cyl('gab_post', 0.007, 0.32, (x, y, 0.17), m['rust'], o, verts=6, bevel=0.0))
    return parts


def _baskets(r, m, rnd):
    parts = []
    for a in (-190, -157, -123, -90, -57, -23, 10):
        x, y = math.cos(math.radians(a)) * 0.74, math.sin(math.radians(a)) * 0.74
        parts += C.put(r, m, _gabion, x, y, math.radians(a) + R90 + rnd.uniform(-0.12, 0.12), rnd.uniform(0.94, 1.04))
    parts += D.bags(r, m, rnd, _arc(-150, -30, 0.72), rows=1, size=0.1, z=0.33) + C.put(r, m, C.sacks, -0.5, 0.72, 0.3, 0.75) + C.put(r, m, L.barrow, 0.6, 0.66, 0.9, 0.8) + C.put(r, m, L.scrap, 0.1, 0.86, s=0.7, n=6)
    return parts + D.aerials(r, m, -0.7, 0.3, 0.0, rnd, 2)


def base(r, m, v):
    rnd = random.Random(171 + v)
    return _inside(r, m, rnd) + (_ring, _horseshoe, _logs, _baskets)[v](r, m, rnd)


def gun(r, mat):
    z = PIVOT_Z
    parts = []
    for k in range(3):
        a = k * 2 * math.pi / 3 + math.pi / 2
        parts.append(S.pipe(f'leg{k}', [(0, 0, z - 0.04), (math.cos(a) * 0.26, math.sin(a) * 0.26 - 0.05, 0.02)],
                            0.014, mat['metal'], r))
    parts += [S.cyl('mount', 0.035, 0.08, (0, 0, z - 0.02), mat['metal'], r, verts=10),
              S.box('receiver', (0.09, 0.3, 0.1), (0, 0.02, z + 0.06), mat['metal'], r, bevel=0.01),
              S.cyl('barrel', 0.022, 0.42, (0, 0.38, z + 0.07), mat['metal'], r, rot=(R90, 0, 0), verts=10),
              S.cyl('jacket', 0.034, 0.2, (0, 0.26, z + 0.07), mat['metal'], r, rot=(R90, 0, 0), verts=12),
              S.cyl('muzzle', 0.032, 0.06, (0, 0.6, z + 0.07), mat['metal'], r, rot=(R90, 0, 0), verts=10),
              S.box('shield', (0.34, 0.025, 0.26), (0, 0.15, z + 0.08), mat['sand'], r, bevel=0.01,
                    rot=(math.radians(-8), 0, 0)),
              S.box('grips', (0.12, 0.05, 0.05), (0, -0.16, z + 0.05), mat['metal'], r, bevel=0.01),
              S.box('ammo_can', (0.1, 0.14, 0.09), (-0.11, 0.0, z + 0.03), mat['green'], r, bevel=0.01)]
    parts.append(S.pipe('belt', [(-0.11, 0.03, z + 0.08), (-0.07, 0.05, z + 0.11), (-0.04, 0.05, z + 0.08)], 0.012,
                        mat['yellow'], r))
    parts.append(S.box('belt_box', (0.13, 0.09, 0.09), (-0.24, 0.02, 0.05), mat['green'], r, bevel=0.01))
    parts += crew.soldier(r, 'gunner', (0.0, -0.28, 0.03), crew.GUNNER) + crew.soldier(r, 'loader', (-0.3, -0.12, 0.03), crew.LOADER, -0.5)
    return parts


build, SHEETS = B.turret('mg_facing', 2, base, gun, PIVOT_Z, 0.5, gun_ortho=2.2, looks=4)
