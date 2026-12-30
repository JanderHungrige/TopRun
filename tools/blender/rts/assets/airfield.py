"""The airfield (docs 148, 237), 3 × 3, in three looks: a round field of steel planking with a painted ring and a tower on
legs; a timber deck with stacked containers for a tower; a swept circle marked with white stones and tyres beside a
radio truck. The middle stays free: gliders come down on it."""
import math
import random

from kit import build as B
from kit import camp as C
from kit import camp_life as L
from kit import dress as D
from kit import materials as M
from kit import shapes as S

SET = 'army'
R90 = math.radians(90)
AT = (-0.15, 0.2)  # the middle of the field


def _planks(r, m, rnd, radius, mats, w=0.17, long=0.62, z=0.012, ragged=0.1):
    """A round field of plates laid in rows, its edge as uneven as the plates left over."""
    parts = []
    n = int(radius / w) + 1
    for i in range(-n, n + 1):
        y = i * w
        half = math.sqrt(max(0.0, radius * radius - y * y)) + rnd.uniform(-ragged, ragged)
        x = -half + rnd.uniform(0, 0.1)
        while x < half - 0.12:
            step = min(long * rnd.uniform(0.75, 1.0), half - x)
            parts.append(S.box('plank', (step - 0.012, w - 0.01, 0.02), (AT[0] + x + step / 2, AT[1] + y, z + rnd.uniform(-0.004, 0.004)), m[rnd.choice(mats)], r, bevel=0.003, rot=(0, 0, rnd.uniform(-0.012, 0.012))))
            x += step
    return parts


def _ring(r, m, rnd, radius, mat, z, gaps=0.12, seg=40, w=0.07):
    """A painted ring, worn through in places."""
    parts = []
    for i in range(seg):
        if rnd.random() < gaps:
            continue
        a = i * 2 * math.pi / seg
        parts.append(S.box('paint', (2 * math.pi * radius / seg * 1.03, w, 0.004), (AT[0] + math.cos(a) * radius, AT[1] + math.sin(a) * radius, z), m[mat], r, bevel=0.0, rot=(0, 0, a + R90)))
    return parts


def _letter(r, m, z, mat='stencil'):
    at = lambda x, y: (AT[0] + x, AT[1] + y, z)
    return [S.box('paint_h', (0.09, 0.62, 0.004), at(-0.2, 0), m[mat], r, bevel=0.0), S.box('paint_h', (0.09, 0.62, 0.004), at(0.2, 0), m[mat], r, bevel=0.0), S.box('paint_h', (0.31, 0.09, 0.004), at(0, 0.02), m[mat], r, bevel=0.0)]


def _lamps(r, m, radius, n=12, z=0.03):
    parts = []
    for i in range(n):
        a = i * 2 * math.pi / n
        x, y = AT[0] + math.cos(a) * radius, AT[1] + math.sin(a) * radius
        parts += [S.cyl('edge_foot', 0.035, 0.03, (x, y, z), m['black'], r, verts=10, bevel=0.0), S.sphere('edge_lamp', 0.024, (x, y, z + 0.025), m['amber'], r, seg=8)]
    return parts


def _sock(r, m, x, y, h=1.0):
    sock = M.plain('sock', (0.8, 0.28, 0.05), rough=0.9)
    parts = [S.cyl('pole_sock', 0.014, h, (x, y, h / 2), m['steel'], r, verts=7, bevel=0.0)]
    for i in range(4):
        parts.append(S.cyl('sock', 0.062 - i * 0.01, 0.09, (x - 0.06 - i * 0.085, y + 0.01 * i, h - 0.05 - i * i * 0.008), sock if i % 2 == 0 else m['cloth'], r, rot=(0, R90 - i * 0.1, 0), verts=12, bevel=0.0, r2=0.056 - i * 0.01))
    return parts


def _cab(o, m, rnd, z):
    """The glazed cab of a control tower, its floor at height z."""
    parts = [S.box('cab_floor', (0.52, 0.52, 0.06), (0, 0, z), m['olive'], o, bevel=0.01), S.frustum('cab', (0.44, 0.44), (0.5, 0.5), z + 0.03, z + 0.26, (0, 0, 0), m['glass'], o, bevel=0.005), S.frustum('cab_roof', (0.58, 0.58), (0.44, 0.44), z + 0.26, z + 0.33, (0, 0, 0), m['tin'], o)]
    for sx in (-1, 0, 1):
        parts.append(S.box('cab_post', (0.02, 0.02, 0.24), (sx * 0.23, 0.235, z + 0.145), m['steel'], o, bevel=0.0, rot=(-0.13, 0, 0)))
    return parts + S.railing('rail', [(-0.32, -0.32), (0.32, -0.32), (0.32, 0.32), (-0.32, 0.32)], z + 0.0, m['steel'], o, step=0.3, height=0.13) + D.aerials(o, m, 0.08, -0.1, z + 0.32, rnd, 3) + [S.sphere('lamp_tower', 0.03, (-0.14, 0.05, z + 0.37), m['red'], o, seg=10)]


