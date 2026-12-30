"""The command HQ (docs 121, 148, 237), 3 × 3, in three looks: a sloped armoured block with a stepped command cabin, a vehicle
bay and a radar dish; the lander the regiment came down in, its ramp open and never taken off again; a compound grown out of
containers, timber and sandbags round a radio mast. Modelled 4.4 units wide and scaled by 0.65 into the footprint, so the
clutter (sized in cells) goes on at K.

Built facing +Y (north) and turned 180 degrees to face the camera. The camera looks straight north, so walls are
sloped or stepped: an upright east or west wall would be invisible."""
import math

from kit import build as B
from kit import camp as C
from kit import camp_life as L
from kit import dress as D
from kit import materials as M
from kit import shapes as S
from kit import twin

SET = 'army'
K = 1.35
R90 = math.radians(90)
MAIN = dict(bottom=(3.0, 2.1), top=(2.5, 1.6), z0=0.3, z1=1.3, shift_y=-0.1)


def _front(z):
    """The main block's front wall at height z: (y, tilt)."""
    y0 = MAIN['bottom'][1] / 2
    y1 = MAIN['top'][1] / 2 + MAIN['shift_y']
    return S.on_slope(y0, y1, MAIN['z0'], MAIN['z1'], z)


def _block(r, paint, metal, conc):
    parts = [
        S.frustum('plinth', (3.3, 2.4), (3.15, 2.25), 0.08, 0.3, (0, 0, 0), conc, r),
        S.frustum('main', MAIN['bottom'], MAIN['top'], MAIN['z0'], MAIN['z1'], (0, 0, 0), paint, r,
                  shift_y=MAIN['shift_y']),
        S.frustum('roof_cap', (2.5, 1.6), (2.4, 1.5), 1.3, 1.36, (0, -0.1, 0), metal, r, bevel=0.008),
    ]
    y, tilt = _front(0.8)
    for i, x in enumerate((0.05, 1.28)):
        parts.append(S.box(f'rib{i}', (0.09, 0.1, 1.04), (x, y + 0.03, 0.8), paint, r, rot=(tilt, 0, 0), bevel=0.012))
    for side in (-1, 1):
        for k, y in enumerate((-0.55, 0.0, 0.55)):
            parts.append(S.frustum(f'buttress{side}{k}', (0.5, 0.16), (0.06, 0.12), 0.3, 1.05,
                                   (side * 1.42, y, 0), paint, r, bevel=0.01))
    return parts


def _bay(r, metal):
    stripes = B.stripes()
    parts = [
        S.frustum('bay_box', (1.3, 0.6), (1.2, 0.5), 0.08, 0.92, (-0.7, 1.05, 0), metal, r, bevel=0.015),
        S.box('bay_frame', (1.14, 0.04, 0.74), (-0.7, 1.33, 0.46), stripes, r, bevel=0.008),
        S.box('bay_door', (0.98, 0.05, 0.64), (-0.7, 1.345, 0.41), metal, r, bevel=0.01),
        S.box('bay_roof', (1.36, 0.66, 0.05), (-0.7, 1.06, 0.95), metal, r, bevel=0.01),
    ]
    for i in range(6):
        parts.append(S.box(f'door_rib{i}', (0.98, 0.03, 0.025), (-0.7, 1.375, 0.14 + i * 0.105), metal, r, bevel=0.004))
    amber = M.light('amber', (1.0, 0.55, 0.1), 10.0)
    for side in (-1, 1):
        parts.append(S.cyl(f'beacon{side}', 0.035, 0.05, (-0.7 + side * 0.6, 1.3, 1.0), amber, r, verts=10))
    stencil = M.plain('stencil', (0.78, 0.74, 0.62), rough=0.8)
    y, tilt = _front(1.0)
    parts.append(S.text('sign', 'CMD-01', (0.68, y + 0.012, 1.0), 0.15, stencil, r,
                        rot=(math.radians(90) - tilt, 0, math.pi)))
    return parts


