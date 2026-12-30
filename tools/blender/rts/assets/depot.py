"""The vehicle depot (docs 148, 237), 3 × 3, in three looks: a tall hangar with a roll door and a gantry crane; an open shed on
posts with a truck in pieces under it; a sail slung between two containers with an engine on a hoist. Spare tracks, wheels,
drums and half-mended things lie about."""
import math
import random

from kit import build as B
from kit import camp as C
from kit import camp_life as L
from kit import dress as D
from kit import shapes as S

SET = 'army'
R90 = math.radians(90)


def _truck(o, m, rnd, wheels=3):
    """A truck being mended: bonnet up, one corner on a block, a wheel off."""
    parts = [S.box('chassis', (0.34, 1.1, 0.06), (0, 0, 0.2), m['black'], o, bevel=0.01), S.box('cab', (0.44, 0.32, 0.3), (0, 0.2, 0.38), m['olive'], o, bevel=0.03), S.box('bonnet', (0.36, 0.3, 0.16), (0, 0.5, 0.31), m['olive'], o, bevel=0.03),
             S.box('bonnet_up', (0.34, 0.02, 0.28), (0, 0.38, 0.52), m['olive'], o, bevel=0.004, rot=(0.25, 0, 0)), S.box('motor', (0.2, 0.2, 0.08), (0, 0.5, 0.42), m['steel'], o, bevel=0.01), S.box('screen', (0.36, 0.02, 0.12), (0, 0.365, 0.44), m['black'], o, bevel=0.0),
             S.box('bed', (0.46, 0.58, 0.04), (0, -0.28, 0.27), m['plank'], o, bevel=0.004)]
    for sx in (-1, 1):
        parts.append(S.box('bed_side', (0.02, 0.58, 0.12), (sx * 0.23, -0.28, 0.33), m['olive'], o, bevel=0.003))
        parts.append(S.cyl('lamp_truck', 0.035, 0.02, (sx * 0.13, 0.66, 0.31), m['cloth'], o, rot=(R90, 0, 0), verts=12, bevel=0.0))
    for k, (sx, y) in enumerate(((-1, -0.36), (1, -0.36), (-1, 0.44), (1, 0.44))):
        if k < wheels:
            parts += [S.cyl('wheel', 0.12, 0.08, (sx * 0.2, y, 0.12), m['rubber'], o, rot=(0, R90, 0), verts=18), S.cyl('hub', 0.05, 0.09, (sx * 0.2, y, 0.12), m['steel'], o, rot=(0, R90, 0), verts=12, bevel=0.0)]
        else:
            parts += [S.box('block', (0.12, 0.14, 0.16), (sx * 0.2, y, 0.08), m['wood'], o, bevel=0.004), S.cyl('wheel', 0.12, 0.08, (sx * 0.42, y + 0.1, 0.04), m['rubber'], o, verts=18)]
    return parts


def _tracks(o, m, rnd, n=11):
    """A length of tank track laid out on the ground, its end curled up."""
    parts = []
    for i in range(n):
        lift = max(0.0, (i - n + 3) * 0.045)
        parts.append(S.box('link', (0.06, 0.17, 0.025), ((i - n / 2) * 0.068, 0.012 * math.sin(i), 0.014 + lift), m['rust' if i % 4 == 1 else 'steel'], o, bevel=0.003, rot=(0, -0.5 if lift else 0, rnd.uniform(-0.03, 0.03))))
        parts.append(S.box('link_pad', (0.026, 0.05, 0.03), ((i - n / 2) * 0.068, 0.012 * math.sin(i), 0.03 + lift), m['black'], o, bevel=0.0))
    return parts


def _hoist(o, m, rnd):
    """A tripod with an engine hanging from a chain."""
    parts = [S.pipe('post_hoist', [(math.cos(a) * 0.34, math.sin(a) * 0.34, 0), (0, 0, 0.95)], 0.018, m['steel'], o) for a in (0.5, 2.6, 4.7)]
    return parts + [S.cyl('chain', 0.008, 0.45, (0, 0, 0.72), m['black'], o, verts=6, bevel=0.0), S.box('hung', (0.2, 0.26, 0.16), (0, 0, 0.42), m['crimson'], o, bevel=0.015, rot=(0.08, 0.1, 0.4)),
                    S.cyl('hung_fan', 0.08, 0.02, (0.05, 0.14, 0.43), m['steel'], o, rot=(R90, 0, 0.4), verts=14), S.box('drip', (0.2, 0.2, 0.04), (0, 0, 0.02), m['black'], o, bevel=0.004)]


