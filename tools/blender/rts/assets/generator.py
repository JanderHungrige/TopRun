"""The generator (docs 148, 237), 2 × 2, in three looks: a squat reactor housing with an amber core in a round front window;
a pair of big diesels under a tin roof on posts; a freight container somebody has fitted a reactor into. Each stands among
what it needs: coolant, fuel, cables, spares, a chair for whoever minds it."""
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


def _housing(r, mat):
    parts = [S.frustum('housing', (1.25, 1.05), (0.95, 0.72), 0.08, 0.78, (0, -0.05, 0), mat['paint'], r),
             S.frustum('roof', (0.95, 0.72), (0.9, 0.66), 0.78, 0.83, (0, -0.05, 0), mat['metal'], r, bevel=0.01)]
    y, tilt = S.on_slope(0.475, 0.31, 0.08, 0.78, 0.45)
    core = M.light('core', (1.0, 0.38, 0.02), 2.2)
    parts.append(S.cyl('core_rim', 0.22, 0.05, (0, y + 0.01, 0.45), mat['metal'], r, rot=(R90 - tilt, 0, 0), verts=24))
    parts.append(S.cyl('core', 0.17, 0.05, (0, y + 0.025, 0.45), core, r, rot=(R90 - tilt, 0, 0), verts=24))
    for i in range(4):
        a = i * math.pi / 4
        parts.append(S.box(f'grate{i}', (0.36, 0.015, 0.02), (0, y + 0.05, 0.45), mat['metal'], r,
                           rot=(R90 - tilt + R90, a, 0), bevel=0.0))
    parts.append(S.box('hatch', (0.36, 0.03, 0.2), (0.38, 0.56, 0.2), mat['stripes'], r, rot=(-tilt, 0, 0)))
    return parts


def _roof(r, mat):
    parts = []
    for i in range(7):
        parts.append(S.box(f'fin{i}', (0.025, 0.4, 0.2), (-0.3 + i * 0.1, -0.15, 0.93), mat['metal'], r, bevel=0.003))
    for k, x in enumerate((-0.3, 0.3)):
        parts.append(S.cyl(f'stack{k}', 0.07, 0.3, (x, 0.18, 0.98), mat['metal'], r, verts=14))
        parts.append(S.cyl(f'stack_cap{k}', 0.09, 0.03, (x, 0.18, 1.14), mat['metal'], r, verts=14))
    parts.append(S.cyl('beacon_lamp', 0.04, 0.06, (0.38, -0.25, 0.88), mat['amber'], r, verts=10))
    return parts


def _yard(r, mat):
    parts = [S.cyl('coolant', 0.18, 0.8, (-0.72, -0.25, 0.27), mat['sand'], r, rot=(R90, 0, 0), verts=20)]
    for y in (-0.55, 0.05):
        parts.append(S.box(f'cradle{y}', (0.3, 0.05, 0.14), (-0.72, y, 0.12), mat['metal'], r))
    for k, x in enumerate((-0.68, 0.68)):
        parts.append(S.box(f'junction{k}', (0.22, 0.16, 0.28), (x, 0.62, 0.22), mat['green'], r, bevel=0.015))
        parts.append(S.pipe(f'cable{k}', [(x * 0.5, 0.3, 0.2), (x * 0.8, 0.5, 0.1), (x, 0.62, 0.1)], 0.025,
                            M.rubber(), r))
    parts.append(S.pipe('coolant_pipe', [(-0.72, 0.15, 0.27), (-0.6, 0.25, 0.27), (-0.5, 0.25, 0.4)], 0.03,
                        mat['metal'], r))
    parts.append(B.sign(r, 'PWR-3', (-0.2, 0.43, 0.28), 0.09, mat, tilt=0.4))
    return parts