def _cabin(r, paint, metal, glass, warm):
    cy, z0, z1 = -0.1, 1.36, 1.92
    parts = [S.frustum('cabin', (1.5, 1.0), (1.2, 0.7), z0, z1, (0.35, cy, 0), paint, r, shift_y=-0.05)]
    y, tilt = S.on_slope(cy + 0.5, cy + 0.3, z0, z1, 1.66)
    parts.append(S.box('window', (1.2, 0.03, 0.14), (0.35, y + 0.01, 1.66), glass, r, rot=(tilt, 0, 0), bevel=0.0))
    parts.append(S.box('window_glow', (1.12, 0.02, 0.05), (0.35, y + 0.02, 1.66), warm, r, rot=(tilt, 0, 0), bevel=0.0))
    for i in range(4):
        x = -0.15 + i * 0.33
        parts.append(S.box(f'mullion{i}', (0.025, 0.04, 0.16), (x, y + 0.025, 1.66), metal, r, rot=(tilt, 0, 0)))
    parts.append(S.box('visor', (1.3, 0.12, 0.03), (0.35, y + 0.06, 1.77), metal, r, rot=(tilt, 0, 0)))
    parts += S.railing('rail', [(-1.18, -0.85), (1.18, -0.85), (1.18, 0.65), (-1.18, 0.65)], 1.36, metal, r)
    return parts


def _roof(r, paint, metal, red):
    parts = [
        S.cyl('dish_mast', 0.06, 0.4, (0.55, -0.25, 2.1), metal, r, verts=10),
        S.sphere('dish', 0.42, (0.55, -0.17, 2.4), paint, r, scale=(1.0, 0.32, 1.0), rot=(math.radians(-55), 0, 0.5)),
        S.box('dish_horn', (0.04, 0.32, 0.04), (0.55, 0.05, 2.53), metal, r, rot=(math.radians(-55), 0, 0.5)),
        S.cyl('mast', 0.045, 2.6, (-0.95, -0.6, 2.66), metal, r, verts=8, r2=0.02),
        S.cyl('mast_light', 0.055, 0.07, (-0.95, -0.6, 3.99), red, r, verts=10),
        S.pipe('guy1', [(-0.95, -0.6, 3.4), (-1.15, 0.5, 1.37)], 0.005, metal, r),
        S.pipe('guy2', [(-0.95, -0.6, 3.4), (-0.2, -0.82, 1.37)], 0.005, metal, r),
        S.box('ac1', (0.36, 0.3, 0.2), (-0.75, 0.3, 1.46), metal, r, bevel=0.02),
        S.box('ac2', (0.36, 0.3, 0.2), (-0.32, 0.3, 1.46), metal, r, bevel=0.02),
        S.box('roof_crate', (0.28, 0.22, 0.16), (1.0, 0.45, 1.44), paint, r, bevel=0.015),
        S.cyl('roof_hatch', 0.1, 0.05, (-0.6, -0.3, 1.39), paint, r, verts=16),
    ]
    for i in range(3):
        z = 2.1 + i * 0.55
        parts.append(S.box(f'mast_arm{i}', (0.3 - i * 0.06, 0.025, 0.025), (-0.95, -0.6, z), metal, r))
    for i in range(4):
        parts.append(S.box(f'fin{i}', (0.02, 0.36, 0.14), (-1.05 + i * 0.06, -0.55, 1.43), metal, r, bevel=0.0))
    return parts


def _table(o, m, rnd):
    """The map table: a map held down by mugs, a lamp over it, stools."""
    parts = [S.box('map_top', (0.5, 0.34, 0.025), (0, 0, 0.22), m['plank'], o, bevel=0.004), S.box('map', (0.42, 0.27, 0.004), (0, 0, 0.236), m['cloth'], o, bevel=0.0, rot=(0, 0, 0.05)), S.pipe('map_line', [(-0.15, -0.08, 0.24), (-0.03, 0.02, 0.24), (0.06, -0.03, 0.24), (0.16, 0.09, 0.24)], 0.005, m['crimson'], o)]
    for sx in (-1, 1):
        for sy in (-1, 1):
            parts.append(S.box('map_leg', (0.025, 0.025, 0.21), (sx * 0.22, sy * 0.14, 0.105), m['wood'], o, bevel=0.0))
        parts += C.crate(C.holder(o, (sx * 0.38, 0.05, 0), 0.3 * sx), m, rnd, size=(0.13, 0.13, 0.12), tag=False)
    return parts + [S.cyl('mug', 0.017, 0.03, (0.17, -0.09, 0.25), m['blue'], o, verts=10, bevel=0.0)]


