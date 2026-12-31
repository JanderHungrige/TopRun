"""The cannon tower (docs 149, 237), 2 × 2, in three looks: a concrete tower patched and sandbagged; a steel lattice with
armour plates hung round its head; a crib of logs filled with earth. All end at the same height, where a boxy cannon turret
with a long barrel turns in 16 directions (tower_gun). Built for the camera in the south (-y).

Kept for later (doc 255): the side that faces the camera, as our enemies' would if the army ever fights another army of
people. The game does not load it; its pictures lie in ../later/facing/. The game's own is assets/tower.py, from behind."""
import math
import random

from kit import build as B
from kit import camp as C
from kit import camp_life as L
from kit import dress as D
from kit import materials as M
from kit import shapes as S

SET = 'army'
TOP = 1.15
PIVOT_Z = TOP + 0.05
R90 = math.radians(90)


def _head(m, r):
    return [S.cyl('ring', 0.5, 0.06, (0, 0, TOP + 0.02), m['metal'], r, verts=28)]


def _front(r):
    """A holder turned to the camera, for the pieces that face +y."""
    return C.holder(r, (0, 0, 0), math.pi)


def _concrete(r, m, rnd):
    f = _front(r)
    parts = [S.frustum('plinth', (1.5, 1.5), (1.38, 1.38), 0.0, 0.2, (0, 0, 0), m['conc'], r), S.frustum('tower', (1.15, 1.15), (0.92, 0.92), 0.2, TOP, (0, 0, 0), m['conc'], r, bevel=0.012)] + _head(m, r)
    y, tilt = S.on_slope(-0.575, -0.46, 0.2, TOP, 0.85)
    for x in (-0.25, 0.25):
        parts += [S.box('slit', (0.22, 0.03, 0.05), (x, y - 0.005, 0.85), m['soot'], r, rot=(tilt, 0, 0), bevel=0.0), S.box('slit_lid', (0.26, 0.012, 0.09), (x, y - 0.035, 0.915), m['tin'], r, rot=(-0.6, 0, 0), bevel=0.003)]
    parts.append(S.box('band', (1.0, 0.03, 0.06), (0, y - 0.03, 0.64), m['stripes'], r, rot=(tilt, 0, 0)))
    for x, z in ((-0.3, 0.42), (0.18, 0.5), (0.36, 0.3)):  # where shells have bitten
        parts.append(S.sphere('scar', rnd.uniform(0.05, 0.08), (x, -0.57 + z * 0.121, z), m['soot'], r, scale=(1.2, 0.18, 1.0), seg=9))
    parts += D.patches(f, m, rnd, [(0.12, 0.535, 0.4), (-0.2, 0.55, 0.3)], tilt=-0.12) + C.put(f, m, L.ladder, 0.36, 0.72, 0.0, length=1.12, lean=0.2) + D.cable(r, m, (-0.5, -0.3, 0.75), (-0.88, -0.6, 0.02), 0.1, 0.014)
    parts += D.bags(r, m, rnd, [(-0.78, -0.35), (-0.72, -0.8), (-0.1, -0.86), (0.15, -0.86)], rows=3, size=0.11) + C.put(f, m, C.crates, -0.7, 0.62, 0.3, 0.75) + C.put(f, m, C.drum, 0.84, 0.1, mat='rust') + C.put(r, m, L.lamp_post, 0.86, 0.4, 2.6, 1.0)
    return parts + C.put(f, m, L.table, -0.2, 0.86, 0.2, 0.62)


def _steel(r, m, rnd):
    f = _front(r)
    parts = D.lattice(r, m, 0, 0, 0.6, 0.44, TOP - 0.04, 'steel', bays=3, rad=0.032) + [S.box('deck', (1.0, 1.0, 0.05), (0, 0, TOP - 0.02), m['steel'], r, bevel=0.006)] + _head(m, r)
    for i in range(3):
        for face in range(4):
            a = face * R90
            x, y = (i - 1) * 0.33, -0.53
            parts.append(S.box('plate', (0.31, 0.03, rnd.uniform(0.3, 0.42)), (x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a), TOP - 0.17), m[rnd.choice(('olive', 'tin', 'sand', 'rust'))], r, bevel=0.005, rot=(rnd.uniform(-0.03, 0.03), rnd.uniform(-0.04, 0.04), a)))
    parts += [S.frustum('foot', (0.24, 0.24), (0.17, 0.17), 0, 0.12, (sx * 0.6, sy * 0.6, 0), m['conc'], r) for sx in (-1, 1) for sy in (-1, 1)]
    parts += C.put(f, m, L.ladder, 0.12, 0.68, 0.0, length=1.12, lean=0.14) + C.put(r, m, C.container, 0.02, 0.1, 0.05, size=(0.8, 0.5, 0.46), mat='olive') + D.window(f, m, -0.22, 0.17, 0.28, 0.16, 0.12)
    parts += D.bags(r, m, rnd, [(-0.85, -0.2), (-0.8, -0.72), (-0.35, -0.88)], rows=3, size=0.11) + D.bags(r, m, rnd, [(0.3, -0.88), (0.8, -0.72), (0.84, -0.3)], rows=2, size=0.11) + C.put(f, m, C.drums, -0.62, 0.3, 0.6, 0.85, n=3) + C.put(f, m, C.crate_open, 0.62, 0.56, 0.4, 0.8)
    return parts + D.cable(r, m, (0.44, -0.44, TOP - 0.1), (0.9, -0.55, 0.02), 0.08, 0.012) + D.aerials(r, m, -0.45, 0.45, TOP, rnd, 2) + C.put(f, m, L.plant, 0.36, 0.42)


