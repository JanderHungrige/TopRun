"""Flat pieces of desert ground (doc 243), `desert/land`: crescent dunes, ripple fields, drifts, a stony patch, a gravel
fan, a crusted pan. Low heightfields with edges that run out into the ground tile, drawn under everything that stands or
walks; 64 px a cell, their light and shade are the picture."""
import math

import numpy as np

from assets import terrain_mats as TM
from kit import fields as F
from kit import materials as M
from kit import rockform as R
from kit import shapes as S

SET = 'desert'


def _own(mat):
    """Ground keeps its own colour: the dust laid on everything that stands (kit/materials.py) would grey it."""
    mat['nodust'] = True
    return mat


def _stone():
    return _own(TM.sandstone())


def _blown():
    """Blown sand: paler and yellower than the ground, combed by fine ripples, a few dark grains in the troughs."""
    t = M.Tree('blown')
    col = t.ramp(t.noise(0.7, 4.0, 0.55), 'Fac', [(0.3, (0.57, 0.36, 0.18, 1)), (0.7, (0.7, 0.485, 0.275, 1))])
    tone = t.ramp(TM.attr(t, 'tone'), 'Fac', [(0.0, (0.82, 0.8, 0.78, 1)), (1.0, (1.08, 1.07, 1.05, 1))])
    col = t.mix(col, 'Color', tone, 'Color', blend='MULTIPLY')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.95
    bump = t.node('ShaderNodeBump', Strength=0.25, Distance=0.01)
    t.link(t.noise(40.0, 4.0, 0.6), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return _own(TM.see_through(TM.retarget(t.mat), attr='fade'))


def _ripples(p, size, bend=0.5):
    """Asymmetric ripple crests running north-south, bent by the slow noise (0 .. 1)."""
    ph = (p.x + bend * p.slow + 0.12 * p.fine) / size
    f = ph - np.floor(ph)
    return np.where(f < 0.7, f / 0.7, (1 - f) / 0.3)


def _item(name, w, h, seed, build, mat, extra=0.3):
    def setup():
        r = S.root(name)
        M.set_reference(r)
        p = R.Patch(w, h, seed)
        build(p)
        edge = np.minimum(p.x + w / 2, w / 2 - p.x), np.minimum(p.y + h / 2, h / 2 - p.y)
        p.fade = p.fade * F.step(np.minimum(*edge), 0.0, 0.3)
        p.mesh(name, mat(), r)
        return (0.0, 0.0, 0.0), max(w, h) + extra
    return setup


def crescent(cx, cy, size, top):
    """A crescent dune: a long windward back to the west, a steep slip face, two horns trailing east."""
    def build(p):
        x, y = (p.x - cx) / size, (p.y - cy) / size
        y = y + 0.1 * p.slow
        crest = 0.35 - 0.55 * (1 - np.clip(np.abs(y), 0, 1) ** 1.6) + 0.55  # the slip face's foot, hollow in the middle
        crest = 0.1 + 0.75 * np.abs(y) ** 1.7
        back = -1.05 + 0.75 * np.abs(y) ** 2
        up = np.clip((x - back) / np.maximum(crest - back, 0.05), 0, 1)
        down = np.clip(1 - (x - crest) / 0.2, 0, 1)
        side = F.step(1 - np.abs(y), 0.0, 0.55)
        body = (up * up * (3 - 2 * up)) * np.where(x > crest, down, 1) * side
        rip = _ripples(p, 0.13)
        p.z = top * size * body + 0.012 * rip * body
        p.fade = np.maximum(p.fade, F.step(body, 0.03, 0.4))
        p.tone = np.clip(0.4 + 0.35 * rip + 0.2 * p.fine, 0, 1)
    return build


def twin(p):
    a, b = R.Patch(6, 4.4, 652), R.Patch(6, 4.4, 652)
    crescent(-0.7, 0.55, 1.45, 0.2)(a)
    crescent(1.0, -1.0, 1.05, 0.19)(b)
    p.z, p.fade, p.tone = np.maximum(a.z, b.z), np.maximum(a.fade, b.fade), np.where(a.z > b.z, a.tone, b.tone)


def ripple_field(high, size):
    def build(p):
        w, h = p.x.max(), p.y.max()
        r = np.hypot(p.x / w, p.y / h) + 0.35 * p.slow
        body = F.step(1 - r, 0.0, 0.5)
        rip = _ripples(p, size, 0.8)
        p.z = high * rip * body + 0.05 * body
        p.fade = 0.9 * F.step(body, 0.02, 0.6)
        p.tone = np.clip(0.15 + 0.75 * rip + 0.15 * p.fine, 0, 1)
    return build


def drift(turn):
    """A long tongue of blown sand."""
    def build(p):
        c, s = math.cos(turn), math.sin(turn)
        u, v = p.x * c + p.y * s, -p.x * s + p.y * c
        half = p.x.max() * 0.95
        wide = 0.75 * np.clip(1 - (u / half) ** 2, 0, 1) ** 0.8 * np.clip(0.8 + 0.35 * u / half, 0, 2)
        d = np.clip(1 - np.abs(v + 0.25 * p.slow) / np.maximum(wide, 0.05), 0, 1) * (wide > 0.05)
        ends = F.step(1 - np.abs(u) / half, 0.02, 0.4)  # it thins out toward both tips
        rip = _ripples(p, 0.12)
        p.z = (0.16 * F.step(d, 0, 1) + 0.008 * rip * d) * ends
        p.fade = F.step(d, 0.03, 0.55) * ends
        p.tone = np.clip(0.45 + 0.35 * rip + 0.2 * p.fine, 0, 1)
    return build


def stony(size, share):
    """A patch where the wind has left only stones."""
    def build(p):
        r = np.hypot(p.x / p.x.max(), p.y / p.y.max()) + 0.4 * p.slow
        body = F.step(1 - r, 0.0, 0.45)
        h, val = F.stones(p.gx, p.gy, size, 81, share)
        h2, val2 = F.stones(p.gx, p.gy, size * 2.3, 82, share * 0.4)
        big = h2 * 0.8 > h
        z = np.maximum(h, h2 * 0.8) * 0.8
        here = (z > 0.004) & (np.where(big, val2, val) < body * 1.15)
        p.z = np.where(here, z, 0.0)
        p.stone = here.astype(float)
        p.tone = np.where(big, val2, val)
        p.fade = np.where(here, 1.0, 0.35 * body * (0.6 + 0.4 * p.fine))
    return build


def pan(p):
    """A crusted pan: plates with their edges curled up, sand blown between them, fewer and fewer toward its rim."""
    r = np.hypot(p.x / p.x.max(), p.y / p.y.max()) + 0.4 * p.slow
    body = F.step(1 - r, -0.05, 0.75)
    v, _v2, crack, lean = F.blocks(p.gx, p.gy, 0.42, 91)
    plate = F.step(crack, 0.012, 0.03) * (v < 1.25 * body - 0.05)
    curl = np.exp(-((crack - 0.045) / 0.03) ** 2)
    p.z = (0.012 + 0.022 * curl + 0.02 * lean) * plate * body
    p.stone = np.ones(p.x.shape)
    p.tone = np.clip(0.55 + 0.4 * (v - 0.5) + 0.15 * p.fine, 0, 1) * plate
    p.fade = F.step(body, 0.05, 0.6) * (0.25 + 0.65 * plate)


def _crust():
    t = M.Tree('crust')
    col = t.ramp(TM.attr(t, 'tone'), 'Fac', [(0.0, (0.34, 0.2, 0.1, 1)), (0.3, (0.5, 0.33, 0.18, 1)), (1.0, (0.67, 0.49, 0.31, 1))])
    t.link(col, 'Color', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.9
    bump = t.node('ShaderNodeBump', Strength=0.4, Distance=0.01)
    t.link(t.noise(20.0, 6.0, 0.7), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return _own(TM.see_through(TM.retarget(t.mat), attr='fade'))


def build():
    return {'root': S.root('land'), 'hull': []}


ITEMS = [('dune_a', _item('dune_a', 5.2, 4.2, 651, crescent(0.0, 0.0, 1.95, 0.2), _blown)), ('dune_b', _item('dune_b', 6, 4.4, 652, twin, _blown)),
         ('dune_c', _item('dune_c', 3.4, 2.8, 653, crescent(0.0, 0.0, 1.25, 0.2), _blown)),
         ('ripples_a', _item('ripples_a', 5.4, 3.8, 654, ripple_field(0.055, 0.24), _blown)), ('ripples_b', _item('ripples_b', 4, 3.4, 655, ripple_field(0.04, 0.17), _blown)),
         ('drift_a', _item('drift_a', 4.6, 2.2, 656, drift(0.25), _blown)), ('drift_b', _item('drift_b', 3.4, 2.4, 657, drift(-0.5), _blown)),
         ('stony_a', _item('stony_a', 4.4, 3.4, 658, stony(0.11, 0.7), _stone)), ('stony_b', _item('stony_b', 3.0, 2.4, 659, stony(0.16, 0.6), _stone)),
         ('pan_a', _item('pan_a', 4.2, 3.2, 660, pan, _crust))]
SHEETS = [{'name': 'land', 'items': ITEMS, 'px': 64, 'q': 80, 'alpha_q': 70, 'grow': 0.0, 'east': 0.0}]
