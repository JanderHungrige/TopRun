"""The mining crawler (doc 171): a squat tracked hauler, a grinder drum on an arm in front, a big ore hopper behind a
small cab, hazard stripes on the arm and an amber beacon. No gun. Rendered once (no wear levels, doc 171: the download
budget), camo-tinted. Forward is +Y; modelled about 1.2 cells long and scaled by SCALE."""
import math

from kit import materials as M
from kit import paint as P
from kit import shapes as S

SET = 'army'
SCALE = 0.85
WEAR = 1  # medium, as the figures: a sheet with less weathering packs smaller (doc 171)
R90 = math.radians(90)


def _tracks(root, paint, rubber, metal):
    parts = []
    for side in (-1, 1):
        x = side * 0.32
        parts.append(S.box(f'track{side}', (0.2, 1.08, 0.22), (x, -0.02, 0.12), rubber, root, bevel=0.07))
        parts.append(S.box(f'fender{side}', (0.24, 1.12, 0.025), (x, -0.02, 0.245), paint, root, bevel=0.006))
        for i in range(4):
            parts.append(S.cyl(f'wheel{side}{i}', 0.07, 0.03, (side * 0.425, -0.4 + i * 0.25, 0.09), metal, root,
                               rot=(0.0, R90, 0.0), verts=14))
    return parts


def _body(root, paint, metal, glass, stripe, lamp, beacon):
    parts = [
        S.prism('chassis', [(-0.56, 0.1), (0.46, 0.1), (0.52, 0.2), (-0.56, 0.22)], 0.5, (0, 0, 0), paint, root),
        S.box('cab', (0.26, 0.26, 0.24), (-0.16, 0.26, 0.36), paint, root, bevel=0.03),
        S.box('window', (0.22, 0.02, 0.1), (-0.16, 0.395, 0.4), glass, root, bevel=0.005),
        S.box('side_window', (0.02, 0.16, 0.09), (-0.295, 0.26, 0.4), glass, root, bevel=0.004),
        S.cyl('beacon', 0.035, 0.05, (-0.16, 0.24, 0.51), beacon, root, verts=12),
        S.box('engine', (0.24, 0.24, 0.16), (0.16, 0.24, 0.3), metal, root, bevel=0.02),
        S.cyl('stack', 0.03, 0.22, (0.24, 0.16, 0.45), metal, root, verts=10),
    ]
    for i in range(4):
        parts.append(S.box(f'vent{i}', (0.2, 0.015, 0.012), (0.16, 0.16 + i * 0.05, 0.385), paint, root, bevel=0.0))
    for side in (-1, 1):
        parts.append(S.cyl(f'lamp{side}', 0.028, 0.03, (side * 0.2, 0.5, 0.2), lamp, root,
                           rot=(math.radians(-70), 0, 0), verts=10))
    for k in range(3):
        parts.append(S.box(f'warn{k}', (0.06, 0.02, 0.05), (-0.18 + k * 0.18, 0.525, 0.17), stripe, root, bevel=0.0,
                           rot=(0, math.radians(40), 0)))
    return parts


def _hopper(root, paint, metal, ore):
    """An open bin heaped with ore; its walls lean out so the camera from the south sees into it."""
    y0, z0, h = -0.25, 0.24, 0.22
    parts = [S.box('hopper_floor', (0.5, 0.5, 0.03), (0, y0, z0), metal, root, bevel=0.005)]
    for side in (-1, 1):
        parts.append(S.box(f'hopper_side{side}', (0.03, 0.54, h), (side * 0.27, y0, z0 + h / 2), paint, root,
                           bevel=0.008, rot=(0, math.radians(side * 12), 0)))
        parts.append(S.box(f'hopper_end{side}', (0.56, 0.03, h), (0, y0 + side * 0.27, z0 + h / 2), paint, root,
                           bevel=0.008, rot=(math.radians(-side * 12), 0, 0)))
        parts.append(S.box(f'rib{side}', (0.035, 0.035, h), (side * 0.29, y0 + 0.1, z0 + h / 2), metal, root,
                           bevel=0.004, rot=(0, math.radians(side * 12), 0)))
    heap = [(-0.1, -0.3, 0.12), (0.1, -0.2, 0.13), (0.0, -0.36, 0.1), (0.13, -0.38, 0.09), (-0.13, -0.15, 0.1),
            (0.0, -0.22, 0.12), (-0.05, -0.42, 0.08)]
    for i, (x, y, r) in enumerate(heap):
        parts.append(S.sphere(f'ore{i}', r, (x, y, z0 + 0.16), ore, root, scale=(1.0, 0.85, 0.8), seg=4,
                              rot=(0.3 * i, 0.5 * i, 0.7 * i)))
    return parts


def _arm(root, paint, metal, stripe):
    parts = []
    for side in (-1, 1):
        parts.append(S.box(f'boom{side}', (0.05, 0.4, 0.07), (side * 0.2, 0.62, 0.22), paint, root, bevel=0.01,
                           rot=(math.radians(-14), 0, 0)))
        for k in range(3):
            parts.append(S.box(f'boomstripe{side}{k}', (0.052, 0.04, 0.072), (side * 0.2, 0.52 + k * 0.1, 0.25 - k * 0.025),
                               stripe, root, bevel=0.0, rot=(math.radians(-14), 0, 0)))
    parts.append(S.cyl('drum', 0.12, 0.42, (0, 0.84, 0.15), metal, root, rot=(0, R90, 0), verts=18))
    for k in range(8):
        a = k * math.pi / 4
        for r in range(3):
            x = -0.14 + r * 0.14 + (0.05 if k % 2 else 0.0)
            parts.append(S.box(f'tooth{k}{r}', (0.05, 0.04, 0.05),
                               (x, 0.84 + 0.13 * math.cos(a), 0.15 + 0.13 * math.sin(a)), stripe if r == 1 and k % 4 == 0
                               else metal, root, bevel=0.006, rot=(a, 0, 0)))
    parts.append(S.box('hood', (0.48, 0.12, 0.05), (0, 0.78, 0.29), paint, root, bevel=0.01,
                       rot=(math.radians(20), 0, 0)))
    return parts


def build():
    root = S.root('crawler')
    root.scale = (SCALE, SCALE, SCALE)
    M.set_reference(root)
    paint = P.unit_paint('crawler_paint', WEAR)
    metal, rubber = M.gun_metal(), M.rubber()
    stripe = M.plain('hazard', (0.85, 0.62, 0.06), rough=0.6)
    lamp = M.light('crawler_lamp', (1.0, 0.85, 0.55), 3.0)
    beacon = M.light('crawler_beacon', (1.0, 0.55, 0.08), 6.0)
    ore = M.plain('ore', (0.12, 0.5, 0.42), rough=0.3, noise=0.35)  # the desert's teal-green crystal (doc 148)
    hull = (_tracks(root, paint, rubber, metal) + _body(root, paint, metal, M.glass(), stripe, lamp, beacon)
            + _hopper(root, paint, metal, ore) + _arm(root, paint, metal, stripe))
    return {'root': root, 'hull': hull}


SHEETS = [{'name': 'crawler', 'dirs': 16, 'ortho': 2.9, 'target': (0.4, 0.1, 0.25), 'preview_angle': 35.0,
           'mask': True}]