def _old_yard(r, m, rnd):
    parts = C.put(r, m, C.container, 1.88, -0.5, R90 + 0.05, size=(1.3, 0.55, 0.55), mat='blue') + C.put(r, m, C.container, 1.9, -0.55, R90 - 0.07, z=0.56, size=(1.15, 0.5, 0.5), mat='sand')
    parts += D.cradle_tank(r, m, -1.9, -0.7, 0.24, 1.0, 'tin') + C.put(r, m, C.water_butt, -1.88, 0.25, 0.2, K) + C.put(r, m, C.drums, -1.85, 0.95, 0.4, K, n=5) + C.put(r, m, _table, 0.72, 1.93, 0.12, K)
    parts += C.put(r, m, L.awning, 0.78, 1.22, 0.0, K, w=0.85, d=0.42, h=0.56, drop=0.08, mat='tarp') + D.bags(r, m, rnd, [(-1.55, 1.75), (-1.35, 2.05), (-0.2, 2.1)], rows=2, size=0.13) + D.bags(r, m, rnd, [(1.45, 2.05), (1.85, 1.75), (1.95, 1.1)], rows=3, size=0.13)
    parts += C.put(r, m, L.slabs, -0.7, 1.72, s=K, n=6, reach=0.32) + C.put(r, m, C.crates, 1.9, 0.6, 1.3, K * 0.9) + C.put(r, m, L.signpost, -1.75, 1.6, 0.3, K) + C.put(r, m, L.ladder, 1.32, 0.95, 0.0, K, length=0.95, lean=0.2) + C.put(r, m, L.plant, -0.05, 1.42, s=K)
    parts += D.patches(r, m, rnd, [(1.05, 1.0, 0.62), (0.45, 0.93, 0.9)], tilt=0.33) + D.cable(r, m, (-0.95, -0.6, 3.3), (1.9, -0.9, 1.1), 0.35, 0.012) + D.bulbs(r, m, (-1.3, 1.36, 0.98), (1.95, 1.75, 1.0), 10, 0.18) + D.posts(r, m, [(1.95, 1.75, 1.05)], rad=0.02)
    return parts + D.flag(r, m, -1.95, 1.95, 1.9) + C.put(r, m, C.sacks, -1.75, -1.45, 0.3, K)


def _block_hq(r, m, rnd):
    o = C.holder(r, (0, 0, -B.SUNK))
    parts = _block(o, m['paint'], m['metal'], m['conc']) + _bay(o, m['metal']) + _cabin(o, m['paint'], m['metal'], m['glass'], m['warm'])
    return parts + _roof(o, m['paint'], m['metal'], m['red']) + _old_yard(r, m, rnd)


def _hull(r, m):
    """The lander: a fat armoured body on four legs, ramp down in front, engines at its corners."""
    parts = [S.frustum('belly', (1.7, 2.1), (2.3, 2.6), 0.32, 0.72, (0, -0.25, 0), m['green'], r), S.frustum('flank', (2.3, 2.6), (1.75, 2.1), 0.72, 1.32, (0, -0.25, 0), m['paint'], r), S.frustum('back', (1.75, 2.1), (1.2, 1.5), 1.32, 1.5, (0, -0.3, 0), m['paint'], r, bevel=0.01),
             S.frustum('nose', (1.15, 0.5), (0.8, 0.4), 1.0, 1.52, (0, 0.72, 0), m['paint'], r, shift_y=-0.12), S.box('screen', (0.8, 0.04, 0.2), (0, 0.885, 1.32), m['glass'], r, rot=(0.32, 0, 0), bevel=0.0), S.box('screen_glow', (0.7, 0.03, 0.04), (0, 0.925, 1.25), m['warm'], r, rot=(0.32, 0, 0), bevel=0.0)]
    parts += [S.box('screen_bar', (0.03, 0.06, 0.22), (x, 0.89, 1.32), m['metal'], r, rot=(0.32, 0, 0), bevel=0.0) for x in (-0.27, 0, 0.27)]
    parts += [S.box('gate_frame', (1.16, 0.08, 0.62), (0, 1.0, 0.72), m['stripes'], r, bevel=0.006), S.box('gate', (1.0, 0.08, 0.52), (0, 1.02, 0.7), m['soot'], r, bevel=0.0), S.box('gate_light', (0.55, 0.02, 0.04), (0, 1.065, 0.9), m['warm'], r, bevel=0.0), S.box('ramp', (0.98, 1.0, 0.05), (0, 1.5, 0.24), m['steel'], r, bevel=0.008, rot=(-0.43, 0, 0))]
    parts += [S.box('ramp_rib', (0.94, 0.03, 0.03), (0, 1.12 + i * 0.13, 0.44 - i * 0.06), m['black'], r, bevel=0.0) for i in range(7)]
    for sx in (-1, 1):
        for y in (-1.15, 0.55):
            parts += [S.cyl('engine', 0.34, 0.75, (sx * 1.38, y, 0.95), m['tin'], r, verts=24, bevel=0.03), S.cyl('intake', 0.27, 0.04, (sx * 1.38, y, 1.33), m['soot'], r, verts=24, bevel=0.0), S.cyl('nozzle', 0.24, 0.24, (sx * 1.38, y, 0.47), m['black'], r, verts=20, r2=0.31), S.cyl('engine_band', 0.348, 0.09, (sx * 1.38, y, 1.12), m['stripes'], r, verts=24, bevel=0.0),
                      S.box('engine_arm', (0.4, 0.3, 0.18), (sx * 1.1, y, 0.95), m['green'], r, bevel=0.02), S.pipe('leg', [(sx * 0.95, y * 0.9, 0.5), (sx * 1.5, y * 1.12, 0.06)], 0.05, m['steel'], r), S.cyl('foot', 0.19, 0.07, (sx * 1.52, y * 1.13, 0.035), m['rust'], r, verts=16)]
            parts += [S.box('blade', (0.5, 0.07, 0.012), (sx * 1.38, y, 1.355), m['steel'], r, bevel=0.0, rot=(0.15, 0, k * math.pi / 3)) for k in range(3)]
    for sx in (-1, 1):
        parts.append(S.prism('fin_tail', [(-0.3, 0), (0.25, 0), (-0.2, 0.62), (-0.42, 0.62)], 0.05, (sx * 0.52, -1.12, 1.42), m['crimson' if sx > 0 else 'paint'], r))
    return parts + [B.sign(r, 'CMD-01', (0, 1.045, 1.09), 0.13, m)]


