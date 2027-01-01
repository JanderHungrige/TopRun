"""The winter's other trees (doc 273): pines with flat crowns and bare red-brown trunks, birches with every twig in rime, bare
larches that kept a few golden needles, snags and stumps. Built from the steppe's branches (steppe_trees.branch)."""
import math

from mathutils import Vector

from assets import steppe_trees as ST
from assets import winter_spruce as WS
from kit import flora as F
from kit import flora_mats as FM
from kit import meadow as G
from kit import steppe_mats as SM
from kit import winter_mats as WM

WOOD, LOAD, RIME, LEAF = 0, 1, 2, 3


def _finish(p, r, name, wood, rime=WM.RIME, leaf=WM.PINE):
    p.obj(name, [wood, WM.snow('w_load'), FM.leaf('w_rime', rime, rough=0.6, trans=0.1, mottle=0.03), FM.leaf(f'w_{name[:4]}_leaf', leaf, rough=0.7, trans=0.1)],
          r, clip=0.0)


def _rime(p, tips, n=7, size=0.055, tone=0.6):
    """Fine frosted twigs bristling from each tip of a branch."""
    for q, d in tips:
        for _ in range(n):
            a = Vector((p.r.gauss(0, 0.55), p.r.gauss(0, 0.55), p.r.gauss(0.05, 0.5)))
            way = (Vector(d).normalized() + a).normalized()
            G.ribbon(p, G.path(Vector(q) - Vector(d).normalized() * 0.06 * p.r.random(), way, size * p.r.uniform(0.7, 1.5), 0.25, 3), 0.005, RIME, tone - 0.25, min(1, tone + 0.3))


def _laden(p, pts, every=0.09, thick=0.018, wide=0.02):
    """A line of snow along a branch's upper side."""
    ln = sum((b - a).length for a, b in zip(pts, pts[1:]))
    n = max(1, int(ln / every))
    for i in range(n):
        q = F._along(pts, (i + 0.5) / n)
        d = F._along(pts, min(1, (i + 1) / n)) - F._along(pts, i / n)
        if d.length < 1e-4 or abs(d.normalized().z) > 0.75 or p.r.random() < 0.25:
            continue
        a = math.atan2(d.y, d.x)
        for v in F.blob(p, (0, 0, 0), (d.length * 0.62, wide, thick), LOAD, 0.5, subdiv=1, rough=0.12):
            x, y, z = v.co
            v.co = Vector((x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a), z + x * d.z / d.length)) + q + Vector((0, 0, thick * 0.8))


def _branches(p, trunk, n, low, length, rise, r0, kids, wild, pull=Vector((0, 0, 0.02)), high=0.96, thin=0.55):
    """Boughs up a trunk, shorter toward the top; returns their tips (point, way)."""
    tips = []
    for i in range(n):
        t = low + (high - low) * (i / max(1, n - 1))
        a = i * 2.4 + p.r.uniform(-0.3, 0.3)
        ln = length * (1 - thin * ((t - low) / (1 - low))) * p.r.uniform(0.75, 1.2)
        d = Vector((math.cos(a), math.sin(a), rise * p.r.uniform(0.6, 1.3))).normalized()
        out = []
        ST.branch(p, F._along(trunk, t), d, ln, r0 * (1.1 - 0.7 * t), 2, pull, kids, wild, out)
        tips += out
    return tips


def _pine(name, seed, height, spread, pads, lean, low=0.62):
    """A pine: a long bare trunk, its bark red-brown above, needles in flat pads with the snow lying on them."""
    def setup():
        r, p = WS.start(name, seed)
        trunk = F.curve((0, 0, -0.03), (*lean, height), (-lean[1] * 0.5, lean[0] * 0.5, 0), n=11, jitter=0.02, rnd=p.r)
        F.tube(p, trunk, F.taper(12, 0.095, 0.03, 0.9), WOOD, 0.5, sides=10, wobble=0.08)
        for i in range(pads):
            t = low + (1 - low) * (i + 0.5) / pads
            a = i * 2.4 + seed
            reach = spread * (1.15 - 0.75 * (t - low) / (1 - low)) * p.r.uniform(0.75, 1.15)
            base = F._along(trunk, t)
            at = base + Vector((math.cos(a) * reach, math.sin(a) * reach, 0.1 + 0.12 * p.r.random()))
            F.tube(p, F.curve(base, at, (0, 0, -0.05), n=5, jitter=0.012, rnd=p.r), F.taper(6, 0.03, 0.01), WOOD, 0.6, sides=5)
            _pad(p, at, spread * p.r.uniform(0.42, 0.6))
        _pad(p, trunk[-1] + Vector((0, 0, 0.03)), spread * 0.5)
        for i in range(5):  # dead stubs on the bare trunk
            q, a = F._along(trunk, 0.25 + 0.08 * i), i * 2.4
            F.tube(p, [q, q + Vector((math.cos(a) * 0.13, math.sin(a) * 0.13, 0.02))], [0.012, 0.004], WOOD, 0.9, sides=4)
        WS.well(r, 0.34, seed)
        _finish(p, r, name, WM.bark('w_pine', (0.17, 0.085, 0.05), 0.2))
        return (0.45, 0, height * 0.44), height * 1.1 + 1.2
    return setup


