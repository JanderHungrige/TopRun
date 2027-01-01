"""Flat pieces of winter ground (doc 273), `winter/land`: drifts with a sharp crest, windrows, crusted snow broken into plates,
ground the wind has swept bare, an old sledge trail, a frozen puddle. Drawn under everything that stands or walks; 64 px
a cell, edges that melt into the tiled snow."""
import math

import numpy as np

from assets import winter_spruce as WS
from assets.land_jungle import _faded
from kit import fields as K
from kit import flora_mats as FM
from kit import meadow as G
from kit import rockform as R
from kit import shapes as S
from kit import winter_mats as WM

SET = 'winter'
SNOW = [(0.0, (0.36, 0.5, 0.75, 1)), (0.3, WM.SNOW_SHADE), (0.55, (*WM.SNOW, 1)), (1.0, (0.93, 0.97, 1.0, 1))]
SWEPT = [(0.0, (0.035, 0.032, 0.03, 1)), (0.3, (0.085, 0.078, 0.07, 1)), (0.52, (0.15, 0.14, 0.125, 1)), (0.64, WM.SNOW_SHADE), (1.0, (*WM.SNOW, 1))]
FROZEN = [(0.0, (0.08, 0.13, 0.17, 1)), (0.4, (0.2, 0.3, 0.38, 1)), (0.7, (0.4, 0.53, 0.64, 1)), (1.0, (0.78, 0.88, 0.96, 1))]


def _round(q, soft=0.5, wild=0.35):
    """A ragged oval, gone before the picture's edge."""
    near = K.step(1 - np.maximum(np.abs(q.x) / q.x.max(), np.abs(q.y) / q.y.max()), 0.02, 0.2)
    return K.step(1 - np.hypot(q.x / q.x.max(), q.y / q.y.max()) + wild * 0.6 * q.slow + 0.1 * q.fine, 0.06, 0.06 + soft) * near


def drift(crests, high, bow):
    """Drifts like low dunes: a long windward back from the west, a crest bowed to the east, a short steep lee."""
    def shape(q):
        q.z = np.zeros(q.x.shape)
        for cx, cy, half, back in crests:
            y = (q.y - cy) / half
            crest = cx - bow * y * y + 0.07 * q.slow
            d = q.x - crest
            side = np.clip(1 - y * y, 0, 1) ** 0.8
            up = np.where(d < 0, np.clip(1 + d / (back * (0.5 + 0.5 * side)), 0, 1) ** 1.6, np.clip(1 - d / 0.16, 0, 1))
            q.z = np.maximum(q.z, high * up * side)
        q.fade = np.clip(_round(q, 0.4) * K.step(q.z / high + 0.1 * q.slow, 0.03, 0.3) * 1.1, 0, 1)
        q.tone = 0.5 + 0.45 * (q.z / high - 0.4) + 0.1 * q.fine
    return shape


def windrow(rows, turn):
    """Long thin ridges lying the wind's way."""
    def shape(q):
        c, s = math.cos(turn), math.sin(turn)
        along, across = q.x * c + q.y * s, -q.x * s + q.y * c
        q.z = np.zeros(q.x.shape)
        for off, a, b, wide in rows:
            line = across - off - 0.06 * np.sin(along * 2.3 + off * 9) - 0.04 * q.slow
            run = K.step(along, a, a + 0.5) * (1 - K.step(along, b - 0.9, b))
            q.z = np.maximum(q.z, 0.085 * run * np.where(line < 0, np.clip(1 + line / wide, 0, 1) ** 1.4, np.clip(1 - line / (wide * 0.35), 0, 1)))
        q.fade = K.step(q.z, 0.004, 0.03) * _round(q, 0.3)
        q.tone = 0.45 + 5.0 * (q.z - 0.03) + 0.1 * q.fine
    return shape


def crust(size):
    """Snow thawed and frozen again, broken into plates that stand a little askew."""
    def shape(q):
        val, line = (q.big, q.crack) if size > 0.4 else (q.small, q.crack2)
        gap = K.step(line, 0.004, 0.03)
        body = _round(q, 0.5)
        keep = K.step(val + 0.5 * body - 0.25 * (1 - q.slow), 0.25, 0.3)
        q.z = (0.02 + 0.05 * val) * gap * keep + 0.02 * (q.lean2 * gap)
        q.fade = body * np.clip(0.35 + 0.65 * keep, 0, 1) * 0.95
        q.tone = np.where(gap * keep > 0.5, 0.5 + 0.35 * val, 0.16) + 0.08 * q.fine
    return shape


def bare(q):
    """Ground the wind has swept: black frozen earth and grit in tongues, snow in every hollow."""
    wind = 0.34 * np.sin(q.y * 4.4 + 1.1 * q.x + 1.8 * q.slow) + 0.85 * q.slow + 0.55 * q.fine
    stones, val = K.stones(q.gx, q.gy, 0.1, 275, 0.5)
    open_ = K.step(wind, -0.25, 0.5)
    q.z = 0.35 * stones * open_ + 0.015 * (1 - open_)
    q.tone = np.where(open_ > 0.5, 0.2 + 0.22 * q.fine + 0.3 * stones * (4 + 4 * val), 0.72)
    q.fade = _round(q, 0.55) * np.clip(0.15 + open_, 0, 1) * 0.94


