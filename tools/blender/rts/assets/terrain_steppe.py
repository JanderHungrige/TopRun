"""What grows and lies on a steppe map's terrain (doc 266, `terrain_render.py <map> --world steppe`): the turf's fringe and
bare roots hanging over every bank the camera sees, grass on gully floors and at the banks' feet, reeds by the water, a
few boulders; and a dead railway along the crown of a bank (the map's `rail`). Built in the terrain's sheared space (doc
186): a thing's foot goes where its ground point projects onto its cell, the thing itself stands upright like a sprite."""
import math
import random

import numpy as np
from mathutils import Vector

from assets import terrain_desert as TD
from assets import terrain_jungle as TJ
from assets import terrain_rail as TR
from kit import flora as F
from kit import heightfield as HF
from kit import steppe_mats as SM

BLADE, GREENER, ROOT, REED = 0, 1, 2, 3


def _blade(p, at, d, length, mat, rv, droop, half=0.0065):
    F.leaf(p, at, d, (0.0, -1.0, 0.5), length, half, mat, rv, droop=droop, fold=0.15, segs=4, shape=F.lance)


def _lips(level, z, ramp):
    """Every sample on a lip (the edge of a bank's top or of a gully) with the way it falls off: ((row, col), (dx, dy))."""
    step = round(HF.S * 0.16)
    top = np.kron(level, np.ones((HF.S, HF.S))) * HF.H
    zz = z[:-1, :-1]
    for dx, dy in ((0, 1), (1, 0), (-1, 0), (0, -1)):
        there = np.roll(zz, (-dy * step, -dx * step), (0, 1))
        on = (zz > top - 0.1) & (there < zz - 0.17) & (ramp[:-1, :-1] == 0)
        edge = on & ~np.roll(on, (-dy, -dx), (0, 1))
        yield np.argwhere(edge), (dx, dy)


def _fringe(p, level, field, rnd, near):
    """The turf hangs over every lip in a mat of grass, thick and thin; now and then a root dangles from under it."""
    _land, z, masks = field
    for spots, (dx, dy) in _lips(level, z, masks['way']):
        for j, i in spots:
            x, y = i / HF.S, j / HF.S
            thick = 0.5 + 0.5 * math.sin(x * 2.1 + y * 1.3) * math.sin(y * 2.7 - x * 0.7)
            if (near is not None and not near(x, y)) or rnd.random() > 0.5 + 0.5 * thick:
                continue
            at = Vector(HF.to_blender(x, y, float(z[j, i])))
            for _ in range(rnd.randint(3, 6)):
                foot = at + Vector((rnd.gauss(0, 0.03) - 0.05 * dx, rnd.uniform(0.0, 0.06) * abs(dy), rnd.uniform(-0.03, 0.02)))
                d = (dx + rnd.gauss(0, 0.45), -dy - 0.35 * (dy == 0), rnd.uniform(0.0, 0.9) + (dy < 0))
                _blade(p, foot, d, rnd.uniform(0.1, 0.2 + 0.17 * thick), BLADE if rnd.random() < 0.8 else GREENER, rnd.uniform(0.15, 0.95), rnd.uniform(0.8, 1.8))
            if dy > 0 and rnd.random() < 0.05:
                pts = [at + Vector((0.02 * math.sin(k * 1.7 + x), -0.03, -0.04 - 0.06 * k)) for k in range(rnd.randint(3, 6))]
                F.tube(p, pts, F.taper(len(pts), rnd.uniform(0.005, 0.01), 0.002), ROOT, rnd.random(), sides=4)


def tuft(p, base, rnd, size, mat=BLADE):
    """A tussock of dry grass on a sheared ground point."""
    for _ in range(rnd.randint(9, 20)):
        a, out = rnd.uniform(0, 6.283), rnd.uniform(0.15, 0.75)
        at = (base[0] + rnd.gauss(0, 0.035) * size * 4, base[1] + rnd.gauss(0, 0.022) * size * 4, base[2] - 0.01)
        _blade(p, at, (math.cos(a) * out, math.sin(a) * out, 1.0), size * rnd.uniform(0.6, 1.25), mat, rnd.uniform(0.1, 0.95), rnd.uniform(0.5, 1.1))


