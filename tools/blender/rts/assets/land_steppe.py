"""Flat pieces of steppe ground (doc 266), `steppe/land`: bare black earth, old plough lines, mown stubble, grass the wind has
laid flat, gravel, a dried-out pan, a farm track. Drawn under everything that stands or walks; 64 px a cell, edges
that run out into the turf."""
import math

import numpy as np
from mathutils import Vector

from assets import steppe_grass as SG
from assets.land_jungle import _body, _faded, _spots
from kit import fields as K
from kit import meadow as G
from kit import rockform as R
from kit import shapes as S
from kit import steppe_mats as SM

SET = 'steppe'
EARTH = [(0.0, (0.03, 0.023, 0.016, 1)), (0.4, (0.075, 0.058, 0.039, 1)), (0.7, (0.135, 0.108, 0.072, 1)), (1.0, (0.25, 0.21, 0.135, 1))]
GRAVEL = [(0.0, (0.05, 0.04, 0.028, 1)), (0.35, (0.115, 0.093, 0.062, 1)), (0.55, (0.165, 0.15, 0.12, 1)), (0.8, (0.25, 0.235, 0.2, 1)),
          (1.0, (0.36, 0.345, 0.295, 1))]
PAN = [(0.0, (0.06, 0.047, 0.033, 1)), (0.4, (0.135, 0.11, 0.076, 1)), (0.75, (0.235, 0.2, 0.14, 1)), (1.0, (0.32, 0.28, 0.2, 1))]


def _edge(q, soft=0.8, wild=0.6, rag=0.55):
    """The piece's fade: a ragged round, torn at its rim so it melts into the turf in tongues and islands, and nowhere
    quite closed: the turf shows through."""
    thin = 0.62 + 0.38 * K.step(q.fine + 0.6 * q.slow, -0.5, 0.35)
    near = thin * K.step(1 - np.maximum(np.abs(q.x) / q.x.max(), np.abs(q.y) / q.y.max()), 0.02, 0.16)
    return K.step(_body(q, 0.8, wild) + rag * q.fine + 0.3 * q.slow, 0.12, 0.12 + soft) * near


def _tuft(p, at, n, length, spread=0.9, mat=G.BLADE, lo=0.25, hi=0.9, reach=0.045):
    for _ in range(n):
        a, d = p.r.uniform(0, 6.3), reach * math.sqrt(p.r.random())
        q = Vector(at) + Vector((math.cos(a) * d, math.sin(a) * d, 0))
        G.ribbon(p, G.path(q, G.way(p, a, 0.8, spread), length * p.r.uniform(0.6, 1.2), 0.8, 3), 0.0065, mat, lo, hi)


def _rim(p, q, n, length, least=0.1, most=0.8):
    """Tussocks where the piece thins out: grass coming back over it."""
    at = np.argwhere((q.fade > least) & (q.fade < most))
    for i in p.r.sample(range(len(at)), min(len(at), n)):
        k = tuple(at[i])
        _tuft(p, (q.x[k], q.y[k], q.z[k]), p.r.randint(5, 13), length)


def _piece(name, w, h, seed, shape, tones, rough=0.95, rim=170, length=0.085, bump=0.8, blade=SM.TALL):
    """A flat piece: `shape`(patch) sets its height, tone and fade; grass creeps in from its rim."""
    def setup():
        r, p = SG.start(name, seed)
        q = R.Patch(w, h, seed)
        shape(q)
        q.tone, q.z = np.clip(q.tone, 0, 1), np.maximum(q.z, 0)  # below the ground it would shade black
        q.mesh(name, _faded('s_' + name, tones, rough, bump), r)
        _rim(p, q, rim, length)
        SG.done(p, r, name + '_grass', blade=blade)
        return (0, 0, 0), max(w, h) + 0.2
    return setup


def _earth(clod):
    def shape(q):
        lumps, val = K.stones(q.gx, q.gy, clod, 93, 0.85)
        crumbs, _v = K.stones(q.gx, q.gy, clod * 0.45, 94, 0.8)
        q.fade = _edge(q) * 0.94
        q.z = (0.35 * lumps * clod * 2 + 0.12 * crumbs * clod + 0.018 * q.slow) * q.fade
        q.tone = 0.34 + 0.25 * q.slow + 0.4 * q.fine + 0.75 * lumps * (0.3 + 0.7 * val) + 0.3 * crumbs
    return shape


