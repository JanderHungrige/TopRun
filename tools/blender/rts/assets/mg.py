"""The MG nest (docs 149, 237, 255), 2 × 2, in four looks: a ring of sandbags; a bank of crates, tyres and bags under a
rag of canvas; a breastwork of logs and earth; baskets of stones. We stand behind our own guns: the wall lies in front of
the gun (north, +y), the open back with the boards, the ammunition and a mug gone cold towards the camera. A heavy machine
gun on a tripod with a gunner and a loader turns in 16 directions and aims over the wall (mg_gun)."""
import math

from kit import build as B
from kit import camp as C
from kit import camp_life as L
from kit import crew
from kit import dress as D
from kit import sacks as K
from kit import shapes as S
from kit import twin

SET = 'army'
PIVOT_Z = 0.3
R90 = math.radians(90)


def _arc(a0, a1, radius, n=12, squash=1.0):
    """Points along a ring from a0 to a1 (degrees; 90 is ahead, away from the camera)."""
    return [(math.cos(math.radians(a0 + (a1 - a0) * i / n)) * radius, math.sin(math.radians(a0 + (a1 - a0) * i / n)) * radius * squash) for i in range(n + 1)]


def _inside(r, m, rnd):
    """What stands behind the gun in every nest: boards, open ammunition and more of it in crates, spent cases, a mug, a can."""
    parts = C.put(r, m, C.planks, 0.02, -0.12, rnd.uniform(-0.1, 0.1), 1.0, n=9, length=0.7) + C.put(r, m, C.planks, 0.05, -0.68, R90 + rnd.uniform(-0.12, 0.12), 0.8, n=5, length=0.42)
    parts += C.put(r, m, C.crate_open, -0.44, -0.42, 0.35, 0.85) + C.put(r, m, C.crate_open, 0.46, -0.36, -0.4, 0.75) + C.put(r, m, C.crates, -0.66, -0.72, 0.25, 0.72, n=3)
    for _ in range(34):
        a, d = rnd.uniform(-1.2, 1.4), rnd.uniform(0.14, 0.46)
        parts.append(S.cyl('case', 0.007, 0.034, (math.cos(a) * d, math.sin(a) * d - 0.12, 0.045), m['yellow'], r, rot=(R90, 0, rnd.uniform(0, 3)), verts=6, bevel=0.0))
    return parts + [S.cyl('mug', 0.018, 0.035, (0.3, -0.46, 0.02), m['blue'], r, verts=10, bevel=0.0)]


def _rag(r, m, x0, x1, y, top):
    """Canvas thrown over the wall where the gun rests."""
    return [L._cloth('rag', ((x0, y - 0.12, top - 0.05), (x1, y - 0.1, top - 0.04), (x1 + 0.05, y + 0.14, top - 0.07), (x0 - 0.04, y + 0.12, top - 0.08)), m['tarp'], r, sag=-0.03, cuts=8)]


def _ring(r, m, rnd):
    parts = K.wall(r, m['burlap'], rnd, _arc(-12, 192, 0.7), 5) + K.wall(r, m['burlap'], rnd, _arc(22, 158, 0.82), 2)
    parts += K.wall(r, m['burlap'], rnd, _arc(-44, -14, 0.72, 4), 2) + K.wall(r, m['burlap'], rnd, _arc(194, 214, 0.72, 4), 2)
    return parts + _rag(r, m, 0.16, 0.5, 0.62, 0.38) + C.put(r, m, L.tools, 0.8, -0.6, 0.4, 0.75) + C.put(r, m, C.jerrycans, 0.62, -0.72, 0.3, 0.75, n=2)


