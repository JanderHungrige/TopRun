"""The steppe's map resources (doc 266): the desert's mineral patch (doc 148, the same frames, shards and layout, so the
game swaps the sheet), the same crystals broken up through the turf — sods thrown back, black earth and pale granite
crumbs round them — and the fuel vent, its mouth in a ring of dark clay cracked by the heat, dead grass round it. The
vent's steam stays code-drawn."""
import math
import random

import numpy as np

from assets import rocks_steppe as RS
from assets import steppe_grass as SG
from assets.land_jungle import _faded
from assets.resources import SHARDS, _crystal
from kit import boulder as B
from kit import fields as K
from kit import flora as F
from kit import meadow as G
from kit import rockform as R
from kit import shapes as S
from kit import steppe_mats as SM

SET = 'steppe'
CLAY_TONES = [(0.0, (0.012, 0.01, 0.008, 1)), (0.45, (0.052, 0.044, 0.036, 1)), (1.0, (0.135, 0.118, 0.096, 1))]


def _tufts(p, rnd, n, inner, outer, length):
    """Tussocks in a ring round a patch or vent."""
    spots = []
    for i in range(n):
        a, d = i * 2 * math.pi / n + rnd.uniform(-0.3, 0.3), rnd.uniform(inner, outer)
        spots.append((math.cos(a) * d, math.sin(a) * d * 0.95, rnd.randint(26, 60), rnd.uniform(0.04, 0.08), length * rnd.uniform(0.7, 1.2)))
    RS.grass_at(p, spots)


def _sods(p, rnd, n, inner, outer, size):
    """Turf the crystals have thrown back: clods of black earth, some with their grass still on them, lying askew."""
    for i in range(n):
        a, d = i * 2 * math.pi / n + rnd.uniform(-0.25, 0.25), rnd.uniform(inner, outer)
        s, at = size * rnd.uniform(0.7, 1.3), (math.cos(a) * d, math.sin(a) * d * 0.95)
        F.blob(p, (*at, s * 0.25), (s, s * 0.78, s * 0.5), 4, 0.5, subdiv=3, rough=0.22)
        if i % 2:
            for _ in range(26):
                b = rnd.uniform(0, 6.3)
                q = (at[0] + math.cos(b) * s * 0.6 * rnd.random(), at[1] + math.sin(b) * s * 0.5 * rnd.random(), s * 0.6)
                G.ribbon(p, G.path(q, (math.cos(a) * 0.9 + math.cos(b) * 0.5, math.sin(a) * 0.9 + math.sin(b) * 0.5, 0.7), rnd.uniform(0.06, 0.11), 0.9, 3), 0.006,
                         G.BLADE, 0.2, 0.9)
    for _ in range(n * 16):  # crumbs
        a, d = rnd.uniform(0, 6.3), rnd.gauss((inner + outer) / 2, 0.11)
        s = rnd.uniform(0.008, 0.024)
        F.blob(p, (math.cos(a) * d, math.sin(a) * d * 0.95, s * 0.3), (s, s, s * 0.8), 4, 0.5, subdiv=1, rough=0.25)


def _finish(p, r, name, tones=SM.TALL):
    mats = [SM.grass('s_blade', tones), SM.grass('s_head', SM.HEADS, trans=0.35), SM.grass('s_herb', SM.GREEN), SM.grass('s_dark', SM.UMBER, trans=0.05),
            SM.earth('s_sod')]
    p.obj(name, mats, r, smooth=False, clip=0.0)