def _feet(p, kind, level, field, rnd, near):
    """Grass along the banks' feet and up their crumbled skirts, thinning out into the open."""
    _land, z, masks = field
    for _lv, d in TD.edges(kind, level):
        for x, y in TD._spots(rnd, kind.shape[0], 7.0, near):
            s = TD._at(d, x, y)
            if not -0.75 < s < 0.12 or TD._at(masks['way'], x, y) > 0 or rnd.random() < abs(s + 0.2) * 0.8:
                continue
            tuft(p, HF.to_blender(x, y, float(TD._at(z, x, y))), rnd, rnd.uniform(0.1, 0.25), BLADE if rnd.random() < 0.75 else GREENER)


def _ramps(p, kind, field, rnd, near):
    """Grass along the ramps' shoulders, where the turf is torn, and a tussock or two between the ruts."""
    _land, z, masks = field
    for x, y in TD._spots(rnd, kind.shape[0], 20.0, near):
        edge, way = TD._at(masks['edge'], x, y), TD._at(masks['way'], x, y)
        if rnd.random() < (0.75 * edge if edge > 0.1 else 0.38 * (way > 0)):
            tuft(p, HF.to_blender(x, y, float(TD._at(z, x, y))), rnd, rnd.uniform(0.09, 0.2), BLADE if rnd.random() < 0.7 else GREENER)


def _floors(p, kind, z, rnd, near):
    """Grass and weeds on the gully floors, in stands."""
    n = kind.shape[0]
    for y, x in np.argwhere(kind == 'n'):
        if (near is not None and not near(x, y)) or not 0 < y < n - 1:
            continue
        for _ in range(rnd.choice((0, 2, 3, 5))):
            gx, gy = x + rnd.random(), y + rnd.random()
            zz = TJ._ground(z, gx, gy)
            if zz < -HF.CANYON * 0.8:
                tuft(p, HF.to_blender(gx, gy, zz), rnd, rnd.uniform(0.14, 0.34), BLADE if rnd.random() < 0.6 else GREENER)


def _reeds(p, kind, z, rnd, near):
    """Dry reed in stands along the water, brown plumes over it."""
    for gx, gy in TJ._bank_spots(kind, rnd):
        if (near is not None and not near(gx, gy)) or math.sin(gx * 0.9 + 1.3) + math.sin(gy * 0.7 + gx * 0.31) < -0.35:
            continue
        bx, by, bz = HF.to_blender(gx, gy, max(TJ._ground(z, gx, gy), HF.WATER))
        for _ in range(rnd.randint(11, 22)):
            a, lean = rnd.uniform(0, 6.283), rnd.uniform(0.05, 0.3)
            at = (bx + rnd.uniform(-0.17, 0.17), by + rnd.uniform(-0.08, 0.08), bz - 0.01)
            d = Vector((math.cos(a) * lean + 0.12, math.sin(a) * lean, 1.0))
            length = rnd.uniform(0.28, 0.58)
            _blade(p, at, d, length, REED, rnd.uniform(0.05, 0.8), 0.35)
            if rnd.random() < 0.22:
                top = Vector(at) + d.normalized() * length * 0.96
                F.cluster(p, top, (0.014, 0.014, 0.05), 7, 0.045, ROOT, rnd.uniform(0.5, 1.0), shape=F.lance)


def extras(_scene, kind, level, field, mats, near=None, rail=()):
    """All of it, after the terrain the fringe is draped on."""
    rnd = random.Random(266)
    _land, z, _masks = field
    p = F.Plant(266)
    _fringe(p, level, field, rnd, near)
    _feet(p, kind, level, field, rnd, near)
    _ramps(p, kind, field, rnd, near)
    _floors(p, kind, z, rnd, near)
    _reeds(p, kind, z, rnd, near)
    for rect in rail:
        TR.line(p, rect, level, z, mats, rnd, near, tuft)
    TD.rocks(kind, level, field, mats['stone'], near, thick=1.3)
    return p.obj('steppe_growth', [SM.grass('t_grass', SM.TALL), SM.grass('t_green', SM.GREEN),
                                   SM.grass('t_root', SM.UMBER, trans=0.0), SM.grass('t_reed', SM.WORN)])
