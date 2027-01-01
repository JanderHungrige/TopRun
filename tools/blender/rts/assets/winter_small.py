"""The winter's small growth and litter (doc 273): stalks and seed heads over the snow, berries, heather, bushes cased in ice,
young cones of spruce, stones, a beast's bones, and what a fire leaves. Used by plants_winter.py."""
import math

from mathutils import Vector

from assets import steppe_left as SL
from assets import steppe_trees as ST
from assets import winter_snow as WN
from assets import winter_spruce as WS
from assets import winter_trees as WT
from kit import boulder as B
from kit import flora as F
from kit import flora_mats as FM
from kit import meadow as G
from kit import steppe_mats as SM
from kit import timber as TB
from kit import winter_mats as WM

BLADE, HEAD, LEAF, LOAD = 0, 1, 2, 3
SOOT = [(0.0, (0.01, 0.01, 0.01, 1)), (0.55, (0.03, 0.027, 0.024, 1)), (1.0, (0.1, 0.096, 0.092, 1))]


def crate(t, at, size, turn):
    """A wooden crate, its lid gone."""
    c, s, h = math.cos(turn), math.sin(turn), size / 2
    for k in range(4):
        a = turn + k * math.pi / 2
        o = Vector(at) + Vector((math.cos(a) * h, math.sin(a) * h, 0))
        side = Vector((-math.sin(a), math.cos(a), 0))
        for z in range(3):
            t.plank(o - side * h + Vector((0, 0, size * (0.16 + 0.3 * z))), o + side * h + Vector((0, 0, size * (0.16 + 0.3 * z))), size * 0.27, 0.014,
                    up=(math.cos(a), math.sin(a), 0), segs=2)
    return c, s


def _item(name, seed, build, head=WM.STRAW, leaf=WM.NEEDLES, drift=0.0, frame=((0.15, 0.0, 0.08), 1.0), bark=None):
    def setup():
        r, p = WS.start(name, seed)
        if drift:
            WN.drift(r, drift, drift * 0.85, seed, 0.05, soft=0.4)
        build(p, r)
        p.obj(name, [FM.leaf('w_straw', WM.STRAW, rough=0.7, trans=0.2, mottle=0.06), bark or FM.leaf(f'{name}_head', head, rough=0.6, trans=0.1, mottle=0.05),
                     FM.leaf(f'{name}_leaf', leaf, rough=0.6, trans=0.1, mottle=0.05), WM.snow('w_load')], r, clip=0.0)
        return frame
    return setup


def _flakes(p, spots):
    for x, y, z, s in spots:
        F.blob(p, (x, y, z), (s, s * 0.8, s * 0.32), LOAD, 0.5, subdiv=2, rough=0.12)


def tuft_a(p, _r):
    """Yellow grass standing through the snow, bent east."""
    G.blades(p, 120, 0.13, 0.27, spread=0.7, bend=0.9, lo=0.3, hi=0.95)
    _flakes(p, [(0.02, 0.0, 0.03, 0.1)])


def tuft_b(p, _r):
    """Dry umbels, a cap of snow on each."""
    for k in range(6):
        a, at = k * 2.4, Vector((math.cos(k * 2.4) * 0.04 * k ** 0.6, math.sin(k * 2.4) * 0.035 * k ** 0.6, 0))
        pts = G.path(at, Vector((math.cos(a) * 0.25 + 0.1, math.sin(a) * 0.25, 1)).normalized(), p.r.uniform(0.25, 0.4), 0.12, 5)
        F.tube(p, pts, F.taper(len(pts), 0.007, 0.004), BLADE, 0.35, sides=4)
        G.umbel(p, pts[-1], Vector((0.05, 0, 1)).normalized(), 0.06, 11, 0.5, mat=HEAD)
        _flakes(p, [(*(Vector(pts[-1]) + Vector((0, 0, 0.045))), 0.05)])
    G.blades(p, 45, 0.14, 0.12, lo=0.25, hi=0.8)


