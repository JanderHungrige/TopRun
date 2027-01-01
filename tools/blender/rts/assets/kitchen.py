"""The field kitchen (docs 267, 273): a small four-wheeled truck that carries a stove about — a low cab in front, on the
open bed an iron range with two round boilers under their lids, its fire door glowing on the right side, a tall stack at the
back, a canvas half-roof on bows, a counter folded down on the left with bowls on it, firewood and cans lashed on. Rendered
once (no wear levels), camo-tinted. Forward is +Y; modelled 1.4 long, scaled by SCALE."""
import math

from kit import detail as D
from kit import materials as M
from kit import paint as P
from kit import shapes as S

SET = 'army'
SCALE = 0.86
WEAR = 2
R90 = math.radians(90)
BED = 0.36  # the height of the truck's bed


def _wheels(root, rubber, metal):
    parts = []
    for side in (-1, 1):
        for i, y in enumerate((-0.4, 0.42)):
            parts.append(S.cyl(f'tyre{side}{i}', 0.17, 0.14, (side * 0.33, y, 0.17), rubber, root, rot=(0, R90, 0), verts=20, bevel=0.03))
            parts.append(S.cyl(f'hub{side}{i}', 0.08, 0.15, (side * 0.33, y, 0.17), metal, root, rot=(0, R90, 0), verts=10))
            for k in range(10):  # chains for the snow
                a = k * math.pi / 5
                parts.append(S.box('chain', (0.15, 0.012, 0.02), (side * 0.33, y + math.cos(a) * 0.172, 0.17 + math.sin(a) * 0.172), metal, root, bevel=0.0, rot=(a + R90, 0, 0)))
    return parts


def _truck(root, paint, metal, glass):
    parts = [S.box('frame', (0.42, 1.32, 0.1), (0, -0.02, 0.27), metal, root, bevel=0.01), S.box('bed', (0.68, 0.84, 0.05), (0, -0.28, BED - 0.02), paint, root, bevel=0.01),
             S.prism('cab', [(0.14, 0.26), (0.66, 0.26), (0.68, 0.42), (0.5, 0.48), (0.4, 0.68), (0.14, 0.7)], 0.6, (0, 0, 0), paint, root, bevel=0.025),
             S.box('windscreen', (0.5, 0.015, 0.16), (0, 0.462, 0.585), glass, root, bevel=0.004, rot=(math.radians(26), 0, 0)),
             S.box('bumper', (0.66, 0.06, 0.08), (0, 0.72, 0.25), metal, root, bevel=0.012), S.box('grille', (0.3, 0.02, 0.1), (0, 0.685, 0.35), metal, root, bevel=0.004)]
    for side in (-1, 1):
        parts += [S.box(f'side_window{side}', (0.012, 0.17, 0.13), (side * 0.302, 0.28, 0.58), glass, root, bevel=0.003), S.box(f'mudguard{side}', (0.17, 0.4, 0.03), (side * 0.33, 0.42, 0.37), paint, root, bevel=0.01),
                  S.box(f'rear_guard{side}', (0.16, 0.36, 0.02), (side * 0.33, -0.4, 0.355), paint, root, bevel=0.006), S.box(f'mirror{side}', (0.05, 0.02, 0.07), (side * 0.36, 0.44, 0.62), metal, root, bevel=0.004)]
    return parts


def _range(root, iron, metal, k):
    """The stove on the bed: a riveted box, two boilers with lids, the fire door on the right, the stack."""
    fire = M.light('kitchen_fire', (1.0, 0.4, 0.06), 7.0)
    parts = [S.box('range', (0.44, 0.6, 0.24), (0, -0.34, BED + 0.13), iron, root, bevel=0.015), S.box('range_top', (0.48, 0.64, 0.025), (0, -0.34, BED + 0.26), metal, root, bevel=0.005),
             S.box('fire_door', (0.012, 0.16, 0.13), (0.226, -0.24, BED + 0.12), fire, root, bevel=0.0), S.box('door_open', (0.014, 0.15, 0.13), (0.28, -0.39, BED + 0.12), iron, root, bevel=0.004, rot=(0, 0, 0.9))]
    for z in (-0.03, 0.01, 0.05):
        parts.append(S.box('bar', (0.014, 0.16, 0.012), (0.232, -0.24, BED + 0.12 + z), iron, root, bevel=0.0))
    for i, y in enumerate((-0.2, -0.48)):
        parts += [S.cyl(f'boiler{i}', 0.135, 0.16, (0, y, BED + 0.34), k['steel'], root, verts=28, bevel=0.012), S.cyl(f'boiler_ring{i}', 0.145, 0.02, (0, y, BED + 0.41), metal, root, verts=28, bevel=0.0),
                  S.sphere(f'lid{i}', 0.135, (0, y, BED + 0.42), k['steel'], root, scale=(1, 1, 0.34), seg=22), S.cyl(f'knob{i}', 0.02, 0.03, (0, y, BED + 0.475), metal, root, verts=10)]
        for side in (-1, 1):
            parts.append(S.pipe(f'grip{i}{side}', [(side * 0.13, y - 0.03, BED + 0.37), (side * 0.17, y, BED + 0.38), (side * 0.13, y + 0.03, BED + 0.37)], 0.007, metal, root))
    parts += [S.cyl('stack', 0.045, 0.62, (-0.16, -0.62, BED + 0.56), iron, root, verts=14, bevel=0.0), S.cyl('stack_hat', 0.075, 0.04, (-0.16, -0.62, BED + 0.9), metal, root, verts=14, r2=0.012, bevel=0.0),
              S.cyl('stack_band', 0.052, 0.02, (-0.16, -0.62, BED + 0.62), metal, root, verts=14, bevel=0.0)]
    return parts


