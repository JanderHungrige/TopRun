"""The look test's command HQ (doc 121): a sloped armoured block on a stained concrete pad, a stepped command cabin
with a lit window band, a vehicle bay with hazard stripes, roof railing, radar dish, antenna mast with a warning light,
containers, a fuel tank, a generator with pipes, floodlights and sandbags. Footprint about 4 x 3 cells.

Built facing +Y (north) and turned 180 degrees to face the camera. The camera looks straight north, so walls are
sloped or stepped: an upright east or west wall would be invisible."""
import math

from kit import materials as M
from kit import paint as P
from kit import shapes as S

OLIVE = (0.27, 0.27, 0.17)
SAND = (0.40, 0.31, 0.17)
MAIN = dict(bottom=(3.0, 2.1), top=(2.5, 1.6), z0=0.3, z1=1.3, shift_y=-0.1)


def _stripes():
    t = M.Tree('hazard')
    wave = t.node('ShaderNodeTexWave', wave_type='BANDS', bands_direction='DIAGONAL')
    wave.inputs['Scale'].default_value = 6.0
    t.link(t.coords(), 'Object', wave, 'Vector')
    m = t.ramp(wave, 'Fac', [(0.48, (0.62, 0.46, 0.05, 1)), (0.52, (0.05, 0.05, 0.04, 1))])
    t.link(m, 'Color', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.8
    return t.mat


def _front(z):
    """The main block's front wall at height z: (y, tilt)."""
    y0 = MAIN['bottom'][1] / 2
    y1 = MAIN['top'][1] / 2 + MAIN['shift_y']
    return S.on_slope(y0, y1, MAIN['z0'], MAIN['z1'], z)


def _block(r, paint, metal, conc):
    parts = [
        S.box('pad', (4.4, 3.5, 0.08), (0.0, 0.0, 0.04), conc, r, bevel=0.03),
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
    stripes = _stripes()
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


def _yard(r, paint, metal, canvas, warm):
    green = P.worn_paint('container', (0.20, 0.24, 0.16), wear=0.7, rust=0.6, dust=0.6)
    sand = P.worn_paint('hq_sand', SAND, wear=0.6, rust=0.4, dust=0.6)
    parts = [
        S.box('container1', (0.55, 1.2, 0.55), (1.9, -0.35, 0.36), green, r, bevel=0.015),
        S.box('container2', (0.55, 1.2, 0.5), (1.9, -0.3, 0.89), sand, r, bevel=0.015, rot=(0, 0, 0.06)),
        S.cyl('fuel_tank', 0.24, 0.9, (-1.88, -0.55, 0.42), paint, r, rot=(math.radians(90), 0, 0), verts=20),
        S.box('generator', (0.5, 0.45, 0.4), (-1.9, 0.45, 0.28), paint, r, bevel=0.02),
        S.cyl('gen_stack', 0.05, 0.35, (-1.98, 0.32, 0.62), metal, r, verts=10),
        S.pipe('pipe1', [(-1.65, 0.45, 0.3), (-1.55, 0.45, 0.3), (-1.55, 0.45, 0.6), (-1.42, 0.45, 0.7)], 0.035, metal, r),
        S.pipe('pipe2', [(-1.65, -0.55, 0.42), (-1.5, -0.55, 0.42), (-1.45, -0.55, 0.55)], 0.03, metal, r),
    ]
    for y in (-0.85, -0.25):
        parts.append(S.box(f'tank_cradle{y}', (0.42, 0.06, 0.2), (-1.88, y, 0.16), metal, r))
    for i in range(6):
        parts.append(S.box(f'rib1_{i}', (0.57, 0.02, 0.53), (1.9, -0.9 + i * 0.22, 0.36), green, r, bevel=0.0))
    for side, x in ((-1, -2.0), (1, 2.0)):
        parts.append(S.cyl(f'pole{side}', 0.025, 0.9, (x, 1.55, 0.5), metal, r, verts=8))
        parts.append(S.box(f'flood{side}', (0.14, 0.06, 0.08), (x, 1.53, 0.96), warm, r, rot=(math.radians(-30), 0, 0)))
    parts += S.sandbag_row('bagl', (-2.05, 1.05, 0.0), (0.0, -0.16, 0.0), 6, 0.12, canvas, r, rot_z=math.pi / 2, size=0.1)
    parts += S.sandbag_row('bagl2', (-2.05, 0.98, 0.0), (0.0, -0.16, 0.0), 5, 0.22, canvas, r, rot_z=math.pi / 2, size=0.1)
    parts += S.sandbag_row('bagr', (0.5, 1.6, 0.0), (0.16, 0.0, 0.0), 8, 0.12, canvas, r, size=0.1)
    return parts


def build():
    r = S.root('hq')
    M.set_reference(r)
    paint = P.worn_paint('hq_paint', OLIVE, wear=0.6, rust=0.45, dust=0.75)
    metal, conc, glass = M.gun_metal(), M.concrete(), M.glass()
    warm = M.light('warm', (1.0, 0.78, 0.45), 6.0)
    red = M.light('red', (1.0, 0.12, 0.08), 12.0)
    parts = _block(r, paint, metal, conc) + _bay(r, metal) + _cabin(r, paint, metal, glass, warm)
    parts += _roof(r, paint, metal, red) + _yard(r, paint, metal, M.canvas(), warm)
    return {'root': r, 'hull': parts}


SHEETS = [{'name': 'hq', 'dirs': 1, 'ortho': 8.6, 'target': (1.5, 0.3, 1.5), 'yaw': 180.0}]
