"""What lies and hangs on a winter map's terrain (doc 273, `terrain_render.py <map> --world winter`): cornices of snow over every
lip the camera sees, icicles under them, drifts at the cliffs' feet and across the gully floors, plates of ice along the
rivers, fallen stone, yellow grass on the ramps' shoulders. Built in the terrain's sheared space like terrain_steppe.py."""
import math
import random

import numpy as np
from mathutils import Vector

from assets import terrain_desert as TD
from assets import terrain_jungle as TJ
from assets import terrain_steppe as TS
from kit import flora as F
from kit import flora_mats as FM
from kit import heightfield as HF
from kit import winter_mats as WM

STRAW, SNOW, ICE, FLOE = 0, 1, 2, 3


def _cornice(p, level, field, rnd, near):
    """Snow pillows running along the lips, hanging over, and icicles in bunches beneath them where the face is open to the
    south."""
    _land, z, masks = field
    for spots, (dx, dy) in TS._lips(level, z, masks['way']):
        for j, i in spots:
            x, y = i / HF.S, j / HF.S
            if (near is not None and not near(x, y)) or rnd.random() > 0.16:
                continue
            thick = 0.5 + 0.5 * math.sin(x * 1.9 + y * 1.1) * math.sin(y * 2.3 - x * 0.8)
            at = Vector(HF.to_blender(x, y, float(z[j, i])))
            s = rnd.uniform(0.045, 0.08) + 0.05 * thick
            F.blob(p, at + Vector((0.035 * dx, -0.03 * dy, 0.0)), (s * (1.5 if dy else 0.9), s * (0.9 if dy else 1.3), s * 0.36), SNOW, 0.5, subdiv=2, rough=0.08)
            if dy > 0 and thick > 0.42 and rnd.random() < 0.5:
                for _ in range(rnd.randint(1, 4)):
                    q = at + Vector((rnd.gauss(0, 0.05), -0.05, -0.02))
                    ln = rnd.uniform(0.05, 0.13) + 0.24 * rnd.random() ** 4
                    F.tube(p, [q, q - Vector((0, 0, ln * 0.5)), q - Vector((0, 0, ln))], [0.013, 0.008, 0.001], ICE, rnd.random(), sides=4, cap=False)


def _drifts(p, kind, level, field, rnd, near):
    """Snow blown together at the cliffs' feet, in long flat heaps."""
    _land, z, masks = field
    for _lv, d in TD.edges(kind, level):
        for x, y in TD._spots(rnd, kind.shape[0], 1.5, near):
            s = TD._at(d, x, y)
            if not -0.5 < s < -0.1 or TD._at(masks['way'], x, y) > 0 or rnd.random() < 0.35:
                continue
            w = rnd.uniform(0.2, 0.42)
            at = Vector(HF.to_blender(x, y, float(TD._at(z, x, y))))
            F.blob(p, at, (w * 1.5, w * 0.7, w * 0.16), SNOW, 0.5, subdiv=3, rough=0.04)


def _floors(p, kind, z, rnd, near):
    """Drifts across the gully floors."""
    n = kind.shape[0]
    for y, x in np.argwhere(kind == 'n'):
        if (near is not None and not near(x, y)) or not 0 < y < n - 1:
            continue
        for _ in range(rnd.choice((0, 1, 1, 2))):
            gx, gy = x + rnd.random(), y + rnd.random()
            zz = TJ._ground(z, gx, gy)
            if zz < -HF.CANYON * 0.7:
                w = rnd.uniform(0.18, 0.4)
                F.blob(p, Vector(HF.to_blender(gx, gy, zz)), (w * 1.4, w * 0.7, w * 0.24), SNOW, 0.5, subdiv=3, rough=0.04)


def _floes(p, kind, z, rnd, near):
    """Plates of ice along the banks, some adrift."""
    for gx, gy in TJ._bank_spots(kind, rnd):
        if (near is not None and not near(gx, gy)) or rnd.random() < 0.35:
            continue
        for _ in range(rnd.randint(1, 3)):
            x, y = gx + rnd.gauss(0, 0.2), gy + rnd.gauss(0, 0.2)
            if TJ._ground(z, x, y) > HF.WATER - 0.02:
                continue
            at, size, turn = Vector(HF.to_blender(x, y, HF.WATER + 0.012)), rnd.uniform(0.05, 0.17), rnd.uniform(0, 6.3)
            k = rnd.randint(5, 7)
            ring = [at + Vector((math.cos(turn + i * 6.283 / k) * size * rnd.uniform(0.8, 1.2), math.sin(turn + i * 6.283 / k) * size * 0.75 * rnd.uniform(0.8, 1.2), 0)) for i in range(k)]
            tone = rnd.random()
            p.face([p.vert(q) for q in ring], FLOE, tone)
            low = [p.vert(q - Vector((0, 0, 0.03))) for q in ring]
            top = [p.vert(q) for q in ring]
            for i in range(k):
                p.face([low[i], low[(i + 1) % k], top[(i + 1) % k], top[i]], FLOE, tone * 0.5)


def _shoulders(p, kind, field, rnd, near):
    """Yellow grass where the ramps' shoulders are blown bare."""
    _land, z, masks = field
    for x, y in TD._spots(rnd, kind.shape[0], 9.0, near):
        if rnd.random() < 0.5 * TD._at(masks['edge'], x, y):
            TS.tuft(p, HF.to_blender(x, y, float(TD._at(z, x, y))), rnd, rnd.uniform(0.09, 0.18), STRAW)


def extras(_scene, kind, level, field, mats, near=None):
    """All of it, after the terrain it lies on."""
    rnd = random.Random(273)
    _land, z, _masks = field
    p = F.Plant(273)
    _cornice(p, level, field, rnd, near)
    _drifts(p, kind, level, field, rnd, near)
    _floors(p, kind, z, rnd, near)
    _floes(p, kind, z, rnd, near)
    _shoulders(p, kind, field, rnd, near)
    TD.rocks(kind, level, field, mats['stone'], near, thick=2.6)
    return p.obj('winter_growth', [FM.leaf('t_straw', WM.STRAW, rough=0.7, trans=0.2), WM.snow('t_snow'), WM.ice('t_icicle', 0.15),
                                   FM.leaf('t_floe', [(0.0, (0.22, 0.34, 0.42, 1)), (0.5, (0.42, 0.56, 0.66, 1)), (1.0, (0.7, 0.82, 0.92, 1))], rough=0.3, trans=0.0)])