def _lander(r, m, rnd):
    parts = _hull(r, m) + D.dish(r, m, -0.35, -0.55, 1.5, 0.3, 0.4) + D.fan(r, m, 0.25, -0.1, 1.5, 0.18) + D.aerials(r, m, 0.42, -0.75, 1.5, rnd, 4) + D.lattice(r, m, 0.05, -0.75, 0.13, 0.05, 1.5, bays=6, rad=0.016, z0=1.48) + [S.sphere('lamp_mast', 0.05, (0.05, -0.75, 3.02), m['red'], r, seg=10)]
    parts += D.patches(r, m, rnd, [(0.55, -0.5, 1.505), (-0.5, 0.1, 1.44)], face='roof') + C.put(r, m, C.tarp_load, -0.25, 0.2, 0.3, K * 0.9, z=1.5) + C.put(r, m, L.ladder, 1.0, 0.95, 0.0, K, length=0.95, lean=0.12)
    parts += C.put(r, m, L.awning, -1.55, 1.0, 0.0, K, w=0.8, d=0.4, h=0.55, drop=0.08, mat='tarp') + C.put(r, m, _table, -1.5, 1.72, -0.1, K) + C.put(r, m, L.tent, 1.62, 1.35, -0.15, K, w=0.62, d=0.72, h=0.46, mat='canvas') + C.put(r, m, C.crates, 0.86, 1.85, 0.3, K)
    parts += D.bags(r, m, rnd, [(-2.05, 1.95), (-1.2, 2.15), (-0.7, 2.1)], rows=3, size=0.13) + D.bags(r, m, rnd, [(2.08, 0.75), (2.12, -0.3), (2.0, -1.3)], rows=2, size=0.13) + C.put(r, m, C.drums, -2.0, 0.35, 0.3, K, n=4) + C.put(r, m, C.cable_drum, -2.0, -0.45, s=K) + C.put(r, m, L.washing, -1.9, -1.35, R90 - 0.2, K, length=0.7)
    return parts + D.flag(r, m, 0.62, 2.12, 1.9) + D.bulbs(r, m, (-0.55, 1.05, 1.05), (-2.1, 1.85, 0.7), 6, 0.12) + D.cable(r, m, (0.05, -0.75, 2.9), (2.0, 0.6, 0.05), 0.2, 0.01) + D.cable(r, m, (0.05, -0.75, 2.9), (-2.05, -0.9, 0.05), 0.2, 0.01) + C.put(r, m, L.plant, 0.62, 1.32, s=K) + C.put(r, m, L.plant, -0.62, 1.3, s=K, seed=4)


