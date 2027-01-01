"""The winter's map resources (doc 273): the desert's mineral patch (doc 148, the same frames, shards and layout, so the game
swaps the sheet), the same crystals pushed up through the frozen ground with plates of ice and snow thrown back round
them; and the fuel vent, whose warmth has melted a ring of wet black earth, young grass at its rim, before the snow
begins. The vent's steam stays code-drawn."""
import math
import random

import numpy as np

from assets import winter_snow as WN
from assets import winter_spruce as WS
from assets.land_jungle import _faded
from assets.resources import SHARDS, _crystal
from kit import boulder as B
from kit import fields as K
from kit import flora as F
from kit import flora_mats as FM
from kit import meadow as G
from kit import rockform as R
from kit import shapes as S
from kit import steppe_mats as SM
from kit import timber as TB
from kit import winter_mats as WM

SET = 'winter'
WET = [(0.0, (0.02, 0.017, 0.014, 1)), (0.45, (*WM.WET, 1)), (0.8, WM.WET_PALE), (1.0, (0.2, 0.17, 0.12, 1))]
CLAY = [(0.0, (0.012, 0.01, 0.009, 1)), (0.45, (0.055, 0.05, 0.046, 1)), (1.0, (0.16, 0.15, 0.138, 1))]
STRAW, GREEN, SNOW, ICE = 0, 1, 2, 3


def _finish(p, r, name):
    p.obj(name, [FM.leaf('w_straw', WM.STRAW, rough=0.7, trans=0.2), FM.leaf('w_green', WM.GRASS, rough=0.7, trans=0.2), WM.snow('w_load'), WM.ice('w_plate', 0.25)], r, clip=0.0)


def _plates(p, rnd, n, inner, outer):
    """Frozen crust thrown back by the crystals: plates of snow on ice, standing askew."""
    for i in range(n):
        a, d = i * 2 * math.pi / n + rnd.uniform(-0.25, 0.25), rnd.uniform(inner, outer)
        s, tilt = rnd.uniform(0.07, 0.13), rnd.uniform(0.3, 0.9)
        out, side = F.Vector((math.cos(a), math.sin(a) * 0.95, 0)), F.Vector((-math.sin(a), math.cos(a), 0))
        up = (F.Vector((0, 0, 1)) * math.cos(tilt) - out * math.sin(tilt)).normalized()
        lie = side.cross(up).normalized()
        at = out * d + F.Vector((0, 0, s * 0.35))
        ring = [at + (side * math.cos(k * 1.257 + i) + lie * math.sin(k * 1.257 + i)) * s * rnd.uniform(0.75, 1.2) for k in range(5)]
        for lift, mat in ((0.0, ICE), (0.022, SNOW)):
            low, top = [p.vert(q + up * lift) for q in ring], [p.vert(q + up * (lift + 0.022)) for q in ring]
            p.face(top, mat, rnd.random())
            p.face(list(reversed(low)), mat, 0.4)
            for k in range(5):
                p.face([low[k], low[(k + 1) % 5], top[(k + 1) % 5], top[k]], mat, rnd.random())


def _minerals(count):
    def setup():
        r, p = WS.start(f'minerals{count}', 961)
        rnd = random.Random(961)
        WN.drift(r, 0.9, 0.85, 961, 0.08)
        stone, crystal = WM.stone('w_bed', joints=False, much=0.6), _crystal()
        crystal['nodust'] = True
        for i in range(15):
            a, d, s = i * 2.4, 0.4 * math.sqrt((i + 0.6) / 15), rnd.uniform(0.075, 0.135)
            B.boulder(f'bed{i}', (s, s * 0.8, s * 0.75), (math.cos(a) * d, math.sin(a) * d * 0.92, s * 0.3 + 0.03), 40 + i, stone, r,
                      rot=(rnd.gauss(0, 0.35), rnd.gauss(0, 0.35), a), square=4.2, joints=0, rough=0.16, cuts=[((math.cos(i), math.sin(i), 0.7), 0.6)], subdiv=3)
        for i, (x, y, h, w, lean) in enumerate(SHARDS[:count]):
            S.cyl(f'shard{i}', w, h, (x, y, h * 0.42), crystal, r, verts=6, r2=w * 0.25, rot=(lean * 0.4, lean, i * 0.7))
        _plates(p, rnd, 13, 0.38, 0.52)
        TB.sink(r)
        _finish(p, r, 'patch_ice')
        return (0.0, 0.0, 0.25), 1.55
    return setup


