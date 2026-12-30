"""The armoury (docs 148, 237), 2 × 2, in three looks: a reinforced workshop with two shutters and a jib crane; a magazine
under earth and sandbags behind steel doors; a smithy with a forge under a tin roof. Shells, barrels and crates everywhere,
most of them well away from the fire."""
import math
import random

from kit import build as B
from kit import camp as C
from kit import camp_life as L
from kit import dress as D
from kit import shapes as S

SET = 'army'
R90 = math.radians(90)


def _shells(o, m, rnd, n=7):
    """Big shells standing in two rows."""
    parts = []
    for i in range(n):
        x, y = (i % 4 - 1.5) * 0.09 + (i // 4) * 0.04, (i // 4) * -0.09
        parts += [S.cyl('case', 0.034, 0.17, (x, y, 0.085), m['yellow'], o, verts=12), S.cyl('nose', 0.034, 0.1, (x, y, 0.22), m['olive' if i % 3 else 'crimson'], o, verts=12, r2=0.006, bevel=0.0)]
    return parts


def _barrels(o, m, rnd, n=4):
    """Gun barrels on a rack."""
    parts = [S.box('rack', (0.04, 0.32, 0.18), (x, 0, 0.09), m['wood'], o, bevel=0.004) for x in (-0.3, 0.3)]
    for i in range(n):
        y = (i - (n - 1) / 2) * 0.08
        parts += [S.cyl('gunbarrel', 0.024, 0.9, (rnd.uniform(-0.03, 0.03), y, 0.2), m['black' if i % 2 else 'steel'], o, rot=(0, R90, 0), verts=12), S.cyl('brake', 0.034, 0.08, (0.44, y, 0.2), m['black'], o, rot=(0, R90, 0), verts=12, bevel=0.004)]
    return parts


def _bomb(o, m, rnd):
    """One very big bomb on a small trolley."""
    parts = [S.cyl('bomb', 0.1, 0.42, (0, 0, 0.18), m['olive'], o, rot=(0, R90, 0), verts=20, bevel=0.03), S.sphere('bomb_nose', 0.1, (0.21, 0, 0.18), m['crimson'], o, scale=(1.1, 1, 1), seg=18), S.cyl('bomb_ring', 0.103, 0.03, (0.1, 0, 0.18), m['yellow'], o, rot=(0, R90, 0), verts=20, bevel=0.0)]
    for a in (0, R90):
        parts.append(S.box('fin', (0.12, 0.24, 0.008), (-0.24, 0, 0.18), m['olive'], o, bevel=0.0, rot=(a + 0.78, 0, 0)))
    for x in (-0.12, 0.12):
        for y in (-0.09, 0.09):
            parts.append(S.cyl('castor', 0.04, 0.025, (x, y, 0.04), m['rubber'], o, rot=(R90, 0, 0), verts=12))
    return parts + [S.box('trolley', (0.36, 0.17, 0.02), (0, 0, 0.08), m['yellow'], o, bevel=0.003)]


def _shop(r, m, rnd):
    parts = [S.frustum('shop', (1.5, 1.05), (1.3, 0.85), 0.0, 0.77, (0, -0.25, 0), m['paint'], r), S.frustum('shop_roof', (1.3, 0.85), (1.25, 0.8), 0.77, 0.82, (0, -0.25, 0), m['tin'], r, bevel=0.01)]
    y, tilt = S.on_slope(0.275, 0.175, 0.0, 0.77, 0.3)
    for k, x in enumerate((-0.35, 0.35)):
        parts.append(S.box(f'shutter{k}', (0.5, 0.04, 0.56), (x, y + 0.02, 0.3), m['steel' if k else 'soot'], r, rot=(tilt, 0, 0)))
        for i in range(6 if k else 2):
            z = 0.06 + i * 0.09 if k else 0.44 + i * 0.09
            parts.append(S.box('slat', (0.5, 0.03, 0.02), (x, y + 0.075 - z * 0.13, z), m['steel'], r, rot=(tilt, 0, 0), bevel=0.0))
        parts.append(S.cyl(f'lamp_warn{k}', 0.03, 0.05, (x, y - 0.04, 0.68), m['red'], r, verts=10))
    parts += [B.sign(r, 'ARM-1', (0, S.on_slope(0.275, 0.175, 0.0, 0.77, 0.66)[0] + 0.008, 0.66), 0.09, m, tilt=tilt), S.cyl('jib_post', 0.045, 0.5, (0.45, -0.45, 1.05), m['stripes'], r, verts=10), S.box('jib_arm', (0.05, 0.75, 0.05), (0.45, -0.08, 1.27), m['yellow'], r, rot=(0.16, 0, 0)), S.cyl('chain', 0.006, 0.42, (0.45, 0.24, 1.12), m['black'], r, verts=6, bevel=0.0)]
    parts += C.put(r, m, _shells, 0.42, 0.24, 0.0, 0.8, z=0.0, n=4) + C.put(r, m, _bomb, -0.32, 0.62, 0.35, 1.05) + C.put(r, m, _barrels, 0.5, 0.72, 0.06, 0.8) + C.put(r, m, C.crates, 0.86, 0.12, 1.4, 0.75, n=4) + C.put(r, m, C.crate_open, -0.78, 0.4, 0.5)
    parts += D.fan(r, m, -0.4, -0.3, 0.82, 0.14) + D.chimney(r, m, -0.02, -0.45, 0.82, 0.32) + C.put(r, m, C.crates, -0.15, -0.12, 0.2, 0.55, n=2, z=0.82) + D.patches(r, m, rnd, [(0.0, 0.25, 0.16)], tilt=0.13)
    return parts + D.bags(r, m, rnd, [(-0.9, 0.62), (-0.75, 0.88), (-0.35, 0.92)], rows=2) + C.put(r, m, L.slabs, 0.05, 0.42, n=4, reach=0.24)


def _magazine(r, m, rnd):
    """The bunker: a low hut heaped with earth and sandbags, blast doors half open, a warm light far inside."""
    parts = D.hut(r, m, m['tin'], 0.0, -0.2, 0.62, 1.15, end='conc') + D.bags(r, m, rnd, [(-0.7, -0.75), (-0.72, 0.1), (-0.62, 0.42)], rows=5, size=0.11) + D.bags(r, m, rnd, [(0.7, -0.75), (0.72, 0.1), (0.62, 0.42)], rows=5, size=0.11)
    for i in range(6):
        for k in range(9 + i % 2):
            a = 0.5 + (k + 0.5 * (1 - i % 2)) * 2.15 / 9
            if rnd.random() < 0.94:
                parts.append(S.sandbag('roofbag', (math.cos(a) * 0.66, -0.68 + i * 0.125, math.sin(a) * 0.66), m['canvas' if rnd.random() > 0.1 else 'cloth'], r, rot_z=rnd.uniform(-0.2, 0.2), size=0.12))
    parts += [S.box('blast_frame', (0.62, 0.06, 0.46), (0, 0.4, 0.23), m['stripes'], r, bevel=0.005), S.box('blast_dark', (0.5, 0.06, 0.4), (0, 0.415, 0.2), m['soot'], r, bevel=0.0), S.box('blast_glow', (0.1, 0.02, 0.1), (0.05, 0.445, 0.27), m['warm'], r, bevel=0.0)]
    for s, a in ((-1, 0.9), (1, -0.5)):
        parts.append(S.box('blast_door', (0.26, 0.05, 0.4), (s * 0.36, 0.52, 0.2), m['green'], r, bevel=0.008, rot=(0, 0, s * a)))
    parts += C.put(r, m, _shells, 0.42, 0.78, 0.1, 1.0) + C.put(r, m, _bomb, -0.4, 0.8, -0.25) + C.put(r, m, C.crates, -0.85, 0.72, 0.8, 0.7, n=3) + C.put(r, m, C.crate_open, 0.86, 0.66, -0.3) + D.chimney(r, m, 0.1, -0.5, 0.6, 0.28) + D.chimney(r, m, -0.18, -0.1, 0.6, 0.2)
    return parts + C.put(r, m, C.planks, 0.0, 0.72, 0.0, 0.8, n=5, length=0.5) + C.put(r, m, L.lamp_post, 0.72, 0.45, -0.4, 0.95) + D.aerials(r, m, 0.3, -0.62, 0.58, rnd, 2)


def _forge(o, m, rnd):
    """A brick forge with a hood, glowing coals, an anvil on a stump and a quenching tub."""
    parts = [S.box('hearth', (0.36, 0.3, 0.24), (0, 0, 0.12), m['crimson'], o, bevel=0.01), S.box('coals', (0.26, 0.2, 0.03), (0, 0.02, 0.245), m['fire'], o, bevel=0.0), S.frustum('hood', (0.4, 0.34), (0.12, 0.12), 0.42, 0.62, (0, -0.02, 0), m['black'], o, bevel=0.006)]
    parts += D.chimney(o, m, 0, -0.02, 0.62, 0.55, 0.045) + [S.cyl('stump', 0.07, 0.14, (0.33, 0.16, 0.07), m['wood'], o, verts=12), S.box('anvil', (0.18, 0.06, 0.06), (0.33, 0.16, 0.17), m['steel'], o, bevel=0.012), S.cyl('tub', 0.09, 0.14, (-0.32, 0.12, 0.07), m['plank'], o, verts=14, r2=0.1), S.cyl('tub_water', 0.085, 0.006, (-0.32, 0.12, 0.135), m['black'], o, verts=14, bevel=0.0)]
    return parts


def _smithy(r, m, rnd):
    parts = C.put(r, m, C.container, -0.42, -0.35, 0.03, size=(1.05, 0.6, 0.58), mat='olive', open_door=False) + D.door(r, m, -0.6, -0.03, 0.2, 0.38, 'steel') + D.window(r, m, -0.22, -0.03, 0.36, 0.2, 0.12, shutter=True)
    parts += D.posts(r, m, [(0.2, 0.28, 0.72), (0.92, 0.28, 0.72), (0.92, -0.72, 0.6), (0.2, -0.72, 0.6)]) + D.tin_roof(r, m, rnd, 0.56, -0.38, 0.72, 0.9, 0.85, 0.12) + C.put(r, m, _forge, 0.56, 0.1, 0.0, 1.0)
    parts += C.put(r, m, _barrels, -0.42, 0.42, 0.05, 0.9) + C.put(r, m, _shells, 0.62, 0.78, -0.1, 0.95, n=8) + C.put(r, m, _bomb, -0.1, 0.8, 0.2) + C.put(r, m, L.bench, -0.72, 0.78, 0.15, 0.85) + C.put(r, m, C.crates, -0.45, -0.35, 0.3, 0.7, n=3, z=0.62)
    return parts + D.fan(r, m, -0.78, -0.35, 0.62, 0.12) + C.put(r, m, L.scrap, 0.95, 0.5, s=0.8) + D.dish(r, m, -0.1, -0.5, 0.62, 0.1, 0.3) + C.put(r, m, L.timber, 0.88, -0.1, R90, 0.6) + C.put(r, m, C.bucket, 0.18, 0.5)


def model(r, m, v):
    return (_shop, _magazine, _smithy)[v](r, m, random.Random(113 + v))


SHEETS = B.sheet('armoury', 2, model, height=1.5, variants=3)