def _horseshoe(r, m, rnd):
    parts = K.wall(r, m['burlap'], rnd, _arc(-16, 58, 0.72), 5) + K.wall(r, m['burlap'], rnd, _arc(122, 196, 0.72), 5)
    for i, x in enumerate((-0.27, 0.0, 0.27)):
        parts += C.put(r, m, C.crate, x, 0.66 + 0.02 * i, rnd.uniform(-0.12, 0.12), 1.05, mat=('olive', 'wood', 'sand')[i]) + C.put(r, m, C.crate, x * 0.9, 0.67, rnd.uniform(-0.12, 0.12), 0.9, z=0.165, mat=('sand', 'olive', 'wood')[i])
    parts += K.wall(r, m['burlap'], rnd, [(-0.36, 0.52), (0.36, 0.52)], 1) + C.put(r, m, C.tyres, 0.84, 0.0, 0.3, 0.8) + C.put(r, m, C.drum, -0.86, 0.04, mat='rust') + C.put(r, m, C.drum, 0.76, -0.62, 0.9, mat='blue', lying=True)
    return parts + _rag(r, m, -0.5, -0.14, 0.62, 0.4) + C.put(r, m, L.signpost, -0.9, -0.44, 0.4, 0.75)


def _logs(r, m, rnd):
    """Logs laid between stakes, earth heaped against them outside."""
    parts = []
    for k, (a, b) in enumerate((((-0.76, -0.36), (-0.68, 0.44)), ((-0.72, 0.42), (0.0, 0.7)), ((-0.04, 0.7), (0.7, 0.44)), ((0.68, 0.46), (0.78, -0.34)))):
        length, turn = math.hypot(b[0] - a[0], b[1] - a[1]) + 0.12, math.atan2(b[1] - a[1], b[0] - a[0])
        for i in range(4):
            parts.append(S.cyl('log', 0.05 + rnd.uniform(-0.006, 0.008), length * rnd.uniform(0.94, 1.06), ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.05 + i * 0.085), m['wood' if (i + k) % 3 else 'plank'], r, rot=(0, R90, turn + rnd.uniform(-0.03, 0.03)), verts=10))
        for t in (0.2, 0.8):
            parts.append(S.cyl('stake', 0.024, 0.42, (a[0] + (b[0] - a[0]) * t * 1.02 + math.sin(turn) * 0.07, a[1] + (b[1] - a[1]) * t - math.cos(turn) * 0.07, 0.2), m['wood'], r, verts=8, rot=(rnd.uniform(-0.06, 0.06), rnd.uniform(-0.06, 0.06), 0)))
    parts += K.wall(r, m['burlap'], rnd, [(-0.62, 0.5), (0.0, 0.74), (0.62, 0.5)], 1, z=0.32) + K.wall(r, m['burlap'], rnd, [(-0.78, 0.56), (0.0, 0.9), (0.76, 0.56)], 2)
    return parts + C.put(r, m, L.timber, 0.66, -0.7, 0.2, 0.65) + C.put(r, m, L.tools, -0.9, -0.52, 0.4, 0.75) + C.put(r, m, C.bucket, 0.36, -0.7)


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
    for a in (190, 157, 123, 90, 57, 23, -10):
        x, y = math.cos(math.radians(a)) * 0.75, math.sin(math.radians(a)) * 0.75
        parts += C.put(r, m, _gabion, x, y, math.radians(a) + R90 + rnd.uniform(-0.12, 0.12), rnd.uniform(0.94, 1.04))
    parts += K.wall(r, m['burlap'], rnd, _arc(30, 150, 0.73), 1, z=0.31) + C.put(r, m, C.sacks, 0.74, -0.56, 0.3, 0.75) + C.put(r, m, L.barrow, 0.42, -0.78, 0.9, 0.75)
    return parts + D.aerials(r, m, -0.86, -0.3, 0.0, rnd, 2)


def base(r, m, v):
    rnd = twin.rng(171 + v)
    m['burlap'] = K.burlap()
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


build, SHEETS = B.turret('mg', 2, base, gun, PIVOT_Z, 0.5, gun_ortho=2.2, looks=4)