def _minerals(count):
    def setup():
        r, p = SG.start(f'minerals{count}', 921)
        rnd = random.Random(921)
        RS.apron(r, 1.0, 0.95, 921, 0.9)
        stone, crystal = SM.granite('s_granite', lichen=0.5), _crystal()
        crystal['nodust'] = True
        for i in range(15):  # the rock they split on their way up, in lumps round their feet
            a, d, s = i * 2.4, 0.4 * math.sqrt((i + 0.6) / 15), rnd.uniform(0.075, 0.135)
            B.boulder(f'bed{i}', (s, s * 0.8, s * 0.75), (math.cos(a) * d, math.sin(a) * d * 0.92, s * 0.3), 40 + i, stone, r,
                      rot=(rnd.gauss(0, 0.35), rnd.gauss(0, 0.35), a), square=3.4, joints=0, rough=0.2,
                      cuts=[((math.cos(i), math.sin(i), 0.7), 0.6)], subdiv=3)
        F.blob(p, (0, 0, -0.05), (0.46, 0.42, 0.13), 4, 0.5, subdiv=5, rough=0.1)
        for i, (x, y, h, w, lean) in enumerate(SHARDS[:count]):
            S.cyl(f'shard{i}', w, h, (x, y, h * 0.42), crystal, r, verts=6, r2=w * 0.25, rot=(lean * 0.4, lean, i * 0.7))
        _sods(p, rnd, 14, 0.38, 0.54, 0.075)
        _tufts(p, rnd, 11, 0.46, 0.64, 0.19)
        RS.TB.sink(r)
        _finish(p, r, 'patch_turf')
        return (0.0, 0.0, 0.25), 1.55
    return setup


def _clay_ring(r, mat):
    """The vent's lip: one collar of clay welled up and baked, sunk toward the mouth, split by the heat into wedges and
    fine cracks, crumbling out into the earth."""
    q = R.Patch(2.1, 2.05, 922)
    d, a = np.hypot(q.x, q.y / 0.96), np.arctan2(q.y, q.x)
    lip = 0.5 + 0.045 * np.sin(3 * a + 1) + 0.03 * q.slow
    high = np.where(d < lip, K.step(d, lip - 0.1, lip), 1 - K.step(d, lip + 0.02, lip + 0.38 + 0.1 * q.slow))
    split = 1 - K.step(q.crack, 0.004, 0.035)
    fine = 1 - K.step(q.crack2, 0.0, 0.016)
    lumps = 0.12 * (q.big - 0.5) + 0.1 * q.lean + 0.05 * q.lean2
    q.z = np.maximum(0, high * (0.13 + lumps - 0.075 * split - 0.03 * fine) + 0.008 * q.fine)
    q.tone = np.clip(0.42 + 0.3 * q.fine + 0.25 * (q.big - 0.5) + 0.25 * (q.small - 0.5) - 0.45 * split - 0.2 * fine, 0, 1)
    q.fade = K.step(d, 0.385, 0.42) * K.step(high + 0.16 * q.fine, 0.05, 0.3)
    q.mesh('collar', mat, r)


def _vent():
    r, p = SG.start('vent', 922)
    rnd = random.Random(922)
    RS.apron(r, 1.75, 1.7, 922, 0.92)
    S.cyl('mouth', 0.48, 0.02, (0, 0, 0.005), SM.dark('s_vent_mouth'), r, verts=36, bevel=0.0)
    _clay_ring(r, _faded('s_clay', CLAY_TONES, 0.85))
    _sods(p, rnd, 9, 0.84, 0.98, 0.05)
    B.rubble('vstone', [(math.cos(a) * d, math.sin(a) * d, s) for a, d,
                        s in ((0.4, 0.72, 0.09), (1.9, 0.8, 0.07), (3.3, 0.7, 0.1), (4.3, 0.84, 0.065), (5.5, 0.78, 0.08))], 60,
                        SM.granite('s_granite', lichen=0.3), r)
    _tufts(p, rnd, 13, 0.92, 1.04, 0.19)
    _finish(p, r, 'vent_ring', SM.WORN)
    return (0.0, 0.0, 0.05), 2.35


SHEETS = [{'name': 'resources', 'q': 74, 'alpha_q': 70, 'items': [('minerals_full', _minerals(8)), ('minerals_half', _minerals(5)), ('minerals_low', _minerals(2)), ('vent', _vent)]}]