def _pad(p, at, size):
    """A flat cushion of needle tufts, snow on its top."""
    for _ in range(int(120 * size / 0.3)):
        a, d = p.r.uniform(0, 6.3), size * math.sqrt(p.r.random())
        q = at + Vector((math.cos(a) * d, math.sin(a) * d * 0.9, p.r.uniform(-0.04, 0.05) + 0.07 * (1 - (d / size) ** 2)))
        for _k in range(7):
            b = p.r.uniform(0, 6.3)
            F.leaf(p, q, (math.cos(b), math.sin(b), p.r.uniform(-0.25, 0.8)), F.UP, 0.085, 0.0095, LEAF, min(1, max(0, 0.45 + p.r.gauss(0, 0.18))), droop=0.1, segs=1,
                   shape=lambda u: 1 - 0.7 * u)
    for _ in range(int(26 * size / 0.3)):
        a, d = p.r.uniform(0, 6.3), size * 0.82 * math.sqrt(p.r.random())
        s = p.r.uniform(0.045, 0.1)
        F.blob(p, at + Vector((math.cos(a) * d, math.sin(a) * d * 0.9, 0.055 + 0.075 * (1 - (d / size) ** 2))), (s, s * p.r.uniform(0.6, 0.9), 0.022), LOAD, 0.5, subdiv=2, rough=0.14)


def _birch(name, seed, stems):
    """A birch in rime: white trunks (x, y, height, lean x, lean y), a fountain of fine frosted twigs hanging from them."""
    def setup():
        r, p = WS.start(name, seed)
        for x, y, h, lx, ly in stems:
            trunk = F.curve((x, y, -0.03), (x + lx, y + ly, h), (-lx * 0.3, -ly * 0.3, 0), n=10, jitter=0.014, rnd=p.r)
            F.tube(p, trunk, F.taper(11, 0.055 + 0.008 * h, 0.01), WOOD, 0.5, sides=9, wobble=0.05)
            tips = _branches(p, trunk, 14, 0.3, 0.62 * h / 2.6, 1.1, 0.022, (2, 3), 0.4, Vector((0, 0, -0.05)))
            _rime(p, tips, 12, 0.13, 0.62)
            for q, d in tips[::2]:  # the longest twigs hang
                G.ribbon(p, G.path(q, Vector((d[0] * 0.4, d[1] * 0.4, -0.8)).normalized(), p.r.uniform(0.15, 0.34), 0.4, 4), 0.0055, RIME, 0.35, 0.9)
        WS.well(r, 0.36, seed)
        _finish(p, r, name, SM.birch())
        tall = max(s[2] for s in stems)
        return (0.4, 0, tall * 0.45), tall * 1.12 + 0.9
    return setup


def _larch(name, seed, height, reach, kept):
    """A larch in winter: a straight trunk, level boughs, snow on them; `kept` of its golden needles."""
    def setup():
        r, p = WS.start(name, seed)
        trunk = F.curve((0, 0, -0.03), (0.05, 0.02, height), n=10, jitter=0.012, rnd=p.r)
        F.tube(p, trunk, F.taper(11, 0.085, 0.008, 0.9), WOOD, 0.45, sides=9, wobble=0.08)
        for i in range(34):
            t = 0.16 + 0.8 * i / 33
            a, ln = i * 2.4 + p.r.uniform(-0.2, 0.2), reach * (1.08 - 0.95 * t) * p.r.uniform(0.8, 1.2)
            base = F._along(trunk, t)
            tip = base + Vector((math.cos(a) * ln, math.sin(a) * ln, 0.1 * ln))
            pts = F.curve(base, tip, (0, 0, -0.13 * ln), n=6, jitter=0.01, rnd=p.r)
            F.tube(p, pts, F.taper(7, 0.018, 0.004), WOOD, 0.55, sides=4, cap=False)
            _laden(p, pts, 0.1, 0.016, 0.024)
            side = Vector((-math.sin(a), math.cos(a), 0))
            for k in range(max(3, int(ln * 20))):
                q = F._along(pts, 0.2 + 0.8 * p.r.random())
                s = p.r.choice((-1, 1))
                twig = q + side * s * p.r.uniform(0.05, 0.15) * (0.6 + ln) + Vector((0, 0, p.r.uniform(-0.1, 0.02)))
                F.tube(p, [q, twig], [0.005, 0.0025], WOOD, 0.7, sides=3, cap=False)
                if p.r.random() < kept:
                    for _ in range(16):
                        F.leaf(p, q.lerp(twig, p.r.random()), (p.r.gauss(0, 1), p.r.gauss(0, 1), p.r.gauss(-0.2, 0.7)), F.UP, 0.062, 0.012, LEAF, p.r.uniform(0.25, 1.0), segs=2)
                else:
                    _rime(p, [(twig, twig - q)], 3, 0.045, 0.45)
        WS.well(r, 0.36, seed)
        _finish(p, r, name, WM.bark('w_larch', (0.12, 0.09, 0.07), 0.45), leaf=WM.LARCH)
        return (0.4, 0, height * 0.45), height * 1.1 + 0.8
    return setup


