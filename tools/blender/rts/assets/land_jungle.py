"""Flat pieces of jungle ground (doc 243), `jungle/land`: moss hummocks, root mats, leaf drifts, swards of short grass, a
trodden clay patch, puddles. Drawn under everything that stands or walks; 64 px a cell, edges that run out."""
import math

import numpy as np
from mathutils import Vector

from assets import jungle_giants as G
from assets import terrain_mats as TM
from kit import fields as K
from kit import flora as F
from kit import flora_mats as FM
from kit import materials as M
from kit import rockform as R
from kit import shapes as S

SET = 'jungle'


def _faded(name, cols, rough, bump=0.6, scale=12.0):
    """A ground material by the patch's 'tone', melting out by its 'fade'."""
    t = M.Tree(name)
    col = t.ramp(TM.attr(t, 'tone'), 'Fac', cols)
    grain = t.ramp(t.noise(scale, 6.0, 0.65), 'Fac', [(0.3, (0.72, 0.72, 0.72, 1)), (0.7, (1.2, 1.2, 1.2, 1))])
    col = t.mix(col, 'Color', grain, 'Color', blend='MULTIPLY')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = rough
    b = t.node('ShaderNodeBump', Strength=bump, Distance=0.02)
    t.link(t.noise(scale * 2, 6.0, 0.7), 'Fac', b, 'Height')
    t.link(b, 'Normal', t.bsdf, 'Normal')
    t.mat['nodust'] = True
    return TM.see_through(TM.retarget(t.mat), attr='fade')


def _body(p, soft=0.45, wild=0.4):
    return K.step(1 - np.hypot(p.x / p.x.max(), p.y / p.y.max()) - wild * p.slow, 0.0, soft)


def _spots(p, n, w, h, wild=0.28):
    """Random points in a patch's ragged round."""
    out = []
    while len(out) < n:
        x, y = p.r.uniform(-1, 1), p.r.uniform(-1, 1)
        edge = 1 - wild * (0.5 + 0.5 * math.sin(3 * math.atan2(y, x) + n)) * p.r.random()
        if math.hypot(x, y) < edge:
            out.append(Vector((x * w / 2, y * h / 2, 0)))
    return out


def _moss(name, w, h, seed):
    def setup():
        r, p = G.start(name, seed)
        q = R.Patch(w, h, seed)
        body = _body(q)
        hump, val = K.stones(q.gx, q.gy, 0.45, 95, 0.75)
        q.z = 0.4 * hump * body
        q.tone = np.clip(0.35 + 1.1 * hump + 0.25 * q.fine + 0.2 * (val - 0.5), 0, 1)
        q.fade = K.step(body + 0.25 * q.fine, 0.2, 0.6) * 0.95
        q.mesh(name, _faded('moss_floor', [(0.0, (0.03, 0.042, 0.014, 1)), (0.5, (0.075, 0.115, 0.025, 1)), (1.0, (0.16, 0.2, 0.045, 1))], 0.85), r)
        for at in _spots(p, 26, w * 0.75, h * 0.75):
            F.cluster(p, at + Vector((0, 0, q.at(at.x, at.y))), (0.05, 0.05, 0.02), 6, 0.05, 0, p.r.uniform(0.3, 0.9))
        p.obj('clover', [FM.leaf('j_clover', FM.FERN)], r, clip=0.0)
        return (0, 0, 0), max(w, h) + 0.2
    return setup


def _roots(name, w, h, seed, arms):
    """A mat of roots crawling over the ground every which way, crossing and diving."""
    def setup():
        r, p = G.start(name, seed)
        for i in range(arms):
            a = p.r.uniform(0, 6.3)
            at = Vector((-math.cos(a) * w * 0.33 + p.r.uniform(-0.3, 0.3), -math.sin(a) * h * 0.33 + p.r.uniform(-0.3, 0.3), -0.03))
            pts, thick = [at], p.r.uniform(0.022, 0.05)
            for k in range(13):
                a += p.r.uniform(-0.32, 0.32)
                at = at + Vector((math.cos(a), math.sin(a) * 0.8, 0)) * w * 0.058
                pts.append(Vector((at.x, at.y, 0.018 * math.sin(k * 1.3 + i) - 0.014 * (k > 8) * (k - 8))))
            F.tube(p, pts, [thick * k for k in (0.4, 0.8, 1, 1, 0.97, 0.92, 0.86, 0.8, 0.72, 0.64, 0.55, 0.45, 0.35, 0.22)], 1, p.r.uniform(0.3, 0.7), sides=7, wobble=0.13)
            if i % 2 == 0:
                q = pts[6]
                F.tube(p, F.curve(q, q + Vector((math.cos(a + 1), math.sin(a + 1), 0)) * w * 0.2, (0, 0, 0.02), n=5, jitter=0.02, rnd=p.r), F.taper(6, thick * 0.5, 0.006), 1, 0.5, sides=5)
        for at in _spots(p, 60, w * 0.8, h * 0.8):
            F.leaf(p, at + Vector((0, 0, 0.015)), (p.r.uniform(-1, 1), p.r.uniform(-1, 1), 0.1), F.UP, 0.09, 0.024, 2, p.r.random(), droop=0.05, segs=2)
        p.obj(name, [FM.leaf('j_leaf', FM.BROAD), FM.bark('j_root', (0.12, 0.095, 0.07), moss=0.7), FM.leaf('j_litter', FM.LITTER, rough=0.7)], r, clip=0.0)
        return (0, 0, 0), max(w, h) + 0.3
    return setup


