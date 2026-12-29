"""The ambulance (doc 171): a six-wheeled armoured box with the first-aid sign (white cross on green, ISO 7010 E003) on
both sides, the roof and the rear doors, a roof light bar with green lamps and a low cab in front. No gun. Rendered once
(no wear levels, doc 171), camo-tinted; the signs are not tinted. Forward is +Y; modelled 1.4 long, scaled by SCALE."""
import math

from kit import marks as K
from kit import detail as D
from kit import materials as M
from kit import paint as P
from kit import shapes as S

SET = 'army'
SCALE = 0.85
WEAR = 1  # medium, as the figures: a sheet with less weathering packs smaller (doc 171)
R90 = math.radians(90)


def _wheels(root, rubber, metal):
    parts = []
    for side in (-1, 1):
        for i, y in enumerate((-0.44, -0.02, 0.42)):
            parts.append(S.cyl(f'tyre{side}{i}', 0.15, 0.13, (side * 0.36, y, 0.15), rubber, root, rot=(0, R90, 0),
                               verts=18, bevel=0.03))
            parts.append(S.cyl(f'hub{side}{i}', 0.07, 0.14, (side * 0.36, y, 0.15), metal, root, rot=(0, R90, 0),
                               verts=10))
    return parts


def _hull(root, paint, metal, glass):
    parts = [
        S.prism('lower', [(-0.66, 0.16), (0.56, 0.16), (0.7, 0.3), (0.62, 0.38), (-0.66, 0.38)], 0.58, (0, 0, 0),
                paint, root, bevel=0.02),
        S.box('box', (0.64, 0.78, 0.4), (0, -0.25, 0.58), paint, root, bevel=0.03),
        S.prism('cab', [(0.12, 0.38), (0.6, 0.38), (0.4, 0.62), (0.12, 0.66)], 0.56, (0, 0, 0), paint, root,
                bevel=0.02),
        S.box('windscreen', (0.46, 0.02, 0.13), (0, 0.5, 0.52), glass, root, bevel=0.005,
              rot=(math.radians(-50), 0, 0)),
        S.box('roof_rack', (0.5, 0.6, 0.02), (0, -0.28, 0.8), metal, root, bevel=0.004),
        S.box('light_bar', (0.42, 0.07, 0.05), (0, 0.08, 0.81), metal, root, bevel=0.01),
    ]
    for side in (-1, 1):
        parts.append(S.box(f'skirt{side}', (0.02, 1.22, 0.1), (side * 0.3, 0.0, 0.3), paint, root, bevel=0.005))
        parts.append(S.box(f'locker{side}', (0.04, 0.3, 0.14), (side * 0.33, -0.3, 0.44), paint, root, bevel=0.01))
        parts.append(S.box(f'mirror{side}', (0.04, 0.02, 0.06), (side * 0.32, 0.38, 0.62), metal, root, bevel=0.004))
        parts.append(S.box(f'handle{side}', (0.03, 0.02, 0.1), (side * 0.12, -0.645, 0.55), metal, root, bevel=0.004))
    parts.append(S.box('door_seam', (0.01, 0.01, 0.34), (0, -0.642, 0.58), metal, root, bevel=0.0))
    parts.append(S.box('step', (0.4, 0.08, 0.03), (0, -0.7, 0.26), metal, root, bevel=0.005))
    return parts


def _signs(root, beacon):
    mats = K.aid_materials()
    K.first_aid('aid_left', root, (-0.322, -0.25, 0.6), 'left', 0.24, mats)
    K.first_aid('aid_right', root, (0.322, -0.25, 0.6), 'right', 0.24, mats)
    K.first_aid('aid_roof', root, (0, -0.28, 0.82), 'up', 0.3, mats)
    K.first_aid('aid_back', root, (0, -0.642, 0.66), 'back', 0.16, mats)
    return [S.cyl(f'beacon{side}', 0.03, 0.05, (side * 0.15, 0.08, 0.85), beacon, root, verts=12) for side in (-1, 1)]


def _detail(root):
    """Doc 217's kit: a bull bar, guarded headlights, a stretcher on the roof rack, rear windows, a grab rail by the
    doors, an exhaust with soot, a pennant on the antenna, mud on the tyres and along the sills."""
    k = D.materials((0.28, 0.55, 0.9))
    glass = M.glass()
    parts = D.antenna('antenna', root, (-0.26, -0.55, 0.81), 0.5, k)
    parts += D.rail('bull_bar', [(-0.26, 0.66, 0.2), (-0.24, 0.74, 0.3), (0.24, 0.74, 0.3), (0.26, 0.66, 0.2)],
                    k['steel'], root, s=1.6)
    parts += D.rail('door_rail', [(0.29, -0.64, 0.42), (0.3, -0.66, 0.44), (0.3, -0.66, 0.7), (0.29, -0.64, 0.72)],
                    k['steel'], root)
    parts += D.exhaust('exhaust', root, (0.2, -0.66, 0.2), k, length=0.08)
    for x in (-0.245, -0.165):
        parts.append(S.cyl(f'stretcher_pole{x}', 0.01, 0.58, (x, -0.28, 0.835), k['steel'], root, rot=(R90, 0, 0), verts=8))
    parts.append(S.box('stretcher_bed', (0.07, 0.5, 0.012), (-0.205, -0.28, 0.835), k['canvas'], root, bevel=0.0))
    for side in (-1, 1):
        parts += D.headlight(f'lamp{side}', root, (side * 0.22, 0.66, 0.33), k)
        parts.append(S.box(f'rear_window{side}', (0.1, 0.01, 0.08), (side * 0.19, -0.646, 0.7), glass, root, bevel=0.0))
        parts += D.streak(f'sill_mud{side}', root, (side * 0.312, 0.0, 0.3), (0.08, 1.2), k['mud'], rot=(0, R90, 0))
        for i, y in enumerate((-0.44, -0.02, 0.42)):
            parts.append(S.cyl(f'tyre_mud{side}{i}', 0.152, 0.09, (side * 0.36, y, 0.15), k['mud'], root,
                               rot=(0, R90, 0), verts=18, bevel=0.0))
    return parts


def build():
    root = S.root('ambulance')
    root.scale = (SCALE, SCALE, SCALE)
    M.set_reference(root)
    paint = P.unit_paint('ambulance_paint', WEAR)
    metal, rubber = M.gun_metal(), M.rubber()
    beacon = M.light('ambulance_beacon', (0.25, 1.0, 0.45), 6.0)
    hull = _wheels(root, rubber, metal) + _hull(root, paint, metal, M.glass()) + _detail(root) + _signs(root, beacon)
    return {'root': root, 'hull': hull}


SHEETS = [{'name': 'ambulance', 'dirs': 16, 'ortho': 2.9, 'target': (0.4, 0.1, 0.3), 'preview_angle': 35.0,
           'mask': True, 'px': 96}]