def trail(q):
    """Two runners and, between them, the tread of feet, half blown over."""
    mid = 0.22 * np.sin(q.x * 0.9 + 0.4) + 0.05 * q.slow
    d = q.y - mid
    lines = np.maximum(1 - np.abs(np.abs(d) - 0.24) / 0.045, 0)
    step_ = np.maximum(0, 1 - np.hypot((q.x * 3.4 + np.sign(d) * 0.25) % 1 - 0.5, (np.abs(d) - 0.07) * 9)) * (np.abs(d) < 0.17)
    sunk = np.maximum(K.step(lines, 0, 0.5), 0.8 * K.step(step_, 0.35, 0.6))
    worn = K.step(q.slow + 0.4 * q.fine, -0.9, 0.0)
    q.z = 0.03 - 0.026 * sunk * worn + 0.012 * K.step(np.abs(np.abs(d) - 0.24), 0.05, 0.09) * (np.abs(d) < 0.4)
    q.tone = 0.56 - 0.5 * sunk * worn + 0.06 * q.fine
    q.fade = np.clip(sunk * worn * 0.9 + 0.35 * (np.abs(d) < 0.36), 0, 1) * _round(q, 0.5, 0.1)


def icepatch(q):
    """A frozen puddle: blue-grey ice, white cracks running across it, its rim snowed over."""
    body = K.step(1 - np.hypot(q.x / (q.x.max() * 0.74), q.y / (q.y.max() * 0.7)) + 0.3 * q.slow, 0.0, 0.12)
    crack = (1 - K.step(q.crack, 0.0, 0.012)) + 0.6 * (1 - K.step(q.crack2, 0.0, 0.008))
    blown = K.step(q.slow + 0.6 * q.fine, 0.25, 0.9)
    q.z = 0.004 + 0.02 * (1 - body)
    q.tone = np.clip(0.3 + 0.22 * q.slow + 0.1 * q.fine + 0.6 * crack + 0.6 * blown, 0, 1) * body + 0.95 * (1 - body)
    q.fade = np.clip(_round(q, 0.3) * K.step(body, 0.0, 0.25) * 0.94, 0, 1)


def _piece(name, w, h, seed, shape, tones, rough=0.75, bump=0.4, stalks=0):
    def setup():
        r, p = WS.start(name, seed)
        q = R.Patch(w, h, seed)
        shape(q)
        q.tone, q.z = np.clip(q.tone, 0, 1), np.maximum(q.z, 0)
        q.mesh(name, _faded('w_' + name, tones, rough, bump), r)
        for _ in range(stalks):
            x, y = p.r.uniform(-0.34, 0.34) * w, p.r.uniform(-0.34, 0.34) * h
            G.ribbon(p, G.path((x, y, q.at(x, y)), G.way(p, 0.3, 0.9, 0.8), p.r.uniform(0.06, 0.12), 0.8, 3), 0.006, 0, 0.3, 0.9)
        p.obj(name + '_stalks', [FM.leaf('w_straw', WM.STRAW, rough=0.7, trans=0.2)], r, clip=0.0)
        return (0, 0, 0), max(w, h) + 0.2
    return setup


def build():
    return {'root': S.root('land'), 'hull': []}


ITEMS = [
    ('drift_a', _piece('drift_a', 5, 2, 941, drift([(0.9, 0.05, 0.8, 2.6), (-0.9, -0.35, 0.45, 1.2)], 0.24, 0.5), SNOW)),
    ('drift_b', _piece('drift_b', 4, 3, 942, drift([(0.5, 0.45, 0.8, 1.9), (1.0, -0.65, 0.6, 1.8)], 0.26, 0.45), SNOW)),
    ('drift_c', _piece('drift_c', 3, 2, 943, drift([(0.4, 0.0, 0.75, 1.5)], 0.2, 0.4), SNOW, stalks=14)),
    ('drift_d', _piece('drift_d', 4, 2, 944, drift([(0.2, 0.2, 0.6, 1.6), (1.2, -0.25, 0.5, 1.3)], 0.2, 0.35), SNOW)),
    ('windrow_a', _piece('windrow_a', 5, 2, 945, windrow([(0.5, -1.9, 1.5, 0.3), (0.05, -1.2, 2.1, 0.34), (-0.42, -2.0, 0.9, 0.26)], 0.1), SNOW)),
    ('windrow_b', _piece('windrow_b', 4, 2, 946, windrow([(0.35, -1.3, 1.6, 0.34), (-0.25, -1.7, 1.1, 0.3)], -0.12), SNOW)),
    ('crust_a', _piece('crust_a', 4, 3, 947, crust(0.44), SNOW, 0.5)), ('crust_b', _piece('crust_b', 3, 2, 948, crust(0.32), SNOW, 0.5)),
    ('bare_a', _piece('bare_a', 3, 2, 949, bare, SWEPT, 0.9, 0.7, 40)), ('bare_b', _piece('bare_b', 4, 3, 950, bare, SWEPT, 0.9, 0.7, 70)),
    ('trail_a', _piece('trail_a', 5, 2, 951, trail, SNOW)), ('icepatch_a', _piece('icepatch_a', 3, 2, 952, icepatch, FROZEN, 0.2, 0.15))]
SHEETS = [{'name': 'land', 'items': ITEMS, 'px': 64, 'q': 68, 'alpha_q': 55, 'grow': 0.0, 'east': 0.0}]