def _reactor(r, m, rnd):
    o = C.holder(r, (0, 0, -B.SUNK))
    parts = _housing(o, m) + _roof(o, m) + _yard(o, m)
    parts += D.patches(r, m, rnd, [(0.36, 0.42, 0.42), (-0.38, 0.4, 0.5)], tilt=0.23) + D.chimney(r, m, 0.36, -0.36, 0.72, 0.3)
    parts += D.cable(r, m, (0.3, 0.1, 0.78), (0.86, 0.6, 0.02), 0.05) + D.cable(r, m, (-0.3, 0.1, 0.78), (-0.6, 0.72, 0.02), 0.05)
    parts += C.put(r, m, L.slabs, 0.05, 0.62, n=5, reach=0.36) + C.put(r, m, L.ladder, -0.42, 0.48, 0.1, length=0.66, lean=0.28)
    parts += C.put(r, m, C.jerrycans, 0.42, 0.82, 0.2, n=3) + C.put(r, m, C.cable_drum, 0.8, 0.12, s=0.8)
    return parts + C.put(r, m, C.bucket, -0.3, 0.84)


def _engine(o, m, rnd):
    """A diesel as long as a car: block, cylinders, manifold, flywheel, dynamo."""
    parts = [S.box('sump', (0.34, 0.9, 0.12), (0, 0, 0.1), m['black'], o, bevel=0.015), S.box('block', (0.26, 0.82, 0.2), (0, 0, 0.25), m['green'], o, bevel=0.02)]
    for i in range(5):
        y = -0.32 + i * 0.16
        parts += [S.cyl('jug', 0.055, 0.12, (0, y, 0.4), m['steel'], o, verts=12), S.box('jug_cap', (0.09, 0.09, 0.03), (0, y, 0.47), m['crimson'], o, bevel=0.006),
                  S.pipe('runner', [(0.02, y, 0.42), (0.13, y, 0.42), (0.15, y, 0.36)], 0.014, m['rust'], o)]
    parts.append(S.cyl('manifold', 0.028, 0.8, (0.155, 0, 0.34), m['rust'], o, rot=(R90, 0, 0), verts=10))
    parts += [S.cyl('flywheel', 0.17, 0.05, (0, 0.46, 0.24), m['steel'], o, rot=(R90, 0, 0), verts=22), S.cyl('flywheel_hub', 0.05, 0.07, (0, 0.47, 0.24), m['yellow'], o, rot=(R90, 0, 0), verts=12),
              S.cyl('dynamo', 0.13, 0.26, (0, -0.56, 0.25), m['blue'], o, rot=(R90, 0, 0), verts=18)]
    return parts


def _diesels(r, m, rnd):
    """Two engines under a tin roof that leaves their front half in the sun."""
    parts = []
    for x in (-0.3, 0.3):
        parts += C.put(r, m, _engine, x, 0.02, rnd.uniform(-0.03, 0.03))
        parts += D.chimney(r, m, x + 0.17, -0.44, 0.36, 0.72, 0.03)
    for x in (-0.68, 0.68):
        for y, h in ((-0.72, 0.62), (0.02, 0.74)):
            parts.append(S.cyl('post', 0.022, h, (x, y, h / 2), m['wood'], r, verts=8, bevel=0.0))
    for i in range(9):
        parts.append(S.box('tin', (0.165, 0.92, 0.012), (-0.68 + i * 0.17, -0.36, 0.71 + (i % 2) * 0.008), m['tin' if i % 4 else 'blue'], r, bevel=0.0, rot=(0.16, 0, rnd.uniform(-0.03, 0.03))))
        parts.append(S.box('tin_rib', (0.02, 0.92, 0.02), (-0.76 + i * 0.17, -0.36, 0.722), m['tin'], r, bevel=0.004, rot=(0.16, 0, 0)))
    parts += [S.box('board', (0.34, 0.07, 0.42), (0.0, 0.66, 0.24), m['sand'], r, bevel=0.012), S.box('dials', (0.26, 0.01, 0.07), (0.0, 0.70, 0.36), m['warm'], r, bevel=0.0)]
    for i in range(4):
        parts.append(S.box('lever', (0.012, 0.03, 0.05), (-0.1 + i * 0.066, 0.71, 0.22), m['crimson' if i == 1 else 'black'], r, bevel=0.0))
    for x in (-0.3, 0.3):
        parts += D.cable(r, m, (x, -0.6, 0.3), (0.0, 0.64, 0.12), 0.1, 0.012)
    parts += C.put(r, m, C.drums, 0.72, 0.62, 0.5, n=3) + C.put(r, m, C.crate_open, -0.7, 0.7, 0.4) + C.put(r, m, C.tyres, -0.78, 0.2, s=0.75, n=2)
    return parts + C.put(r, m, L.tools, 0.32, 0.86, s=0.7) + D.bulbs(r, m, (-0.68, 0.04, 0.72), (0.68, 0.04, 0.72))