def _leaves(name, w, h, seed, n):
    def setup():
        r, p = G.start(name, seed)
        for at in _spots(p, n, w, h):
            near = 1 - math.hypot(at.x / w * 2, at.y / h * 2)
            F.leaf(p, at + Vector((0, 0, 0.012 + 0.05 * max(0, near) * p.r.random())), (p.r.uniform(-1, 1), p.r.uniform(-1, 1), p.r.uniform(-0.1, 0.2)), F.UP,
                   p.r.uniform(0.07, 0.14), 0.028, 0, p.r.random(), droop=0.08, fold=-0.1, segs=2, curl=0.15)
        p.obj(name, [FM.leaf('j_litter', FM.LITTER, rough=0.7, trans=0.05)], r, clip=0.0)
        return (0, 0, 0), max(w, h) + 0.2
    return setup


def _sward(name, w, h, seed, n, tones):
    """Short grass in tussocks, thinning to its edge."""
    def setup():
        r, p = G.start(name, seed)
        for at in _spots(p, n, w, h, 0.4):
            lush = 1 - 0.6 * math.hypot(at.x / w * 2, at.y / h * 2)
            rv = p.r.uniform(0.2, 0.9)
            for _ in range(int(3 + 12 * lush)):
                a = p.r.uniform(0, 6.3)
                F.leaf(p, at + Vector((math.cos(a), math.sin(a), 0)) * p.r.uniform(0, 0.06), (math.cos(a) * 0.7, math.sin(a) * 0.7, 1.0), F.UP, p.r.uniform(0.06, 0.15) * (0.6 + 0.6 * lush), 0.009,
                       0, min(1, max(0, rv + p.r.gauss(0, 0.1))), droop=0.4, segs=2, shape=F.lance)
        p.obj(name, [FM.leaf('j_sward', tones)], r, clip=0.0)
        return (0, 0, 0), max(w, h) + 0.2
    return setup


def _shore(q, seed):
    """How far inside a puddle a point lies (cells, below 0 outside): a few hollows run together, their edge ragged."""
    rnd = np.random.default_rng(seed)
    w, h = q.x.max(), q.y.max()
    turn, melt = rnd.uniform(0, 6.3), np.zeros(q.x.shape)
    for k in range(5):
        a = turn + k * 2.4
        far = 0.0 if k == 0 else rnd.uniform(0.3, 0.52)
        size = min(w, h) * (0.42 if k == 0 else rnd.uniform(0.2, 0.32))
        melt += np.exp(-(((q.x - math.cos(a) * far * w) ** 2 + (q.y - math.sin(a) * far * h) ** 2) / size ** 2) * 1.4)
    near = K.step(1 - np.hypot(q.x / w, q.y / h), 0.02, 0.3)  # nothing reaches the picture's edge
    return (melt - 0.42 + 0.07 * q.fine + 0.1 * q.slow) * near - 0.35 * (1 - near)