def _bowser(o, m, rnd):
    """A small fuel cart with a hose coiled on its tail."""
    parts = [S.box('cart', (0.3, 0.72, 0.05), (0, 0, 0.14), m['black'], o, bevel=0.008), S.cyl('cart_tank', 0.15, 0.55, (0, -0.06, 0.31), m['yellow'], o, rot=(R90, 0, 0), verts=20, bevel=0.03), S.cyl('cart_band', 0.153, 0.06, (0, 0.05, 0.31), m['stripes'], o, rot=(R90, 0, 0), verts=20, bevel=0.0), S.box('cart_pump', (0.2, 0.12, 0.16), (0, 0.29, 0.24), m['crimson'], o, bevel=0.01)]
    for y in (-0.2, 0.22):
        for s in (-1, 1):
            parts.append(S.cyl('cart_wheel', 0.085, 0.05, (s * 0.17, y, 0.085), m['rubber'], o, rot=(0, R90, 0), verts=14))
    return parts + [S.pipe('hose', [(0, 0.35, 0.22), (0.05, 0.5, 0.03), (0.3, 0.56, 0.02), (0.42, 0.4, 0.02), (0.55, 0.45, 0.02)], 0.014, m['black'], o)]


def _steel(r, m, rnd):
    parts = _planks(r, m, rnd, 1.08, ('steel', 'steel', 'tin', 'rust')) + _ring(r, m, rnd, 0.86, 'stencil', 0.027) + _letter(r, m, 0.027) + _lamps(r, m, 1.13)
    tower = C.holder(r, (1.08, -0.98, 0), 0.1)
    parts += D.lattice(tower, m, 0, 0, 0.24, 0.19, 0.78, bays=3) + _cab(tower, m, rnd, 0.8) + C.put(tower, m, L.ladder, 0.0, 0.3, 0.0, length=0.8, lean=0.08) + _sock(r, m, 1.25, 0.78)
    parts += C.put(r, m, _bowser, -1.15, -0.85, 0.5, 0.95) + C.put(r, m, C.drums, -1.22, 1.12, 0.4, 0.95, n=4) + D.bags(r, m, rnd, [(0.72, 1.32), (1.12, 1.24), (1.3, 0.98)], rows=2) + C.put(r, m, C.crates, 0.38, -1.12, 0.2, 0.85) + C.put(r, m, L.bench, -0.4, -1.12, 0.0, 0.9)
    return parts + C.put(r, m, C.tyres, 1.2, 0.2, 0.3, 0.8, n=2) + D.cable(r, m, (1.08, -0.9, 0.8), (0.95, 0.3, 0.05), 0.1)


def _deck(r, m, rnd):
    parts = _planks(r, m, rnd, 1.06, ('plank', 'plank', 'wood'), w=0.12, long=0.9, ragged=0.13, z=0.02) + _ring(r, m, rnd, 0.82, 'crimson', 0.036, gaps=0.2) + _letter(r, m, 0.036, 'cloth') + _lamps(r, m, 1.16, 10)
    parts += C.put(r, m, C.container, 1.0, -0.95, 0.1, size=(0.85, 0.5, 0.5), mat='blue') + C.put(r, m, C.container, 1.02, -0.98, -0.06, size=(0.8, 0.46, 0.46), mat='sand', z=0.52) + D.window(r, m, 1.0, -0.685, 0.3, 0.2, 0.12)
    parts += _cab(C.holder(r, (1.02, -0.98, 0), -0.06), m, rnd, 1.02) + C.put(r, m, L.ladder, 0.52, -0.9, R90, length=1.05, lean=0.12) + _sock(r, m, -1.28, 0.92, 1.1) + C.put(r, m, L.awning, -0.98, -1.2, 0.05, 1.0, w=0.8, d=0.5, h=0.5, mat='tarp')
    parts += C.put(r, m, _bowser, -1.0, -0.85, 1.4, 0.85) + C.put(r, m, C.bottles, -0.35, -1.18, 0.1, 0.9) + C.put(r, m, C.jerrycans, 0.12, -1.1, 0.2, n=5) + C.put(r, m, C.sacks, 1.16, 1.12, 0.3, 0.85) + C.put(r, m, L.signpost, 1.24, 0.35, 0.4)
    return parts + C.put(r, m, C.cable_drum, -1.25, 0.3, s=0.85) + D.bulbs(r, m, (0.7, -0.75, 1.0), (-0.6, -0.72, 0.42), 7, 0.15) + C.put(r, m, L.plant, 0.72, -0.62)