def _roof(root, cloth, metal):
    """The half-roof over the cook's place behind the cab, on three bows."""
    parts = []
    for y in (-0.1, 0.04, 0.16):
        parts.append(S.pipe('bow', [(-0.31, y, BED), (-0.3, y, 0.84), (0, y, 0.96), (0.3, y, 0.84), (0.31, y, BED)], 0.01, metal, root))
    pts = [(-0.33, 0.72), (-0.31, 0.85), (-0.16, 0.945), (0, 0.975), (0.16, 0.945), (0.31, 0.85), (0.33, 0.74)]
    for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
        parts.append(S.box('canopy', (math.hypot(x1 - x0, z1 - z0) + 0.012, 0.34, 0.014), ((x0 + x1) / 2, 0.02, (z0 + z1) / 2), cloth, root, bevel=0.0, rot=(0, -math.atan2(z1 - z0, x1 - x0), 0)))
    return parts


def _load(root, paint, metal, k):
    """Counter with bowls, firewood, cans, a ladle, a lantern, a spare wheel, mud and soot."""
    wood = M.plain('kitchen_wood', (0.36, 0.23, 0.12), rough=0.85, noise=0.45)
    tin = M.plain('kitchen_tin', (0.5, 0.5, 0.48), rough=0.5, metal=0.5)
    parts = [S.box('counter', (0.2, 0.56, 0.02), (-0.43, -0.34, BED + 0.12), wood, root, bevel=0.003)]
    for y in (-0.56, -0.12):
        parts.append(S.pipe('stay', [(-0.34, y, BED), (-0.5, y, BED + 0.11)], 0.007, metal, root))
    for i, y in enumerate((-0.54, -0.45, -0.34, -0.2)):
        parts.append(S.cyl(f'bowl{i}', 0.024, 0.03 + 0.02 * (i % 2), (-0.43 + 0.03 * (i % 2), y, BED + 0.15), tin, root, verts=12, r2=0.036))
    for i in range(7):
        parts.append(S.cyl(f'log{i}', 0.026, 0.3, (0.24 + 0.05 * (i % 3) - 0.05, 0.03, BED + 0.04 + 0.046 * (i // 3)), wood, root, rot=(R90, 0, 0.05 * i), verts=8))
    parts += [S.pipe('ladle', [(0.02, -0.5, BED + 0.47), (0.1, -0.56, BED + 0.62)], 0.008, metal, root), S.cyl('lantern', 0.025, 0.06, (0.27, 0.19, 0.78), M.light('kitchen_lamp', (1.0, 0.62, 0.24), 3.0), root, verts=10)]
    parts += D.jerrycan('can', root, (-0.25, -0.74, 0.4), k, 1.0) + D.jerrycan('can2', root, (-0.12, -0.74, 0.4), k, 1.0, 0.2)
    parts.append(S.cyl('spare', 0.14, 0.08, (0.16, -0.73, 0.42), M.rubber(), root, rot=(R90, 0, 0), verts=18, bevel=0.02))
    for side in (-1, 1):
        parts += D.headlight(f'lamp{side}', root, (side * 0.22, 0.7, 0.4), k)
        parts += D.streak(f'mud{side}', root, (side * 0.343, -0.1, 0.33), (0.07, 1.1), k['mud'], rot=(0, R90, 0))
    return parts


def build():
    root = S.root('kitchen')
    root.scale = (SCALE, SCALE, SCALE)
    M.set_reference(root)
    paint, cloth = P.unit_paint('kitchen_paint', WEAR), P.unit_paint('kitchen_cloth', 1, panels=False)
    metal, rubber = M.gun_metal(), M.rubber()
    iron = P.worn_paint('kitchen_iron', (0.075, 0.07, 0.066), wear=0.5, rust=0.55, dust=0.25)
    k = D.materials((0.5, 0.2, 0.1))
    hull = _wheels(root, rubber, metal) + _truck(root, paint, metal, M.glass()) + _range(root, iron, metal, k) + _roof(root, cloth, metal) + _load(root, paint, metal, k)
    return {'root': root, 'hull': hull}


SHEETS = [{'name': 'kitchen', 'dirs': 16, 'ortho': 2.9, 'target': (0.4, 0.1, 0.34), 'preview_angle': 35.0, 'mask': True, 'px': 96}]