def _boxed(r, m, rnd):
    """The container with a reactor in it: one long side cut open, the core behind bars, a radiator fan on the roof."""
    parts = C.put(r, m, C.container, 0.05, -0.12, 0.0, size=(1.35, 0.72, 0.6), mat='sand')
    glow = M.light('core', (1.0, 0.38, 0.02), 2.2)
    parts += [S.box('cut', (0.6, 0.03, 0.4), (0.18, 0.26, 0.32), m['soot'], r, bevel=0.0), S.cyl('core', 0.15, 0.04, (0.18, 0.27, 0.33), glow, r, rot=(R90, 0, 0), verts=22)]
    for i in range(6):
        parts.append(S.cyl('bar', 0.01, 0.42, (-0.08 + i * 0.105, 0.3, 0.32), m['steel'], r, verts=6, bevel=0.0))
    parts += [S.box('lip', (0.7, 0.05, 0.05), (0.18, 0.29, 0.55), m['stripes'], r, bevel=0.005), S.box('sill', (0.7, 0.05, 0.05), (0.18, 0.29, 0.1), m['stripes'], r, bevel=0.005)]
    parts += D.fan(r, m, -0.2, -0.12, 0.64, 0.2) + D.fan(r, m, 0.22, -0.12, 0.64, 0.2) + D.chimney(r, m, 0.58, -0.3, 0.64, 0.42) + D.aerials(r, m, -0.52, -0.3, 0.64, rnd, 2)
    parts += D.duct(r, m, [(-0.45, 0.28, 0.3), (-0.45, 0.42, 0.3), (-0.72, 0.42, 0.3), (-0.72, 0.42, 0.06)], 0.04)
    parts += [S.cyl('coolant', 0.17, 0.62, (-0.76, 0.02, 0.24), m['white'], r, rot=(R90, 0, 0), verts=20)]
    for y in (-0.18, 0.22):
        parts.append(S.box('cradle', (0.3, 0.05, 0.14), (-0.76, y, 0.07), m['wood'], r, bevel=0.004))
    parts += D.bags(r, m, rnd, [(0.86, 0.35), (0.5, 0.66), (0.0, 0.7)], rows=2) + C.put(r, m, C.cable_drum, -0.3, 0.74, s=0.8, lying=False)
    parts += D.cable(r, m, (0.18, 0.3, 0.2), (-0.3, 0.72, 0.18), 0.12, 0.012) + C.put(r, m, L.plant, 0.62, 0.42, s=1.0) + C.put(r, m, L.ladder, 0.78, -0.2, 1.57, length=0.72, lean=0.2)
    return parts + C.put(r, m, L.slabs, 0.15, 0.55, n=4) + D.patches(r, m, rnd, [(0.0, -0.3, 0.655), (0.45, 0.0, 0.655)], face='roof')


def model(r, m, v):
    return (_reactor, _diesels, _boxed)[v](r, m, random.Random(31 + v))


SHEETS = B.sheet('generator', 2, model, height=1.2, variants=3)
