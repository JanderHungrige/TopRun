"""The lab (docs 148, 237), 2 × 2, in three looks: a pale research dome with a lit band of windows; a container lab with a
glowing greenhouse tunnel; a tent laboratory under a dish as big as the tent. Bottles, specimens in crates, cables."""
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


def _glow(strength=1.6):
    return M.light('lab_glow', (0.3, 0.85, 1.0), strength)


def _specimens(o, m, rnd):
    """Glass jars with something glowing in them, on a crate."""
    parts = C.crate(o, m, rnd, size=(0.34, 0.18, 0.14), mat='white', tag=False)
    for i in range(3):
        parts += [S.cyl('jar', 0.04, 0.11, ((i - 1) * 0.1, 0, 0.2), M.light(f'jar{i}', ((0.3, 1.0, 0.4), (0.3, 0.8, 1.0), (0.9, 0.5, 1.0))[i], 0.9), o, verts=14), S.cyl('jar_lid', 0.043, 0.02, ((i - 1) * 0.1, 0, 0.265), m['steel'], o, verts=14, bevel=0.0)]
    return parts


def _big_dish(o, m, rnd, size=0.46):
    """A dish on a lattice foot, patched, its feed on three struts."""
    c = C.holder(o, (0, 0.02, 0.62))
    c.rotation_euler = (math.radians(50), 0, 0.0)
    parts = D.lattice(o, m, 0, 0, 0.17, 0.07, 0.46, bays=2) + [S.box('dish_yoke', (0.2, 0.12, 0.12), (0, 0, 0.5), m['green'], o, bevel=0.01), S.sphere('bowl', size, (0, 0, 0), m['white'], c, scale=(1, 0.22, 1), seg=30), S.cyl('bowl_rim', size * 1.0, 0.03, (0, 0.0, 0), m['steel'], c, rot=(R90, 0, 0), verts=36, bevel=0.0),
                                                              S.cyl('bowl_in', size * 0.93, 0.034, (0, 0.002, 0), m['white'], c, rot=(R90, 0, 0), verts=36, bevel=0.0)]
    for k in range(3):
        a = k * 2 * math.pi / 3 + 0.5
        parts.append(S.pipe('dish_strut', [(math.cos(a) * size * 0.8, 0.02, math.sin(a) * size * 0.8), (0, size * 0.75, 0)], 0.008, m['steel'], c))
    return parts + [S.cyl('dish_feed', 0.035, 0.08, (0, size * 0.75, 0), m['crimson'], c, rot=(R90, 0, 0), verts=12), S.box('dish_patch', (0.16, 0.012, 0.12), (-size * 0.4, 0.022, size * 0.3), m['sand'], c, bevel=0.002)]


def _dome(r, m, rnd):
    parts = [S.cyl('ring', 0.62, 0.28, (0, -0.12, 0.14), m['conc'], r, verts=32), S.cyl('band', 0.626, 0.08, (0, -0.12, 0.2), _glow(), r, verts=32)]
    for i in range(12):
        a = i * math.pi / 6
        parts.append(S.box('mullion', (0.03, 0.03, 0.1), (math.sin(a) * 0.63, -0.12 + math.cos(a) * 0.63, 0.2), m['metal'], r, rot=(0, 0, -a), bevel=0.0))
        parts.append(S.pipe('dome_rib', [(math.sin(a) * 0.6 * math.cos(t), -0.12 + math.cos(a) * 0.6 * math.cos(t), 0.29 + 0.47 * math.sin(t)) for t in (0.05, 0.35, 0.7, 1.05, 1.35)], 0.01, m['steel'], r))
    parts += [S.sphere('dome', 0.6, (0, -0.12, 0.28), m['white'], r, scale=(1, 1, 0.78), seg=32), S.cyl('dome_cap', 0.13, 0.06, (0, -0.12, 0.76), m['steel'], r, verts=16)] + D.aerials(r, m, 0.02, -0.12, 0.79, rnd, 3)
    parts += [S.frustum('annex', (0.38, 0.32), (0.34, 0.28), 0.0, 0.36, (0.0, 0.52, 0), m['paint'], r)] + D.door(r, m, 0.0, 0.67, 0.17, 0.27, 'white') + C.put(r, m, _specimens, 0.42, 0.72, -0.2) + C.put(r, m, C.bottles, -0.72, 0.42, 0.5, 0.95)
    parts += C.put(r, m, _big_dish, 0.68, -0.42, -0.4, 0.62) + D.cradle_tank(r, m, -0.76, -0.35, 0.13, 0.62, 'sand') + D.duct(r, m, [(-0.76, -0.02, 0.2), (-0.62, 0.12, 0.2), (-0.5, 0.12, 0.2)], 0.025) + C.put(r, m, C.cable_drum, -0.36, 0.76, s=0.75)
    parts += D.cable(r, m, (0.68, -0.3, 0.2), (0.42, 0.62, 0.02), 0.05) + D.cable(r, m, (-0.36, 0.7, 0.12), (-0.15, 0.6, 0.2), 0.08) + C.put(r, m, L.plant, 0.22, 0.6) + C.put(r, m, L.plant, 0.3, 0.55, 1.0, 0.8) + C.put(r, m, L.slabs, 0.02, 0.82, n=3, reach=0.18)
    return parts + D.patches(r, m, rnd, [(-0.18, 0.505, 0.1)]) + C.put(r, m, C.crates, 0.86, 0.32, 1.2, 0.65, n=3)