def _hangar(r, m, rnd):
    parts = [S.frustum('hangar', (2.15, 1.75), (1.85, 1.4), 0.0, 1.05, (-0.2, -0.35, 0), m['paint'], r, shift_y=-0.05), S.frustum('hangar_roof', (1.85, 1.4), (1.5, 1.1), 1.05, 1.2, (-0.2, -0.4, 0), m['tin'], r, bevel=0.01)]
    y, tilt = S.on_slope(0.525, 0.3, 0.0, 1.05, 0.42)
    parts += [S.box('door_frame', (1.34, 0.05, 0.9), (-0.2, y + 0.02, 0.42), m['stripes'], r, rot=(tilt, 0, 0)), S.box('door_hole', (1.2, 0.05, 0.82), (-0.2, y + 0.035, 0.39), m['soot'], r, rot=(tilt, 0, 0))]
    for i in range(4):
        parts.append(S.box('slat', (1.2, 0.04, 0.085), (-0.2, y - 0.015 - i * 0.02, 0.5 + i * 0.09), m['steel'], r, rot=(tilt, 0, 0), bevel=0.008))
    parts.append(B.sign(r, 'DEPOT-4', (-0.2, S.on_slope(0.525, 0.3, 0.0, 1.05, 0.95)[0] + 0.008, 0.95), 0.11, m, tilt=tilt))
    parts += C.put(r, m, _truck, -0.2, 0.72, 0.1, 0.95) + D.fan(r, m, -0.75, -0.45, 1.2, 0.17) + D.fan(r, m, -0.25, -0.45, 1.2, 0.17) + D.chimney(r, m, 0.35, -0.7, 1.15, 0.35) + D.patches(r, m, rnd, [(-1.02, 0.44, 0.35), (0.62, 0.38, 0.7)], tilt=0.21)
    for k, y2 in enumerate((-0.9, 0.8)):
        parts.append(S.box(f'crane_post{k}', (0.08, 0.08, 1.2), (1.22, y2, 0.6), m['stripes'], r, bevel=0.005))
    parts += [S.box('crane_beam', (0.1, 1.85, 0.12), (1.22, -0.05, 1.24), m['yellow'], r, bevel=0.01), S.cyl('chain', 0.008, 0.6, (1.22, 0.25, 0.9), m['black'], r, verts=6, bevel=0.0), S.box('hung', (0.22, 0.3, 0.16), (1.22, 0.25, 0.55), m['green'], r, bevel=0.015, rot=(0, 0.06, 0.3))]
    parts += C.put(r, m, C.drums, -1.18, 0.72, 0.4, n=5) + C.put(r, m, C.tyres, 0.72, 0.92, 0.2, 1.0) + C.put(r, m, _tracks, -0.75, 1.24, 0.1) + C.put(r, m, L.bench, 0.72, 0.5, 0.1, 0.9) + C.put(r, m, L.scrap, 1.18, 1.1, s=1.2, n=12)
    return parts + C.put(r, m, C.bottles, -1.25, 0.1, 0.4, 0.9) + C.put(r, m, L.ladder, 0.9, 0.05, R90, length=1.0, lean=0.24) + B.flood(r, 'flood', (-1.36, 1.15, 0.85), m) + C.put(r, m, L.pipes, 1.2, -0.45, R90, 0.9)


