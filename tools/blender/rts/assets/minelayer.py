"""The minelayer (doc 195, art doc 197): a low tracked hull with a boxy crew cab at the front (glazed slits, a roof
hatch), behind it an open bed with three racks of disc mines under a tarp bow, a sloping chute out of the back with a
guide plough, a marker-flag box, jerry cans and the stencil number "52". No turret. Rendered once (no wear levels),
camo-tinted. Forward is +Y; modelled 1.4 long, scaled by SCALE."""
import math

from kit import materials as M
from kit import paint as P
from kit import shapes as S

SET = 'army'
SCALE = 0.8
WEAR = 1
R90 = math.radians(90)


def _tracks(root, paint, rubber, metal):
    parts = []
    for side in (-1, 1):
        x = side * 0.32
        parts.append(S.box(f'track{side}', (0.18, 1.32, 0.2), (x, 0.0, 0.11), rubber, root, bevel=0.065))
        parts.append(S.box(f'fender{side}', (0.2, 1.36, 0.025), (x, 0.0, 0.235), paint, root, bevel=0.006))
        for i in range(5):
            parts.append(S.cyl(f'wheel{side}{i}', 0.075, 0.03, (side * 0.415, -0.48 + i * 0.24, 0.09), metal, root,
                               rot=(0, R90, 0), verts=14))
        parts.append(S.cyl(f'idler{side}', 0.07, 0.04, (side * 0.4, -0.6, 0.14), metal, root, rot=(0, R90, 0), verts=12))
    return parts


def _cab(root, paint, metal, glass, lamp):
    parts = [
        S.box('chassis', (0.62, 1.3, 0.14), (0, 0.0, 0.2), paint, root, bevel=0.02),
        S.prism('cab', [(0.2, 0.26), (0.66, 0.26), (0.7, 0.38), (0.58, 0.62), (0.2, 0.64)], 0.66, (0, 0, 0), paint, root,
                bevel=0.02),
        S.box('hatch', (0.22, 0.2, 0.025), (0.1, 0.38, 0.655), paint, root, bevel=0.008),
        S.box('vent', (0.18, 0.1, 0.02), (-0.16, 0.32, 0.645), metal, root, bevel=0.004),
        S.cyl('antenna', 0.006, 0.5, (-0.26, 0.26, 0.9), metal, root, verts=6, bevel=0.0),
    ]
    for side in (-1, 1):
        parts.append(S.box(f'slit{side}', (0.16, 0.02, 0.05), (side * 0.15, 0.625, 0.55), glass, root, bevel=0.005,
                           rot=(math.radians(-27), 0, 0)))
        parts.append(S.box(f'side_slit{side}', (0.02, 0.16, 0.05), (side * 0.331, 0.42, 0.52), glass, root,
                           bevel=0.005))
        parts.append(S.cyl(f'lamp{side}', 0.03, 0.03, (side * 0.26, 0.68, 0.34), lamp, root,
                           rot=(math.radians(-70), 0, 0), verts=10))
        parts.append(S.box(f'tow{side}', (0.05, 0.06, 0.05), (side * 0.2, 0.71, 0.24), metal, root, bevel=0.01))
    return parts


def _bed(root, paint, metal, mine, canvas, stencil):
    parts = [S.box('bed_floor', (0.62, 0.84, 0.03), (0, -0.25, 0.28), paint, root, bevel=0.006)]
    for side in (-1, 1):
        parts.append(S.box(f'bed_side{side}', (0.025, 0.84, 0.16), (side * 0.3, -0.25, 0.36), paint, root, bevel=0.005))
        parts.append(S.text(f'num{side}', '52', (side * 0.315, -0.3, 0.36), 0.09, stencil, root,
                            rot=(R90, 0, math.radians(90 * side))))
        parts.append(S.box(f'jerry{side}', (0.06, 0.1, 0.12), (side * 0.36, 0.08, 0.34), paint, root, bevel=0.008))
    for row in range(3):
        y = 0.05 - row * 0.24
        parts.append(S.box(f'rack{row}', (0.5, 0.025, 0.12), (0, y - 0.1, 0.36), metal, root, bevel=0.004))
        for i in range(4):
            x = -0.18 + i * 0.12
            parts.append(S.cyl(f'mine{row}{i}', 0.05, 0.03, (x, y, 0.32), mine, root, verts=14))
            parts.append(S.cyl(f'plate{row}{i}', 0.022, 0.012, (x, y, 0.338), metal, root, verts=10))
    for k, y in enumerate((0.1, -0.25, -0.6)):  # the tarp bows, the tarp rolled on the front one
        parts.append(S.pipe(f'bow{k}', [(-0.3, y, 0.44), (-0.22, y, 0.56), (0.22, y, 0.56), (0.3, y, 0.44)], 0.01,
                            metal, root))
    parts.append(S.cyl('tarp_roll', 0.06, 0.6, (0, 0.12, 0.6), canvas, root, rot=(0, R90, 0), verts=14))
    parts.append(S.box('flag_box', (0.14, 0.18, 0.1), (0.18, -0.58, 0.48), paint, root, bevel=0.008))
    for i in range(3):
        parts.append(S.cyl(f'flag_pole{i}', 0.005, 0.22, (0.14 + i * 0.04, -0.58, 0.62), metal, root, verts=5,
                           bevel=0.0))
    return parts


def _chute(root, paint, metal):
    tilt = math.radians(28)
    parts = [S.box('chute', (0.18, 0.44, 0.03), (0, -0.82, 0.2), metal, root, bevel=0.006, rot=(tilt, 0, 0))]
    for side in (-1, 1):
        parts.append(S.box(f'chute_rail{side}', (0.015, 0.44, 0.06), (side * 0.095, -0.82, 0.22), metal, root,
                           bevel=0.004, rot=(tilt, 0, 0)))
        parts.append(S.pipe(f'plough_arm{side}', [(side * 0.2, -0.66, 0.22), (side * 0.16, -0.98, 0.06)], 0.014,
                            metal, root))
    parts.append(S.box('plough', (0.42, 0.05, 0.08), (0, -1.0, 0.05), paint, root, bevel=0.01,
                       rot=(math.radians(-20), 0, 0)))
    return parts


def build():
    root = S.root('minelayer')
    root.scale = (SCALE, SCALE, SCALE)
    M.set_reference(root)
    paint = P.unit_paint('minelayer_paint', WEAR)
    metal, rubber, canvas, glass = M.gun_metal(), M.rubber(), M.canvas(), M.glass()
    lamp = M.light('minelayer_lamp', (1.0, 0.85, 0.55), 3.0)
    stencil = M.plain('stencil', (0.78, 0.74, 0.62), rough=0.8)
    mine = M.plain('mine_drab', (0.2, 0.21, 0.13), rough=0.7)
    hull = (_tracks(root, paint, rubber, metal) + _cab(root, paint, metal, glass, lamp)
            + _bed(root, paint, metal, mine, canvas, stencil) + _chute(root, paint, metal))
    return {'root': root, 'hull': hull}


SHEETS = [{'name': 'minelayer', 'dirs': 16, 'ortho': 2.9, 'target': (0.4, 0.1, 0.25), 'preview_angle': 35.0,
           'mask': True, 'px': 96}]