def _puddle(name, w, h, seed):
    """Standing water in wet mud: a wandering shore, the pale sky in patches on it, blades at the edge, a few leaves."""
    def setup():
        r, p = G.start(name, seed)
        q = R.Patch(w, h, seed)
        d = _shore(q, seed)
        q.z = 0.035 * K.step(d, -0.25, -0.05) * (1 - K.step(d, -0.04, 0.12)) + 0.012 * q.fine * K.step(d, -0.3, -0.1)
        q.tone = np.clip(0.55 + 0.45 * q.fine - 0.45 * K.step(d, -0.2, 0.05), 0, 1)
        q.fade = K.step(d + 0.1 * q.fine, -0.34, 0.02) * 0.9
        q.mesh(name, _faded('mud_rim', [(0.0, (0.036, 0.026, 0.017, 1)), (1.0, (0.1, 0.072, 0.047, 1))], 0.45, 0.4), r)
        s = R.Patch(w, h, seed)
        s.z = np.full(s.x.shape, 0.006)
        s.fade = K.step(d, 0.0, 0.09) * 0.92
        sky = K.step(K.noise(q.gx, q.gy * 2.2, (0.5, 1.1), 37 + seed) + 0.35 * (q.y - q.x) / h, -0.2, 0.75)
        s.tone = np.clip(0.3 + 0.65 * sky * K.step(d, 0.0, 0.2), 0, 1)
        water = _faded('still', [(0.0, (0.03, 0.03, 0.019, 1)), (0.5, (0.062, 0.068, 0.05, 1)), (1.0, (0.15, 0.17, 0.15, 1))], 0.12, 0.02, 2.0)
        s.mesh('water', water, r)
        rim = np.argwhere((d > -0.16) & (d < -0.03))
        for i in p.r.sample(range(len(rim)), min(len(rim), int(9 * w))):
            at = Vector((q.x[tuple(rim[i])], q.y[tuple(rim[i])], 0))
            for _ in range(p.r.randint(3, 8)):
                a = p.r.uniform(0, 6.3)
                F.leaf(p, at + Vector((math.cos(a), math.sin(a), 0)) * 0.03, (math.cos(a) * 0.6, math.sin(a) * 0.6, 1.0), F.UP,
                       p.r.uniform(0.08, 0.2), 0.01, 1, p.r.uniform(0.2, 0.9), droop=0.4, segs=2, shape=F.lance)
        for at in _spots(p, 9, w * 0.6, h * 0.6):
            F.leaf(p, at + Vector((0, 0, 0.018)), (p.r.uniform(-1, 1), p.r.uniform(-1, 1), 0), F.UP, 0.08, 0.026, 0, p.r.random(), droop=0, segs=2)
        p.obj('float', [FM.leaf('j_litter', FM.LITTER, rough=0.6), FM.leaf('j_sward', FM.FERN)], r, clip=0.0)
        return (0, 0, 0), max(w, h) + 0.2
    return setup


def _clay(name, w, h, seed):
    def setup():
        r, _p = G.start(name, seed)
        q = R.Patch(w, h, seed)
        body = _body(q)
        peb, val = K.stones(q.gx, q.gy, 0.1, 97, 0.35)
        q.z = (0.02 + 0.02 * q.slow + 0.5 * peb) * body
        q.tone = np.clip(0.45 + 0.4 * q.slow + 0.25 * q.fine + 0.4 * (peb > 0.01) * val, 0, 1)
        q.fade = K.step(body + 0.22 * q.fine + 0.2 * q.slow, 0.1, 0.95) * 0.85
        q.mesh(name, _faded('clay', [(0.0, (0.058, 0.036, 0.023, 1)), (0.6, (0.1, 0.064, 0.041, 1)), (1.0, (0.16, 0.115, 0.078, 1))], 0.7), r)
        return (0, 0, 0), max(w, h) + 0.2
    return setup


def build():
    return {'root': S.root('land'), 'hull': []}


ITEMS = [('moss_a', _moss('moss_a', 4.2, 3.2, 671)), ('moss_b', _moss('moss_b', 2.8, 2.4, 672)), ('roots_a', _roots('roots_a', 4.0, 3.0, 673, 19)),
         ('roots_b', _roots('roots_b', 2.8, 2.2, 674, 11)), ('leaves_a', _leaves('leaves_a', 3.8, 2.8, 675, 1500)), ('leaves_b', _leaves('leaves_b', 2.4, 1.8, 676, 600)),
         ('sward_a', _sward('sward_a', 4.2, 3.2, 677, 520, FM.REED)), ('sward_b', _sward('sward_b', 3.0, 2.4, 678, 330, FM.FERN)),
         ('puddle_a', _puddle('puddle_a', 3.0, 2.2, 679)), ('puddle_b', _puddle('puddle_b', 2.0, 1.6, 680)),
         ('puddle_c', _puddle('puddle_c', 4.0, 2.4, 684)), ('puddle_d', _puddle('puddle_d', 2.6, 1.6, 687)), ('clay_a', _clay('clay_a', 4.2, 3.2, 681))]
SHEETS = [{'name': 'land', 'items': ITEMS, 'px': 64, 'q': 80, 'alpha_q': 70, 'grow': 0.0, 'east': 0.0}]
