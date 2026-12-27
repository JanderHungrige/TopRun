"""The gunship (doc 147): an armoured attack flier with a glazed nose, stub wings carrying rocket pods and a chin gun,
twin engine pods, a tail boom with a fin and skids. The rotor is drawn in code so it spins; the model has its hub.
Five wear levels, neutral paint, masks. It renders without ground; gunship_shadow is its shadow alone, lifted to the
flying height (AIR_RISE, doc 145). Forward is +Y."""
import math

from kit import materials as M
from kit import paint as P
from kit import shapes as S

SCALE = 0.8
FLY = 1.175
LEVELS = P.LEVELS
SET = 'army'
R90 = math.radians(90)


def _body(root, paint, metal, glass):
    parts = [S.sphere('fuselage', 0.3, (0, 0.05, 0.3), paint, root, scale=(0.75, 1.75, 0.8), seg=24),
             S.sphere('canopy', 0.2, (0, 0.42, 0.38), glass, root, scale=(0.75, 1.3, 0.75), seg=20),
             S.sphere('nose', 0.13, (0, 0.62, 0.26), paint, root, scale=(0.9, 1.2, 0.8), seg=16),
             S.cyl('boom', 0.08, 0.9, (0, -0.8, 0.36), paint, root, rot=(R90, 0, 0), verts=14, r2=0.045),
             S.box('fin', (0.03, 0.22, 0.3), (0, -1.22, 0.5), paint, root, rot=(math.radians(-15), 0, 0), bevel=0.01),
             S.box('tailplane', (0.42, 0.12, 0.025), (0, -1.12, 0.38), paint, root, bevel=0.005),
             S.cyl('tail_rotor', 0.12, 0.015, (0.04, -1.25, 0.52), metal, root, rot=(0, R90, 0), verts=18, bevel=0.0),
             S.cyl('mast', 0.05, 0.14, (0, 0.0, 0.62), metal, root, verts=12),
             S.cyl('hub', 0.09, 0.05, (0, 0.0, 0.7), metal, root, verts=14)]
    for side in (-1, 1):
        parts.append(S.cyl(f'engine{side}', 0.085, 0.4, (side * 0.18, -0.12, 0.5), paint, root, rot=(R90, 0, 0),
                           verts=14))
        parts.append(S.cyl(f'exhaust{side}', 0.06, 0.08, (side * 0.2, -0.34, 0.5), metal, root, rot=(R90, 0, 0),
                           verts=12))
        parts.append(S.pipe(f'skid{side}', [(side * 0.24, 0.45, 0.04), (side * 0.24, -0.45, 0.04)], 0.018, metal, root))
        for y in (0.25, -0.25):
            parts.append(S.pipe(f'strut{side}{y}', [(side * 0.24, y, 0.04), (side * 0.14, y, 0.2)], 0.014, metal, root))
    return parts


def _weapons(root, paint, metal, level):
    parts = []
    for side in (-1, 1):
        parts.append(S.box(f'wing{side}', (0.38, 0.2, 0.03), (side * 0.36, 0.0, 0.3), paint, root,
                           rot=(0, side * math.radians(-6), 0), bevel=0.008))
        parts.append(S.cyl(f'pod{side}', 0.07, 0.32, (side * 0.48, 0.04, 0.22), metal, root, rot=(R90, 0, 0), verts=14))
        parts.append(S.cyl(f'pod_face{side}', 0.068, 0.01, (side * 0.48, 0.2, 0.22), M.plain('pod_holes', (
            0.03, 0.03, 0.03)), root, rot=(R90, 0, 0), verts=14, bevel=0.0))
        if level < 4 or side < 0:
            parts.append(S.cyl(f'missile{side}', 0.03, 0.34, (side * 0.3, 0.06, 0.24), paint, root, rot=(R90, 0, 0),
                               verts=10))
    parts.append(S.box('chin', (0.12, 0.12, 0.08), (0, 0.5, 0.12), metal, root, bevel=0.015))
    parts.append(S.cyl('chin_gun', 0.018, 0.24, (0, 0.66, 0.1), metal, root, rot=(R90, 0, 0), verts=8))
    return parts


def build(level=2):
    root = S.root('gunship')
    root.scale = (SCALE, SCALE, SCALE)
    M.set_reference(root)
    paint = P.unit_paint('gs_paint', level)
    parts = _body(root, paint, M.gun_metal(), M.glass()) + _weapons(root, paint, M.gun_metal(), level)
    return {'root': root, 'hull': parts}


SHEETS = [
    {'name': 'gunship', 'dirs': 16, 'ortho': 2.6, 'target': (0.0, -0.15, 0.3), 'catcher': False, 'mask': True,
     'preview_angle': 35.0},
    {'name': 'gunship_shadow', 'dirs': 16, 'ortho': 3.6, 'target': (1.1, 0.3, 0.0), 'shadow_only': True, 'lift': FLY,
     'samples': 32, 'once': True},
]
