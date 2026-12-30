"""The pump (docs 148, 237), 2 × 2, over a fuel vent, in three looks: a nodding pump jack seen side-on with two tanks; a drill
derrick of steel lattice with an engine at its foot; a pump house in a tin shed with a big lying tank. All of them drip:
drums, jerrycans, hoses and buckets stand about."""
import math
import random

from kit import build as B
from kit import camp as C
from kit import camp_life as L
from kit import dress as D
from kit import shapes as S

SET = 'army'
R90 = math.radians(90)


def _beam(r, mat):
    """The beam runs along X so the camera sees the jack's profile; the head is at +X (west after the turn)."""
    parts = [S.box('grating', (1.3, 0.5, 0.04), (0.05, 0.1, 0.03), mat['metal'], r, bevel=0.005)]
    for side in (-1, 1):
        parts.append(S.box(f'aframe{side}', (0.06, 0.06, 0.82), (0.0, 0.1 + side * 0.12, 0.42), mat['metal'], r, rot=(side * 0.2, 0, 0), bevel=0.008))
    parts.append(S.box('beam', (1.2, 0.1, 0.12), (0.05, 0.1, 0.84), mat['sand'], r, rot=(0, math.radians(8), 0)))
    horse = S.prism('horse', [(-0.1, -0.22), (0.12, -0.14), (0.16, 0.1), (0.02, 0.16), (-0.1, 0.12)], 0.12, (0.7, 0.1, 0.88), mat['crimson'], r, axis='Y')
    parts += [horse, S.cyl('rod', 0.012, 0.62, (0.82, 0.1, 0.4), mat['steel'], r, verts=6), S.cyl('wellhead', 0.1, 0.22, (0.82, 0.1, 0.11), mat['rust'], r, verts=14)]
    for side in (-1, 1):
        parts.append(S.box(f'crank{side}', (0.42, 0.05, 0.12), (-0.42, 0.1 + side * 0.17, 0.4), mat['metal'], r, rot=(0, math.radians(-35), 0)))
        parts.append(S.box(f'weight{side}', (0.26, 0.08, 0.22), (-0.58, 0.1 + side * 0.17, 0.25), mat['stripes'], r, rot=(0, math.radians(-35), 0)))
    return parts + [S.box('motor', (0.3, 0.3, 0.24), (-0.62, 0.1, 0.14), mat['green'], r, bevel=0.02), S.cyl('motor_wheel', 0.13, 0.04, (-0.62, 0.27, 0.16), mat['steel'], r, rot=(R90, 0, 0), verts=18)]


def _valve(r, m, x, y, z):
    parts = [S.cyl('valve', 0.08, 0.02, (x, y, z), m['crimson'], r, rot=(R90, 0, 0), verts=16, bevel=0.004), S.cyl('valve_stem', 0.015, 0.12, (x, y - 0.05, z), m['steel'], r, rot=(R90, 0, 0), verts=6)]
    return parts + [S.cyl('valve_hole', 0.05, 0.024, (x, y, z), m['black'], r, rot=(R90, 0, 0), verts=12, bevel=0.0)]


def _jack(r, m, rnd):
    parts = _beam(r, m)
    for k, x in enumerate((-0.45, 0.35)):
        parts += [S.cyl(f'tank{k}', 0.22, 0.6, (x, -0.55, 0.32), m['sand' if k else 'tin'], r, verts=22), S.sphere(f'tank_top{k}', 0.22, (x, -0.55, 0.62), m['sand' if k else 'tin'], r, scale=(1, 1, 0.35)),
                  S.cyl(f'band{k}', 0.225, 0.06, (x, -0.55, 0.47), m['stripes'], r, verts=22),
                  S.pipe(f'feed{k}', [(0.82, 0.1, 0.14), (0.82, -0.2, 0.07), (x, -0.25, 0.07), (x, -0.4, 0.17)], 0.028, m['rust'], r)]
    parts += _valve(r, m, 0.55, -0.18, 0.2) + C.put(r, m, L.ladder, -0.45, -0.24, 0.0, length=0.66, lean=0.25) + D.fan(r, m, 0.35, -0.55, 0.68, 0.08)
    parts += C.put(r, m, C.drums, -0.62, 0.64, 0.4, n=4) + C.put(r, m, C.jerrycans, 0.02, 0.62, -0.2, n=4) + C.put(r, m, C.bucket, 0.62, 0.3) + C.put(r, m, C.bucket, 0.92, 0.32, s=0.8)
    parts += C.put(r, m, L.pipes, 0.55, 0.72, 0.12, 0.8) + C.put(r, m, L.lamp_post, -0.94, -0.2, 0.4, 0.95) + C.put(r, m, C.planks, 0.25, 0.48, 0.05, 0.75, n=5, length=0.4)
    return parts + [B.sign(r, 'FUEL', (0.35, -0.32, 0.3), 0.09, m)]