def _compound(r, m, rnd):
    parts = C.put(r, m, C.container, -0.75, -0.35, 0.02, 1.0, size=(1.75, 0.95, 0.85), mat='olive') + C.put(r, m, C.container, 0.95, -0.45, -0.03, 1.0, size=(1.55, 0.95, 0.85), mat='blue') + C.put(r, m, C.container, 0.0, -0.55, 0.04, 1.0, z=0.88, size=(1.6, 0.9, 0.7), mat='sand')
    parts += D.window(r, m, 0.42, -0.07, 1.3, 0.36, 0.2) + D.window(r, m, -0.1, -0.07, 1.3, 0.36, 0.2, shutter=True) + D.window(r, m, -1.15, 0.145, 0.5, 0.34, 0.2) + D.window(r, m, 1.35, 0.045, 0.5, 0.34, 0.2, lit=False) + D.door(r, m, 0.95, 0.05, 0.32, 0.6) + D.door(r, m, -0.45, 0.15, 0.32, 0.6, 'crimson')
    parts += [S.box('gallery', (1.9, 0.42, 0.04), (0.05, 0.1, 0.9), m['plank'], r, bevel=0.005)] + S.railing('rail', [(-0.88, -0.08), (0.98, -0.08), (0.98, 0.3), (-0.88, 0.3)], 0.92, m['steel'], r, step=0.32, height=0.22) + D.posts(r, m, [(-0.85, 0.28, 0.9), (0.05, 0.3, 0.9), (0.95, 0.28, 0.9)], rad=0.03) + C.put(r, m, L.ladder, 1.25, 0.42, 0.0, K, length=0.78, lean=0.2)
    parts += [S.frustum('cab', (0.75, 0.6), (0.85, 0.7), 1.62, 1.95, (0.32, -0.6, 0), m['glass'], r, bevel=0.005), S.box('cab_glow', (0.6, 0.02, 0.05), (0.32, -0.275, 1.74), m['warm'], r, bevel=0.0), S.frustum('cab_roof', (1.0, 0.85), (0.75, 0.6), 1.95, 2.05, (0.32, -0.6, 0), m['tin'], r)] + [S.box('cab_post', (0.03, 0.03, 0.34), (x, -0.27, 1.79), m['steel'], r, bevel=0.0, rot=(-0.14, 0, 0)) for x in (-0.05, 0.2, 0.45, 0.7)]
    parts += D.lattice(r, m, -1.35, -1.25, 0.24, 0.07, 2.7, bays=8, rad=0.024) + [S.sphere('lamp_mast', 0.055, (-1.35, -1.25, 2.76), m['red'], r, seg=10)] + D.dish(r, m, -0.55, -0.6, 1.62, 0.3, -0.4) + D.aerials(r, m, 0.6, -0.8, 2.05, rnd, 4) + D.fan(r, m, 1.35, -0.55, 0.89, 0.2) + D.fan(r, m, -1.25, -0.5, 0.89, 0.18)
    parts += [S.sphere('dish_big', 0.2, (-1.35, -1.02, 1.9), m['white'], r, scale=(1, 0.3, 1), seg=18)] + C.put(r, m, C.water_butt, 1.3, -0.1, 0.2, K * 0.8, z=0.89) + C.put(r, m, L.awning, -1.05, 0.5, 0.0, K, w=1.05, d=0.42, h=0.52, drop=0.08, mat='tarp') + C.put(r, m, _table, -1.02, 1.34, 0.1, K)
    parts += D.bags(r, m, rnd, [(-2.05, 0.6), (-1.95, 1.75), (-0.75, 2.0)], rows=4, size=0.13) + D.bags(r, m, rnd, [(0.3, 2.0), (1.6, 1.8), (2.02, 0.7)], rows=4, size=0.13) + C.put(r, m, C.planks, -0.22, 1.45, 0.05, K, n=8, length=0.75) + C.put(r, m, C.crates, 1.35, 1.2, 0.3, K) + C.put(r, m, C.crate_open, 0.62, 1.42, -0.3, K) + C.put(r, m, C.drums, 1.95, -0.75, 0.6, K, n=5)
    parts += D.cradle_tank(r, m, -2.0, -0.55, 0.22, 0.95, 'white') + D.cable(r, m, (-1.35, -1.25, 2.5), (0.3, -0.6, 2.05), 0.15, 0.01) + D.cable(r, m, (-1.35, -1.25, 2.5), (-2.1, 0.5, 0.6), 0.25, 0.01) + D.bulbs(r, m, (0.95, 0.3, 1.1), (1.95, 1.65, 0.75), 6, 0.12) + D.posts(r, m, [(1.95, 1.65, 0.8)], rad=0.02)
    return parts + D.flag(r, m, 0.32, 1.72, 2.0) + D.patches(r, m, rnd, [(-1.55, 0.14, 0.28), (0.6, -0.08, 1.12)]) + C.put(r, m, L.plant, 0.62, 0.25, s=K, z=0.92) + C.put(r, m, L.plant, 0.62, 0.22, s=K) + C.put(r, m, L.signpost, 0.05, 1.95, 0.4, K)


def model(r, m, v):
    return (_block_hq, _lander, _compound)[v](r, m, twin.rng(231 + v))


SHEETS = B.sheet('hq', 3, model, height=2.6, scale=0.65, looks=3, sisters=1)
