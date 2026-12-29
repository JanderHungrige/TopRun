"""The transport helicopter (doc 193, art doc 197): an original twin-rotor transport — a long boxy fuselage with a
faceted armoured cockpit, a low front rotor pylon and a tall rear one, both engines in one hump along the spine
between them, stub wings with drop tanks, four wheeled legs, the rear loading ramp and a winch arm by the side door. Both rotors are drawn in code
(rotor-look.ts), the model has their hubs where the code puts the discs. Rendered once, camo-tinted, without ground;
lifter_shadow is its shadow alone, lifted to the flying height. Forward is +Y."""
import math

from kit import materials as M
from kit import paint as P
from kit import shapes as S

SET = 'army'
SCALE = 0.85
FLY = 1.175
WEAR = 1
R90 = math.radians(90)
# The hubs, where rotor-look.ts draws the discs (0.62 cells forward at 0.62 up, 0.62 aft at 0.78 up), in model units.
FRONT_HUB = (0.0, 0.62 / SCALE, 0.62 / SCALE)
REAR_HUB = (0.0, -0.62 / SCALE, 0.78 / SCALE)


def _fuselage(root, paint, metal, glass, stencil):
    parts = [
        S.box('fuselage', (0.5, 1.8, 0.44), (0, -0.05, 0.31), paint, root, bevel=0.06),
        S.prism('cockpit', [(0.82, 0.1), (1.06, 0.18), (1.04, 0.32), (0.9, 0.5), (0.82, 0.52)], 0.46, (0, 0, 0), paint,
                root, bevel=0.02),
        S.box('windscreen', (0.4, 0.02, 0.12), (0, 0.985, 0.41), glass, root, bevel=0.006, rot=(math.radians(-48), 0, 0)),
        S.box('chin_glass', (0.3, 0.02, 0.08), (0, 1.055, 0.24), glass, root, bevel=0.006, rot=(math.radians(20), 0, 0)),
        S.box('ramp', (0.44, 0.3, 0.04), (0, -1.02, 0.2), paint, root, bevel=0.01, rot=(math.radians(-22), 0, 0)),
        S.box('armour_belt', (0.54, 1.3, 0.06), (0, 0.0, 0.16), paint, root, bevel=0.015),
    ]
    for side in (-1, 1):
        parts.append(S.box(f'side_glass{side}', (0.02, 0.14, 0.1), (side * 0.232, 0.9, 0.38), glass, root,
                           bevel=0.006))
        for i in range(4):
            parts.append(S.box(f'window{side}{i}', (0.02, 0.08, 0.07), (side * 0.252, 0.36 - i * 0.26, 0.38), glass,
                               root, bevel=0.006))
        parts.append(S.box(f'door{side}', (0.012, 0.22, 0.28), (side * 0.255, 0.62, 0.3), paint, root, bevel=0.004))
        parts.append(S.text(f'num{side}', '61', (side * 0.258, -0.66, 0.34), 0.1, stencil, root,
                            rot=(R90, 0, math.radians(90 * side))))
    return parts


def _pylons(root, paint, metal):
    fx, fy, fz = FRONT_HUB
    rx, ry, rz = REAR_HUB
    return [
        S.frustum('front_pylon', (0.3, 0.3), (0.16, 0.2), 0.5, fz - 0.06, (fx, fy, 0), paint, root, bevel=0.02),
        S.cyl('front_mast', 0.04, 0.1, (fx, fy, fz - 0.04), metal, root, verts=12),
        S.cyl('front_hub', 0.08, 0.05, (fx, fy, fz), metal, root, verts=14),
        S.frustum('rear_pylon', (0.36, 0.44), (0.16, 0.24), 0.5, rz - 0.06, (rx, ry, 0), paint, root, bevel=0.03,
                  shift_y=-0.06),
        S.cyl('rear_mast', 0.04, 0.1, (rx, ry, rz - 0.04), metal, root, verts=12),
        S.cyl('rear_hub', 0.08, 0.05, (rx, ry, rz), metal, root, verts=14),
    ]


def _engines(root, paint, metal):
    """Both engines in one hump along the spine between the pylons, intakes forward, exhausts turned out at the back."""
    parts = [S.box('hump', (0.36, 0.62, 0.13), (0, -0.04, 0.585), paint, root, bevel=0.04)]
    for side in (-1, 1):
        x = side * 0.09
        parts.append(S.cyl(f'intake{side}', 0.055, 0.04, (x, 0.28, 0.6), metal, root, rot=(R90, 0, 0), verts=14))
        parts.append(S.box(f'grille{side}', (0.12, 0.2, 0.012), (x, -0.08, 0.652), metal, root, bevel=0.003))
        parts.append(S.cyl(f'exhaust{side}', 0.045, 0.12, (side * 0.2, -0.36, 0.6), metal, root,
                           rot=(0, R90, math.radians(side * -30)), verts=12))
    return parts


def _gear(root, paint, metal, rubber):
    parts = []
    for side in (-1, 1):
        parts.append(S.box(f'stub_wing{side}', (0.26, 0.28, 0.035), (side * 0.37, 0.05, 0.3), paint, root,
                           bevel=0.01, rot=(0, side * math.radians(-8), 0)))
        parts.append(S.cyl(f'tank{side}', 0.06, 0.4, (side * 0.42, 0.06, 0.22), paint, root, rot=(R90, 0, 0),
                           verts=14))
        parts.append(S.sphere(f'tank_nose{side}', 0.06, (side * 0.42, 0.26, 0.22), paint, root, seg=10))
        for y in (0.6, -0.5):
            parts.append(S.pipe(f'leg{side}{y}', [(side * 0.2, y, 0.12), (side * 0.27, y, 0.05)], 0.02, metal, root))
            parts.append(S.cyl(f'wheel{side}{y}', 0.05, 0.04, (side * 0.28, y, 0.05), rubber, root, rot=(0, R90, 0),
                               verts=12))
    parts.append(S.pipe('winch_arm', [(0.25, 0.62, 0.46), (0.36, 0.62, 0.5), (0.36, 0.62, 0.42)], 0.014, metal, root))
    parts.append(S.cyl('winch', 0.03, 0.06, (0.36, 0.62, 0.4), metal, root, verts=10))
    parts.append(S.cyl('sensor', 0.045, 0.05, (0, 1.0, 0.1), metal, root, verts=12))
    return parts


def build():
    root = S.root('lifter')
    root.scale = (SCALE, SCALE, SCALE)
    M.set_reference(root)
    paint = P.unit_paint('lifter_paint', WEAR)
    metal, rubber, glass = M.gun_metal(), M.rubber(), M.glass()
    stencil = M.plain('stencil', (0.78, 0.74, 0.62), rough=0.8)
    parts = (_fuselage(root, paint, metal, glass, stencil) + _pylons(root, paint, metal) + _engines(root, paint, metal)
             + _gear(root, paint, metal, rubber))
    return {'root': root, 'hull': parts}


SHEETS = [
    {'name': 'lifter', 'dirs': 16, 'ortho': 3.1, 'target': (0.0, -0.1, 0.35), 'catcher': False, 'mask': True,
     'preview_angle': 35.0, 'px': 96},
    {'name': 'lifter_shadow', 'dirs': 16, 'ortho': 4.2, 'target': (1.1, 0.3, 0.0), 'shadow_only': True, 'lift': FLY,
     'samples': 32, 'once': True, 'px': 96},
]