def _furrows(turn, pitch):
    """Plough lines of twenty years ago, slumped, broken off here and there."""
    def shape(q):
        c, s = math.cos(turn), math.sin(turn)
        across = -q.x * s + q.y * c + 0.05 * q.slow
        wave = 0.5 + 0.5 * np.cos(across * 2 * math.pi / pitch)
        clods, val = K.stones(q.gx, q.gy, 0.11, 92, 0.8)
        worn = K.step(q.slow, -0.75, 0.1)
        q.z = 0.075 * wave * worn + 0.3 * clods * 0.12
        q.tone = 0.2 + 0.5 * wave * worn + 0.22 * q.fine + 0.35 * clods * val
        q.fade = _edge(q, 0.7) * (0.62 + 0.38 * (1 - wave))
    return shape


def _gravel(q):
    big, val = K.stones(q.gx, q.gy, 0.1, 90, 0.5)
    small, val2 = K.stones(q.gx, q.gy, 0.05, 91, 0.8)
    q.fade = _edge(q, 0.9) * 0.95
    q.z = np.maximum(big * 0.06, small * 0.03) * q.fade
    on = np.maximum((big > 0.02) * (0.5 + 0.5 * val), (small > 0.04) * (0.4 + 0.45 * val2))
    q.tone = np.where(on > 0, on + 0.08 * q.fine, 0.24 + 0.25 * q.fine)


def _mudpan(q):
    """Where water stood in spring: grey clay split in plates, their rims curled, darker toward the middle."""
    val, _v, crack, lean = K.blocks(q.gx, q.gy, 0.17, 88)
    fine = K.blocks(q.gx, q.gy, 0.075, 89)[2]
    q.fade = _edge(q, 0.8, 0.5, 0.3)
    split = 1 - K.step(crack, 0.002, 0.016)
    q.z = (0.02 * K.step(crack, 0.0, 0.05) * (1 + 0.8 * (1 - K.step(crack, 0.03, 0.1))) + 0.02 * lean) * q.fade
    q.tone = 0.62 + 0.2 * val + 0.15 * q.fine + 0.18 * q.slow - 0.42 * split - 0.16 * (1 - K.step(fine, 0.0, 0.012))


def _track(q):
    """A cart track: two ruts of bare earth wandering side by side, a mane of grass between them."""
    mid = 0.22 * np.sin(q.x * 0.75 + 0.6) + 0.05 * q.slow
    off = np.abs(q.y - mid)
    rut = np.exp(-((off - 0.33 - 0.03 * q.slow) / 0.15) ** 2)
    ends = K.step(1 - np.abs(q.x) / q.x.max(), 0.0, 0.38)
    clods, val = K.stones(q.gx, q.gy, 0.08, 87, 0.6)
    q.fade = K.step(rut * (0.65 + 0.6 * ends) * K.step(ends, 0.0, 0.35) + 0.45 * q.fine + 0.4 * q.slow, 0.3, 1.0) * 0.85
    q.z = 0.03 * (1 - rut) * q.fade + 0.2 * clods * 0.08
    q.tone = 0.4 + 0.2 * q.fine + 0.2 * q.slow + 0.4 * clods * val + 0.12 * (1 - rut)


def _mown(name, w, h, seed, turn, loose):
    """A mown strip: short pale stubble in drill rows, straw the rake left in lines."""
    def setup():
        r, p = SG.start(name, seed)
        q = R.Patch(w, h, seed)
        q.fade = _edge(q, 0.6) * 0.5
        q.tone = np.clip(0.5 + 0.3 * q.fine, 0, 1)
        q.mesh(name, _faded('s_mown', EARTH, 0.95), r)
        c, s = math.cos(turn), math.sin(turn)
        for at in _spots(p, int(620 * w * h), w * 0.9, h * 0.9, 0.35):
            across = round((-at.x * s + at.y * c) / 0.075) * 0.075
            along = at.x * c + at.y * s
            q0 = Vector((along * c - across * s + p.r.gauss(0, 0.007), along * s + across * c + p.r.gauss(0, 0.007), 0))
            G.ribbon(p, [q0, q0 + Vector((p.r.gauss(0.01, 0.012), p.r.gauss(0, 0.012), p.r.uniform(0.045, 0.085)))], 0.0062, G.BLADE, 0.35, p.r.uniform(0.75, 1.0))
        for at in _spots(p, loose, w * 0.86, h * 0.86, 0.35):
            across = round((-at.x * s + at.y * c) / 0.62) * 0.62 + p.r.gauss(0, 0.06)
            along, a = at.x * c + at.y * s, turn + p.r.gauss(0, 0.5)
            q0 = Vector((along * c - across * s, along * s + across * c, 0.05 + 0.02 * p.r.random()))
            G.ribbon(p, [q0, q0 + Vector((math.cos(a), math.sin(a), p.r.gauss(0, 0.1))) * p.r.uniform(0.08, 0.16)], 0.0055, G.BLADE, 0.7, 1.0)
        SG.done(p, r, name + '_straw', blade=SM.TURF_STRAW)
        return (0, 0, 0), max(w, h) + 0.2
    return setup