def _derrick(r, m, rnd):
    parts = D.lattice(r, m, 0.1, -0.15, 0.36, 0.09, 1.25, bays=5) + [S.box('crown', (0.26, 0.26, 0.05), (0.1, -0.15, 1.27), m['stripes'], r, bevel=0.005), S.sphere('lamp_top', 0.035, (0.1, -0.15, 1.33), m['red'], r, seg=10)]
    parts += [S.cyl('drill', 0.022, 1.2, (0.1, -0.15, 0.62), m['steel'], r, verts=10), S.box('hook_block', (0.1, 0.08, 0.14), (0.1, -0.15, 0.9), m['yellow'], r, bevel=0.01), S.cyl('turntable', 0.16, 0.07, (0.1, -0.15, 0.14), m['rust'], r, verts=18)]
    for i in range(7):
        parts.append(S.box('deck', (0.12, 0.86, 0.03), (0.1 + (i - 3) * 0.125, -0.12, 0.1), m['plank' if i % 3 else 'wood'], r, bevel=0.004, rot=(0, 0, rnd.uniform(-0.03, 0.03))))
    parts += D.posts(r, m, [(-0.3, -0.5, 0.1), (0.5, -0.5, 0.1), (-0.3, 0.27, 0.1), (0.5, 0.27, 0.1)], rad=0.035)
    parts += [S.box('winch', (0.3, 0.24, 0.24), (-0.6, -0.1, 0.16), m['green'], r, bevel=0.02), S.cyl('winch_drum', 0.1, 0.26, (-0.38, -0.1, 0.2), m['rust'], r, rot=(R90, 0, 0), verts=16)] + D.chimney(r, m, -0.68, -0.18, 0.28, 0.4, 0.028)
    parts += D.cable(r, m, (-0.38, -0.1, 0.3), (0.1, -0.15, 1.25), 0.02, 0.006) + D.cradle_tank(r, m, 0.78, -0.3, 0.2, 0.85, 'sand') + D.duct(r, m, [(0.16, -0.0, 0.12), (0.16, 0.4, 0.1), (0.78, 0.4, 0.1), (0.78, 0.1, 0.2)], 0.03, 'rust')
    parts += _valve(r, m, 0.48, 0.45, 0.2) + C.put(r, m, L.pipes, -0.5, 0.66, 0.1, 0.95, n=6) + C.put(r, m, C.drum, 0.86, 0.66, mat='crimson') + C.put(r, m, C.drum, 0.62, 0.78, 0.3, mat='rust', lying=True)
    return parts + C.put(r, m, C.sacks, -0.72, 0.32, 0.4, 0.75) + C.put(r, m, L.tools, 0.12, 0.72, s=0.75) + D.bulbs(r, m, (-0.25, 0.2, 0.55), (0.9, 0.35, 0.48), 5, 0.05) + D.posts(r, m, [(0.9, 0.35, 0.5)], rad=0.014)


def _house(r, m, rnd):
    parts = D.gable(r, m, m['plank'], m['tin'], 0.28, -0.22, 1.0, 0.8, 0.42, 0.26) + D.door(r, m, 0.5, 0.2, 0.2, 0.34, open_=True) + D.window(r, m, 0.12, 0.2, 0.25, 0.2, 0.12)
    parts += D.chimney(r, m, 0.55, -0.35, 0.55, 0.4) + D.patches(r, m, rnd, [(0.0, 0.215, 0.12)]) + D.cradle_tank(r, m, -0.62, -0.15, 0.24, 1.15, 'white') + [S.cyl('band_t', 0.245, 0.08, (-0.62, 0.12, 0.31), m['stripes'], r, rot=(R90, 0, 0), verts=24, bevel=0.0)]
    parts += D.duct(r, m, [(-0.62, 0.44, 0.3), (-0.62, 0.58, 0.3), (-0.3, 0.58, 0.12), (0.2, 0.58, 0.12), (0.2, 0.2, 0.12)], 0.035, 'rust') + _valve(r, m, -0.12, 0.64, 0.22) + _valve(r, m, -0.62, 0.62, 0.3)
    parts += [S.box('gauge', (0.12, 0.05, 0.12), (-0.3, 0.6, 0.3), m['white'], r, bevel=0.008), S.cyl('post_gauge', 0.012, 0.3, (-0.3, 0.6, 0.15), m['steel'], r, verts=6, bevel=0.0)]
    parts += C.put(r, m, C.drums, 0.78, 0.55, 1.9, n=5) + C.put(r, m, C.jerrycans, 0.3, 0.74, 0.1, n=5) + C.put(r, m, C.bucket, -0.05, 0.72) + C.put(r, m, L.ladder, -0.9, -0.1, R90, length=0.55, lean=0.3)
    return parts + C.put(r, m, L.plant, 0.24, 0.33) + C.put(r, m, L.scrap, -0.55, 0.84, s=0.9) + D.aerials(r, m, 0.7, -0.2, 0.62, rnd, 2) + C.put(r, m, C.tyres, 0.05, 0.42, 0.0, 0.55, n=1)


def model(r, m, v):
    return (_jack, _derrick, _house)[v](r, m, random.Random(61 + v))


SHEETS = B.sheet('pump', 2, model, height=1.3, variants=3)