def _greenhouse(r, m, rnd):
    leaf_light = M.light('green_glow', (0.42, 0.85, 0.4), 0.55)
    parts = C.put(r, m, C.container, 0.1, -0.52, 0.0, size=(1.35, 0.55, 0.56), mat='white') + D.door(r, m, 0.5, -0.24, 0.2, 0.38, 'blue') + D.window(r, m, 0.12, -0.235, 0.36, 0.24, 0.13) + D.fan(r, m, 0.5, -0.55, 0.6, 0.14) + D.dish(r, m, -0.32, -0.5, 0.6, 0.17, -0.4) + D.aerials(r, m, 0.12, -0.6, 0.6, rnd, 4)
    parts.append(D._arch('tunnel', 0.34, 1.05, (-0.36, 0.28, 0), leaf_light, r))
    for i in range(7):
        parts.append(D._arch('hoop', 0.352, 0.022, (-0.36, -0.23 + i * 0.17, 0), m['steel'], r))
    for a in (0.5, 1.05, 1.57, 2.1, 2.65):
        parts.append(S.pipe('hoop_rail', [(-0.36 + math.cos(a) * 0.35, -0.24, math.sin(a) * 0.35), (-0.36 + math.cos(a) * 0.35, 0.8, math.sin(a) * 0.35)], 0.007, m['steel'], r))
    for i in range(16):
        a = rnd.uniform(0.5, 2.6)
        parts.append(S.sphere('leaf_in', rnd.uniform(0.04, 0.08), (-0.36 + math.cos(a) * 0.31, rnd.uniform(-0.15, 0.72), math.sin(a) * 0.31), m['leaf'], r, scale=(1, 1, 0.55), seg=8))
    parts += [S.box('tunnel_door', (0.2, 0.02, 0.27), (-0.36, 0.815, 0.135), m['white'], r, bevel=0.003)] + C.put(r, m, C.water_butt, 0.18, 0.12, 0.2, 0.85) + C.put(r, m, _specimens, 0.52, 0.62, -0.15) + C.put(r, m, C.bottles, 0.86, -0.02, 0.4, 0.9) + C.put(r, m, L.bench, 0.42, 0.28, 0.1, 0.85)
    for i, (x, y) in enumerate(((0.12, 0.66), (0.2, 0.72), (0.1, 0.78), (0.28, 0.8), (-0.82, 0.62), (-0.86, 0.5), (-0.8, 0.4))):
        parts += C.put(r, m, L.plant, x, y, i, 0.9)
    parts += D.duct(r, m, [(-0.05, 0.1, 0.1), (0.02, 0.02, 0.1), (0.02, -0.22, 0.12)], 0.03) + C.put(r, m, C.cable_drum, 0.86, 0.72, s=0.7, lying=False) + D.bulbs(r, m, (0.7, -0.22, 0.56), (-0.36, 0.82, 0.38), 6, 0.05)
    return parts + C.put(r, m, L.barrow, 0.8, 0.36, 0.5, 0.75) + D.patches(r, m, rnd, [(-0.12, -0.235, 0.16)])


def _tent_lab(r, m, rnd):
    parts = C.put(r, m, _big_dish, -0.42, -0.32, 0.12, 1.15) + C.put(r, m, L.tent, 0.42, 0.05, -0.05, 1.0, w=0.86, d=0.95, h=0.58, mat='cloth') + [S.box('tent_light', (0.2, 0.01, 0.22), (0.44, 0.49, 0.13), _glow(1.2), r, bevel=0.0)]
    parts += C.put(r, m, C.container, 0.5, -0.68, 0.05, size=(0.85, 0.36, 0.42), mat='white') + D.fan(r, m, 0.66, -0.68, 0.45, 0.11) + C.put(r, m, L.awning, -0.42, 0.22, 0.0, w=0.8, d=0.36, h=0.4, drop=0.06, mat='tarp2')
    parts += C.put(r, m, L.bench, -0.55, 0.46, 0.05, 0.85) + C.put(r, m, _specimens, -0.18, 0.5, 0.1, 0.9) + C.put(r, m, C.bottles, 0.9, -0.3, 0.3, 0.85, n=3) + C.put(r, m, C.cable_drum, -0.86, 0.05, s=0.85, lying=False) + C.put(r, m, C.crates, 0.86, 0.72, 0.4, 0.7, n=3)
    parts += D.cable(r, m, (-0.42, -0.3, 0.4), (0.42, -0.4, 0.55), 0.12, 0.012) + D.cable(r, m, (-0.86, 0.1, 0.15), (-0.5, -0.2, 0.05), 0.05, 0.012) + C.put(r, m, L.plant, 0.12, 0.62) + C.put(r, m, L.table, -0.32, 0.82, 0.3, 0.7) + D.aerials(r, m, 0.3, -0.7, 0.45, rnd, 4)
    return parts + [S.pipe('trench_cable', [(0.42, 0.55, 0.012), (0.3, 0.75, 0.012), (0.0, 0.66, 0.012), (-0.2, 0.55, 0.012)], 0.014, m['black'], r)] + C.put(r, m, C.jerrycans, 0.52, 0.72, 0.2, 0.9, n=3)


def model(r, m, v):
    return (_dome, _greenhouse, _tent_lab)[v](r, m, random.Random(131 + v))


SHEETS = B.sheet('lab', 2, model, height=1.5, variants=3)