def _lodged(name, w, h, seed, n, swirl):
    """Long grass the wind has pressed flat, combed in one great curl."""
    def setup():
        r, p = SG.start(name, seed)
        for at in sorted(_spots(p, n, w * 0.92, h * 0.92, 0.4), key=lambda v: -v.x):
            u, v = at.x / w * 2, at.y / h * 2
            a = swirl * (v * 0.9 - 0.35 * u) + 0.35 * math.sin(2.2 * u + seed) + p.r.gauss(0, 0.13)
            rim = max(0.0, 1 - math.hypot(u, v))
            if rim < 0.5 * p.r.random() ** 0.8:
                continue  # thinner toward the edge
            ln, pts, q = p.r.uniform(0.17, 0.33) * (0.55 + 0.6 * rim), [], Vector((at.x, at.y, 0.0))
            for k in range(5):
                pts.append(q.copy())
                q += Vector((math.cos(a), math.sin(a), 0)) * ln / 4
                q.z = 0.05 * math.sin((k + 1) / 5 * math.pi) * (0.4 + rim) + 0.01 * p.r.random()
                a += swirl * 0.07
            tone = 0.74 + 0.1 * math.sin(5 * v + 2 * u) + p.r.gauss(0, 0.1)
            G.ribbon(p, pts, 0.0072, G.BLADE, max(0, tone - 0.3), min(1, tone + 0.2))
        SG.done(p, r, name, blade=SM.TURF_STRAW)
        return (0, 0, 0), max(w, h) + 0.2
    return setup


def build():
    return {'root': S.root('land'), 'hull': []}


ITEMS = [('earth_a', _piece('earth_a', 4.4, 3.4, 901, _earth(0.12), EARTH, rim=260)), ('earth_b', _piece('earth_b', 3.0, 2.5, 902, _earth(0.09), EARTH, rim=150)),
         ('earth_c', _piece('earth_c', 4.2, 2.2, 903, _earth(0.15), EARTH, rim=200)),
         ('furrows_a', _piece('furrows_a', 5.0, 3.8, 904, _furrows(0.32, 0.36), EARTH, rim=480, length=0.11)),
         ('furrows_b', _piece('furrows_b', 3.8, 3.0, 905, _furrows(-0.5, 0.31), EARTH, rim=340, length=0.11)),
         ('mown_a', _mown('mown_a', 4.4, 3.2, 906, 0.22, 2600)), ('mown_b', _mown('mown_b', 3.0, 2.4, 907, -0.6, 900)),
         ('lodged_a', _lodged('lodged_a', 4.2, 3.2, 908, 9500, 0.9)), ('lodged_b', _lodged('lodged_b', 3.0, 2.2, 909, 4700, -1.2)),
         ('gravel_a', _piece('gravel_a', 4.0, 3.0, 910, _gravel, GRAVEL, rim=170)), ('mudpan_a',
                                                                      _piece('mudpan_a', 4.0, 3.0, 911, _mudpan, PAN, rim=220, length=0.1, bump=0.4)),
         ('track_a', _piece('track_a', 6.0, 2.0, 912, _track, EARTH, rim=330, length=0.09))]
SHEETS = [{'name': 'land', 'items': ITEMS, 'px': 64, 'q': 66, 'alpha_q': 55, 'grow': 0.0, 'east': 0.0}]