def tuft_c(p, _r):
    """A few reeds, one broken."""
    for pts in G.stalks(p, 16, 0.15, 0.36, spread=0.4, bend=0.35):
        G.spike(p, pts, 0.07, 0.01, 0.6, mat=HEAD)
    G.blades(p, 50, 0.16, 0.16, lo=0.2, hi=0.8)


def heather(p, _r):
    """A low cushion of heather half under the snow."""
    for _ in range(150):
        a, d = p.r.uniform(0, 6.3), 0.2 * math.sqrt(p.r.random())
        at = Vector((math.cos(a) * d * 1.2, math.sin(a) * d, 0))
        pts = G.path(at, Vector((math.cos(a) * 0.5, math.sin(a) * 0.5, 1)).normalized(), p.r.uniform(0.07, 0.15), 0.3, 4)
        for k in range(1, 5):
            for _j in range(3):
                F.leaf(p, pts[min(k, len(pts) - 1)], (p.r.gauss(0, 1), p.r.gauss(0, 1), 0.6), F.UP, 0.026, 0.007, HEAD if k > 2 else LEAF, p.r.uniform(0.3, 1), segs=2)
    _flakes(p, [(-0.08, 0.05, 0.09, 0.09), (0.12, -0.04, 0.08, 0.08), (0.02, 0.1, 0.11, 0.06)])


def berry(n, size):
    """A bush of red berries, its leaves gone, snow on the forks."""
    def build(p, _r):
        tips = []
        for k in range(n):
            a = k * 2.4
            ST.branch(p, (math.cos(a) * 0.02, math.sin(a) * 0.02, 0), (math.cos(a) * 0.55, math.sin(a) * 0.55, 1), size * p.r.uniform(0.7, 1), 0.011, 2, Vector((0, 0, -0.03)),
                      (2, 3), 0.6, tips, mat=BLADE)
        for q, _d in tips:
            for _ in range(3):
                F.blob(p, q + Vector((p.r.gauss(0, 0.018), p.r.gauss(0, 0.018), -0.015 * p.r.random())), (0.013,) * 3, HEAD, p.r.random(), subdiv=1, rough=0.05)
            if p.r.random() < 0.3:
                _flakes(p, [(q.x, q.y, q.z + 0.012, 0.03)])
    return build


def icebush(n, size, wild):
    """A bush cased in rime, every twig white."""
    def build(p, _r):
        tips = []
        for k in range(n):
            a = k * 2.4
            ST.branch(p, (math.cos(a) * 0.03, math.sin(a) * 0.03, 0), (math.cos(a) * 0.6, math.sin(a) * 0.6, 1), size * p.r.uniform(0.7, 1.1), 0.013, 2, Vector((0.05, 0, 0)),
                      (2, 3), wild, tips, mat=HEAD)
        WT._rime(p, tips, 8, 0.075, 0.6)
    return build


def cone(p, r):
    """One small spruce, a hat of snow on it."""
    trunk = WS._spire(p, 0.5, (0.02, 0), 0.02)
    WS.crown(p, trunk, 0.1, 0.24, 4, 1.0, thick=0.04)
    WS._tip(p, trunk[-1])


def _cone():
    r, p = WS.start('cone_a', 1069)
    cone(p, r)
    WS.well(r, 0.2, 69, 0.05)
    WS.finish(p, r, 'cone_a')
    return (0.1, 0, 0.2), 1.3


def _rocks(name, seed, blocks):
    def setup():
        r, p = WS.start(name, seed)
        rock = WM.stone('w_stone')
        WN.drift(r, 0.5, 0.4, seed, 0.05, soft=0.4)
        for i, (size, loc, turn) in enumerate(blocks):
            B.boulder(f'{name}{i}', size, loc, seed + i, rock, r, rot=(0.08, 0.1, turn), square=4.2, joints=2, rough=0.14, subdiv=4)
        G.blades(p, 30, 0.24, 0.12, lo=0.3, hi=0.9)
        TB.sink(r)
        p.obj(name, [FM.leaf('w_straw', WM.STRAW, rough=0.7, trans=0.2)], r, clip=0.0)
        return (0.05, 0, 0.1), 1.25
    return setup