def _snag(name, seed, height, arms, lean):
    """A dead tree the frost has split, grey, snow in its forks."""
    def setup():
        r, p = WS.start(name, seed)
        trunk = F.curve((0, 0, -0.03), (*lean, height), (0.05, -0.04, 0), n=8, jitter=0.03, rnd=p.r)
        F.tube(p, trunk, F.taper(9, 0.11, 0.045), WOOD, 0.4, sides=10, wobble=0.14, tip_rv=1.0)
        for k in range(5):
            a = k * 1.26
            F.tube(p, [trunk[-1], trunk[-1] + Vector((math.cos(a) * 0.03, math.sin(a) * 0.03, 0.1 + 0.05 * (k % 3)))], [0.02, 0.003], WOOD, 0.95, sides=4)
        tips = _branches(p, trunk, arms, 0.35, 0.62, 0.7, 0.032, (1, 2), 0.55, high=0.88, thin=0.3)
        _rime(p, tips, 4, 0.05, 0.4)
        for k in range(6):
            q = F._along(trunk, 0.3 + 0.1 * k)
            F.blob(p, q + Vector((-0.06, 0.02, 0)), (0.03, 0.05, 0.05), LOAD, 0.5, subdiv=2, rough=0.14)
        F.blob(p, trunk[-1], (0.045, 0.045, 0.022), LOAD, 0.5, subdiv=2, rough=0.1)
        WS.well(r, 0.36, seed)
        _finish(p, r, name, FM.bark('w_dead', (0.19, 0.18, 0.17), lichen=0.3, moss=0.0))
        return (0.35, 0, height * 0.5), height * 1.25 + 0.8
    return setup


def _stump(name, seed, stubs):
    """Sawn stumps with caps of snow: (x, y, radius, height)."""
    def setup():
        r, p = WS.start(name, seed)
        for x, y, rad, h in stubs:
            F.tube(p, [(x, y, -0.03), (x, y, h * 0.4), (x, y, h)], [rad * 1.35, rad * 1.05, rad], WOOD, 0.4, sides=12, wobble=0.07, tip_rv=1.0)
            for k in range(6):
                a = k * 1.05 + x
                F.tube(p, [(x + math.cos(a) * rad * 0.9, y + math.sin(a) * rad * 0.9, h * 0.25), (x + math.cos(a) * rad * 2.1, y + math.sin(a) * rad * 2.0, -0.02)], [rad * 0.35, rad * 0.14], WOOD, 0.3, sides=5)
            F.blob(p, (x + rad * 0.08, y, h + 0.018), (rad * 1.02, rad * 0.98, 0.055), LOAD, 0.5, subdiv=3, rough=0.04)
        WS.well(r, 0.16 + max(abs(s[0]) for s in stubs), seed)
        _finish(p, r, name, FM.bark('w_stump', (0.14, 0.11, 0.085), lichen=0.3, moss=0.0))
        return (0.1, 0, 0.1), 1.5
    return setup


ITEMS = [
    ('pine_a', _pine('pine_a', 1041, 2.9, 0.62, 9, (0.12, 0.05))), ('pine_b', _pine('pine_b', 1042, 2.4, 0.72, 8, (-0.3, 0.1), 0.52)),
    ('pine_c', _pine('pine_c', 1043, 3.3, 0.55, 10, (0.05, -0.1), 0.66)),
    ('birch_a', _birch('birch_a', 1044, [(0, 0, 2.7, 0.15, 0.05)])), ('birch_b', _birch('birch_b', 1045, [(-0.08, 0.03, 2.5, -0.3, 0.1), (0.1, -0.04, 2.2, 0.34, -0.05)])),
    ('birch_c', _birch('birch_c', 1046, [(0, 0, 1.9, 0.1, -0.08), (0.16, 0.09, 1.5, 0.3, 0.12), (-0.14, 0.06, 1.6, -0.28, 0.1)])),
    ('larch_a', _larch('larch_a', 1047, 3.0, 0.85, 0.12)), ('larch_b', _larch('larch_b', 1048, 2.4, 0.8, 0.55)),
    ('snag_a', _snag('snag_a', 1049, 1.5, 5, (0.16, 0.05))), ('snag_b', _snag('snag_b', 1050, 1.05, 3, (-0.2, 0.04))),
    ('stump_a', _stump('stump_a', 1051, [(0, 0, 0.13, 0.2)])), ('stump_b', _stump('stump_b', 1052, [(-0.16, 0.06, 0.11, 0.15), (0.2, -0.08, 0.09, 0.26)]))]