def _shed(r, m, rnd):
    parts = D.posts(r, m, [(x, y, h) for x in (-1.05, -0.35, 0.35, 1.05) for y, h in ((-1.05, 0.86), (0.05, 1.02))], rad=0.03) + D.tin_roof(r, m, rnd, 0, -0.5, 0.98, 2.35, 1.3, 0.14, 'crimson')
    parts += [S.box('back', (2.1, 0.03, 0.75), (0, -1.05, 0.38), m['plank'], r, bevel=0.0), S.box('beam_shed', (2.3, 0.05, 0.06), (0, 0.06, 1.02), m['wood'], r, bevel=0.004)]
    parts += C.put(r, m, _truck, -0.62, 0.1, 0.05) + C.put(r, m, _truck, 0.22, -0.25, -0.12, wheels=2) + C.put(r, m, _hoist, 0.95, 0.35, 0.2) + C.put(r, m, L.bench, -0.15, 1.02, 0.12) + C.put(r, m, C.tyres, 0.52, 0.8, 0.2, 1.05)
    parts += C.put(r, m, _tracks, 0.72, 1.24, -0.06, n=13) + C.put(r, m, C.drums, -1.22, 0.82, 0.9, n=4) + C.put(r, m, C.bottles, 0.78, -0.55, 0.2) + C.put(r, m, L.scrap, -0.72, 1.12, s=1.2, n=12) + C.put(r, m, C.crates, 1.12, -0.2, 0.3, 0.85, n=3)
    parts += C.put(r, m, C.container, -1.1, -0.35, R90 + 0.08, size=(1.0, 0.42, 0.45), mat='rust', open_door=True) + D.bulbs(r, m, (-1.05, 0.08, 0.98), (1.05, 0.08, 0.98), 9, 0.1) + D.chimney(r, m, 0.9, -0.8, 0.85, 0.4)
    return parts + C.put(r, m, C.jerrycans, 0.12, 0.72, 0.2) + C.put(r, m, L.plant, -0.35, 0.16)


def _sail(r, m, rnd):
    parts = C.put(r, m, C.container, -0.95, -0.3, R90 + 0.03, size=(1.7, 0.55, 0.6), mat='olive', open_door=True) + C.put(r, m, C.container, 0.95, -0.35, R90 - 0.04, size=(1.7, 0.55, 0.6), mat='blue') + C.put(r, m, C.container, 0.98, -0.5, R90 + 0.05, z=0.62, size=(1.2, 0.5, 0.5), mat='sand')
    for mat, xa, xb, z, y1 in (('tarp', -0.95, 0.12, 0.7, 0.3), ('canvas', -0.1, 0.75, 0.86, 0.12)):
        parts.append(L._cloth('sail', ((xa, -1.1, z + 0.03), (xb, -1.1, z + 0.12), (xb, y1, z + 0.08), (xa, y1, z)), m[mat], r, sag=0.05, cuts=14))
    parts.append(L._cloth('sail_patch', ((-0.62, -0.6, 0.735), (-0.35, -0.64, 0.755), (-0.33, -0.36, 0.75), (-0.6, -0.33, 0.73)), m['tarp2'], r, sag=-0.01, cuts=4))
    for x, y, z in ((-0.95, 0.3, 0.7), (0.75, 0.12, 0.94)):
        parts.append(S.pipe('guy_sail', [(x, y, z), (x * 1.25, y + 0.55, 0.0)], 0.006, m['rope'], r))
    parts += C.put(r, m, _truck, -0.12, 0.05, 0.06, 1.05) + C.put(r, m, _hoist, -0.6, 0.92, 0.4, 0.95) + C.put(r, m, _tracks, 0.42, 1.2, 0.12, n=12) + C.put(r, m, L.bench, 0.36, 0.76, -0.1) + C.put(r, m, C.tyres, 0.98, 0.82, 0.4, 1.1, n=4)
    parts += C.put(r, m, C.drums, -1.12, 0.92, 0.3, n=4) + C.put(r, m, L.ladder, 0.66, 0.1, R90, length=0.75, lean=0.3) + D.fan(r, m, -0.95, -0.7, 0.64, 0.14) + D.aerials(r, m, 1.05, -0.85, 1.14, rnd, 3) + C.put(r, m, C.tarp_load, -0.95, -0.12, 0.2, 0.9, z=0.64)
    parts += D.bulbs(r, m, (-0.95, 0.32, 0.66), (0.75, 0.32, 0.88), 8, 0.12) + C.put(r, m, L.scrap, -0.1, 1.2, s=1.1) + C.put(r, m, C.bottles, 0.44, 0.35, 0.1, 0.8, n=3) + B.flood(r, 'flood', (1.32, 0.45, 0.9), m)
    return parts + D.patches(r, m, rnd, [(0.95, 0.2, 0.655)], face='roof') + C.put(r, m, L.plant, 0.95, 0.2, z=0.64)


def model(r, m, v):
    return (_hangar, _shed, _sail)[v](r, m, random.Random(97 + v))


SHEETS = B.sheet('depot', 3, model, height=1.7, variants=3)