def _ring(r):
    """Wet black earth round the mouth, steaming-warm, its rim running out under the snow in tongues."""
    q = R.Patch(2.7, 2.6, 963)
    d = np.hypot(q.x, q.y / 0.96) + 0.14 * q.slow + 0.06 * q.fine
    lumps, val = K.stones(q.gx, q.gy, 0.09, 96, 0.7)
    pool = K.step(-q.slow - 0.5 * q.fine, 0.35, 0.6)
    q.z = 0.012 + 0.3 * lumps * (1 - pool) * 0.3
    q.tone = np.clip(0.4 + 0.25 * q.fine + 0.3 * lumps * (4 + 4 * val) - 0.4 * pool, 0, 1)
    q.fade = 1 - K.step(d, 0.86, 1.08)
    q.mesh('thawed', _faded('w_thawed', WET, 0.35, 0.7), r)
    s = R.Patch(2.7, 2.6, 963)  # the snow's edge, undercut by the warmth
    s.z = 0.055 * K.step(d, 0.93, 1.02) * (1 - K.step(d, 1.04, 1.3))
    s.tone = 0.6 + 0.1 * s.fine - 0.5 * (1 - K.step(d, 0.95, 1.0))
    s.fade = K.step(d, 0.93, 0.97) * (1 - K.step(d, 1.1, 1.28)) * K.step(1 - np.maximum(np.abs(s.x) / s.x.max(), np.abs(s.y) / s.y.max()), 0.0, 0.1)
    s.mesh('snow_edge', _faded('w_edge', WN.TONES, 0.75, 0.3), r)


def _collar(r):
    """The vent's lip: dark clay welled up and baked, split by the heat."""
    q = R.Patch(2.1, 2.05, 922)
    d, a = np.hypot(q.x, q.y / 0.96), np.arctan2(q.y, q.x)
    lip = 0.5 + 0.045 * np.sin(3 * a + 1) + 0.03 * q.slow
    high = np.where(d < lip, K.step(d, lip - 0.1, lip), 1 - K.step(d, lip + 0.02, lip + 0.32 + 0.1 * q.slow))
    split, fine = 1 - K.step(q.crack, 0.004, 0.035), 1 - K.step(q.crack2, 0.0, 0.016)
    q.z = np.maximum(0, high * (0.14 + 0.12 * (q.big - 0.5) + 0.1 * q.lean - 0.075 * split - 0.03 * fine) + 0.02)
    q.tone = np.clip(0.42 + 0.3 * q.fine + 0.25 * (q.small - 0.5) - 0.45 * split - 0.2 * fine, 0, 1)
    q.fade = K.step(d, 0.385, 0.42) * K.step(high + 0.16 * q.fine, 0.05, 0.3)
    q.mesh('collar', _faded('w_clay', CLAY, 0.8), r)


def _vent():
    r, p = WS.start('vent', 962)
    rnd = random.Random(962)
    _ring(r)
    S.cyl('mouth', 0.48, 0.02, (0, 0, 0.016), SM.dark('w_vent_mouth'), r, verts=36, bevel=0.0)
    _collar(r)
    for _ in range(620):  # young grass where it is warm enough, straw further out
        a, d = rnd.uniform(0, 6.3), rnd.uniform(0.74, 1.05)
        if math.sin(a * 3 + 1) + math.sin(a * 5) < -0.2:
            continue
        at = (math.cos(a) * d, math.sin(a) * d * 0.95, 0.015)
        G.ribbon(p, G.path(at, G.way(p, a, 0.8, 0.7), rnd.uniform(0.05, 0.11), 0.7, 3), 0.006, GREEN if d < 0.93 else STRAW, 0.2, 0.9)
    for a, s in ((0.7, 0.09), (1.1, 0.06), (2.7, 0.08), (3.9, 0.11), (4.2, 0.06), (5.6, 0.07)):  # rotten lumps left of the snow
        F.blob(p, (math.cos(a) * 0.99, math.sin(a) * 0.94, 0.0), (s * 1.4, s, s * 0.35), SNOW, 0.5, subdiv=3, rough=0.12)
    B.rubble('vstone', [(math.cos(a) * d, math.sin(a) * d, s) for a, d, s in ((0.4, 0.76, 0.08), (1.9, 0.82, 0.06), (3.3, 0.74, 0.09), (4.3, 0.86, 0.06))], 60,
             SM.granite('w_wetstone', base=WM.STONE, lichen=0.1, joints=False), r)
    _finish(p, r, 'vent_ring')
    return (0.0, 0.0, 0.05), 2.75


def build():
    return {'root': S.root('resources'), 'hull': []}


SHEETS = [{'name': 'resources', 'q': 74, 'alpha_q': 70, 'items': [
    ('minerals_full', _minerals(8)), ('minerals_half', _minerals(5)), ('minerals_low', _minerals(2)), ('vent', _vent)]}]