def _crib(r, m, rnd):
    """Logs laid crosswise like a well's lining, earth rammed in between."""
    f = _front(r)
    parts = [S.frustum('core', (1.04, 1.04), (0.8, 0.8), 0, TOP - 0.05, (0, 0, 0), m['stone'], r)]
    for i in range(11):
        z = 0.055 + i * 0.1
        half = 0.58 - i * 0.012
        for s in (-1, 1):
            along = i % 2 == 0
            size = half * 2 + rnd.uniform(0.1, 0.26)
            at = (rnd.uniform(-0.03, 0.03), s * half, z) if along else (s * half, rnd.uniform(-0.03, 0.03), z)
            parts.append(S.cyl('log', 0.055, size, at, m['wood' if rnd.random() < 0.6 else 'plank'], r, rot=(0, R90, 0) if along else (R90, 0, 0), verts=11))
        if i % 2:
            parts.append(S.cyl('log_face', 0.05, half * 1.9, (0, -half + 0.03, z), m['plank'], r, rot=(0, R90, 0), verts=11))
    parts += [S.box('deck_board', (0.13, 1.08, 0.03), (-0.45 + i * 0.15, 0, TOP - 0.02), m['plank'], r, bevel=0.004, rot=(0, 0, rnd.uniform(-0.03, 0.03))) for i in range(7)] + _head(m, r)
    parts += [S.box('slit', (0.5, 0.05, 0.08), (0, -0.56, 0.78), m['soot'], r, bevel=0.0), S.box('slit_sill', (0.6, 0.1, 0.03), (0, -0.59, 0.72), m['tin'], r, bevel=0.004)] + C.put(f, m, L.ladder, -0.34, 0.86, 0.0, length=1.2, lean=0.26)
    parts += D.bags(r, m, rnd, [(-0.62, -0.78), (0.0, -0.86), (0.2, -0.84)], rows=2, size=0.115) + D.bags(r, m, rnd, [(-0.5, -0.6), (-0.1, -0.62)], rows=1, size=0.09, z=0.55) + C.put(f, m, L.timber, -0.78, 0.35, R90, 0.85) + C.put(f, m, L.tools, 0.82, 0.5, 0.3, 0.9)
    return parts + C.put(r, m, L.barrow, -0.84, 0.3, 0.4, 0.85) + C.put(f, m, C.sacks, -0.72, 0.84, 0.1, 0.7) + D.bulbs(r, m, (-0.55, -0.6, 1.0), (0.6, -0.6, 0.95), 5, 0.1)


def base(r, m, v):
    return (_concrete, _steel, _crib)[v](r, m, random.Random(191 + v))


def gun(r, mat):
    z = PIVOT_Z
    return [S.frustum('turret', (0.62, 0.72), (0.5, 0.56), z, z + 0.26, (0, -0.04, 0), mat['paint'], r, shift_y=0.03),
            S.box('mantlet', (0.26, 0.1, 0.18), (0, 0.33, z + 0.13), mat['paint'], r, bevel=0.02),
            S.cyl('barrel', 0.035, 0.85, (0, 0.78, z + 0.14), mat['metal'], r, rot=(R90, 0, 0), verts=12),
            S.cyl('sleeve', 0.05, 0.22, (0, 0.46, z + 0.14), mat['metal'], r, rot=(R90, 0, 0), verts=12),
            S.box('brake', (0.1, 0.1, 0.06), (0, 1.2, z + 0.14), mat['metal'], r, bevel=0.01),
            S.cyl('hatch', 0.09, 0.03, (-0.1, -0.12, z + 0.27), mat['metal'], r, verts=14),
            S.box('sensor', (0.1, 0.12, 0.08), (0.17, 0.0, z + 0.3), mat['metal'], r, bevel=0.01),
            S.box('lens', (0.06, 0.01, 0.04), (0.17, 0.065, z + 0.3), mat['glass'], r, bevel=0.0),
            S.box('stowage', (0.5, 0.12, 0.1), (0, -0.33, z + 0.1), mat['green'], r, bevel=0.01)] + [
        S.cyl('tarp_roll', 0.05, 0.42, (0, -0.4, z + 0.2), mat['canvas'], r, rot=(0, R90, 0), verts=12), S.box('stripe', (0.51, 0.05, 0.04), (0, 0.2, z + 0.262), mat['stripes'], r, bevel=0.0),
        S.cyl('antenna', 0.006, 0.5, (-0.2, -0.25, z + 0.48), mat['metal'], r, verts=6, bevel=0.0), S.box('tooth', (0.2, 0.06, 0.05), (-0.28, 0.12, z + 0.13), mat['yellow'], r, bevel=0.01)]


build, SHEETS = B.turret('tower_facing', 2, base, gun, PIVOT_Z, 1.6, gun_ortho=3.4, gun_catcher=False, looks=3)