def _burnt(name, seed, stems, tall, flakes):
    """What a fire leaves of young spruce: black poles and ribs of boughs on soot and wet ground."""
    def setup():
        r, p = WS.start(name, seed)
        WN.drift(r, 0.3, 0.22, seed, 0.0, 0.92, 0.0, 0.6, SOOT, 0.26)
        for k in range(stems):
            a = k * 2.4 + seed
            at = Vector((math.cos(a) * 0.1 * k ** 0.6, math.sin(a) * 0.09 * k ** 0.6, -0.01))
            top = at + Vector((p.r.gauss(0, 0.05), p.r.gauss(0, 0.05), tall * p.r.uniform(0.5, 1.1)))
            trunk = F.curve(at, top, n=6, jitter=0.008, rnd=p.r)
            F.tube(p, trunk, F.taper(7, 0.026, 0.009), 0, 0.4, sides=6, wobble=0.14, tip_rv=1.0)
            for i in range(int(20 * tall)):
                q, b = F._along(trunk, p.r.uniform(0.2, 0.95)), p.r.uniform(0, 6.3)
                F.tube(p, [q, q + Vector((math.cos(b), math.sin(b), p.r.uniform(-0.3, 0.1))) * p.r.uniform(0.05, 0.16)], [0.006, 0.002], 0, 0.7, sides=3, cap=False, tip_rv=1.0)
        for _ in range(flakes):
            a, d = p.r.uniform(0, 6.3), 0.4 * math.sqrt(p.r.random())
            F.leaf(p, (math.cos(a) * d, math.sin(a) * d * 0.85, 0.008), (p.r.gauss(0, 1), p.r.gauss(0, 1), 0.1), F.UP, 0.035, 0.01, 1, p.r.random(), droop=0, segs=2)
        p.obj(name, [FM.char('w_char'), SM.grass('w_ash', SM.ASH, trans=0.0)], r, clip=0.0)
        return (0.1, 0.0, tall * 0.4), 1.35 + tall * 0.4
    return setup


ITEMS = [
    ('tuft_a', _item('tuft_a', 1061, tuft_a)), ('tuft_b', _item('tuft_b', 1062, tuft_b)), ('tuft_c', _item('tuft_c', 1063, tuft_c)),
    ('heather_a', _item('heather_a', 1064, heather, WM.HEATHER)), ('berry_a', _item('berry_a', 1065, berry(6, 0.26), WM.BERRY, frame=((0.15, 0, 0.14), 1.2))),
    ('berry_b', _item('berry_b', 1066, berry(4, 0.19), WM.BERRY)), ('icebush_a', _item('icebush_a', 1067, icebush(8, 0.36, 0.5), WM.RIME, WM.RIME, 0.4, ((0.2, 0, 0.25), 1.6))),
    ('icebush_b', _item('icebush_b', 1068, icebush(6, 0.28, 0.75), WM.RIME, WM.RIME, 0.35, ((0.2, 0, 0.2), 1.4))), ('cone_a', _cone),
    ('rock_a', _rocks('rock_a', 1070, [((0.24, 0.18, 0.13), (-0.04, 0.02, 0.07), 0.4), ((0.1, 0.09, 0.07), (0.27, -0.09, 0.04), 1.2)])),
    ('rock_b', _rocks('rock_b', 1085, [((0.15, 0.2, 0.19), (0, 0.03, 0.1), 0.9), ((0.17, 0.1, 0.05), (-0.16, -0.14, 0.03), 0.2)])),
    *[i for i in SL.ITEMS if i[0] == 'bones_a'],
    ('ash_a', _burnt('ash_a', 1086, 1, 0.55, 220)), ('ash_b', _burnt('ash_b', 1087, 3, 0.16, 420)),
    ('stumps_a', _burnt('stumps_a', 1088, 3, 0.62, 180)), ('stumps_b', _burnt('stumps_b', 1089, 2, 0.8, 140))]