def _radio_truck(o, m, rnd):
    parts = [S.box('rt_frame', (0.38, 1.05, 0.06), (0, 0, 0.2), m['black'], o, bevel=0.01), S.box('rt_box', (0.48, 0.66, 0.42), (0, -0.2, 0.45), m['olive'], o, bevel=0.02), S.box('rt_cab', (0.46, 0.3, 0.32), (0, 0.32, 0.38), m['olive'], o, bevel=0.03), S.box('rt_screen', (0.38, 0.02, 0.13), (0, 0.475, 0.44), m['black'], o, bevel=0.0), S.box('rt_nose', (0.38, 0.14, 0.17), (0, 0.52, 0.3), m['olive'], o, bevel=0.03)]
    for y in (-0.32, 0.4):
        for s in (-1, 1):
            parts.append(S.cyl('rt_wheel', 0.12, 0.08, (s * 0.21, y, 0.12), m['rubber'], o, rot=(0, R90, 0), verts=18))
    return parts + D.lattice(o, m, 0.0, -0.2, 0.08, 0.04, 0.85, bays=4, rad=0.01, z0=0.66) + D.dish(o, m, 0.1, -0.35, 0.66, 0.16, 0.5) + [S.sphere('lamp_mast', 0.03, (0, -0.2, 1.54), m['red'], o, seg=10)]


def _swept(r, m, rnd):
    parts = []
    for i in range(38):
        a = i * 2 * math.pi / 38
        k = 1.06 + rnd.uniform(-0.03, 0.03)
        s = rnd.uniform(0.028, 0.05)
        parts.append(S.sphere('white_stone', s, (AT[0] + math.cos(a) * k, AT[1] + math.sin(a) * k, s * 0.4), m['white' if i % 5 else 'cloth'], r, scale=(1.2, 1, 0.7), rot=(0, 0, a), seg=8))
    parts += _planks(r, m, rnd, 0.5, ('steel', 'tin', 'rust'), ragged=0.12) + _letter(r, m, 0.027) + _lamps(r, m, 0.98, 8, 0.02)
    for a in (0.6, 2.2, 3.9, 5.3):
        parts += [S.cyl('tyre', 0.12, 0.07, (AT[0] + math.cos(a) * 1.18, AT[1] + math.sin(a) * 1.12, 0.036), m['cloth'], r, verts=20, bevel=0.015), S.cyl('tyre_hub', 0.06, 0.074, (AT[0] + math.cos(a) * 1.18, AT[1] + math.sin(a) * 1.12, 0.036), m['soot'], r, verts=14, bevel=0.0)]
    parts += C.put(r, m, _radio_truck, 1.05, -0.92, 0.45, 1.1) + C.put(r, m, L.tent, -0.95, -0.95, 0.15, 1.0, w=0.75, d=0.72, h=0.5, mat='tarp') + C.put(r, m, L.table, 0.1, -1.12, 0.2, 0.9) + _sock(r, m, 1.24, 0.9, 1.05) + C.put(r, m, C.drums, -1.28, -0.15, 0.4, 0.95, n=3)
    return parts + C.put(r, m, _bowser, 1.2, 0.05, 0.2, 0.85) + C.put(r, m, L.washing, -0.35, -1.0, 0.0, 0.8, length=0.6) + C.put(r, m, L.football, 0.42, -0.95) + C.put(r, m, C.crates, -1.2, 1.2, 0.5, 0.8, n=3) + D.cable(r, m, (1.05, -0.8, 1.2), (-0.95, -0.6, 0.55), 0.18)


def model(r, m, v):
    return (_steel, _deck, _swept)[v](r, m, random.Random(151 + v))


SHEETS = B.sheet('airfield', 3, model, height=1.6, variants=3)
