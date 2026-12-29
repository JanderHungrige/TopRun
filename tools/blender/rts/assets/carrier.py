"""The infantry carrier (doc 189, art doc 191): a long, low tracked box with a steep glacis, six road wheels a side
under side skirts, a rear ramp with its hinges and a door, two roof hatches, firing ports along the sides, stowage and
smoke dischargers, and a small MG cupola in the middle of the roof that turns on its own (the hull and gun sheets, like the
buggy's). Rendered once (no wear levels), camo-tinted. Forward is +Y; modelled 1.44 long, scaled by SCALE."""
import math

from kit import materials as M
from kit import paint as P
from kit import shapes as S

SET = 'army'
SCALE = 0.82
WEAR = 1  # medium, as the figures and the buggy (doc 171)
PIVOT_Z = 0.46  # the cupola's ring over the hull's middle (turrets turn about it), in the model's own units
R90 = math.radians(90)


def _tracks(root, paint, rubber, metal):
    parts = []
    for side in (-1, 1):
        x = side * 0.33
        parts.append(S.box(f'track{side}', (0.19, 1.36, 0.22), (x, 0.0, 0.12), rubber, root, bevel=0.07))
        parts.append(S.box(f'skirt{side}', (0.025, 1.24, 0.13), (side * 0.435, 0.0, 0.2), paint, root, bevel=0.005))
        for i in range(6):
            parts.append(S.cyl(f'wheel{side}{i}', 0.07, 0.03, (side * 0.43, -0.52 + i * 0.205, 0.08), metal, root,
                               rot=(0, R90, 0), verts=14))
        parts.append(S.cyl(f'sprocket{side}', 0.08, 0.04, (side * 0.42, 0.62, 0.15), metal, root, rot=(0, R90, 0),
                           verts=12))
    return parts


def _hull(root, paint, metal, lamp, glass):
    parts = [
        S.prism('hull', [(-0.72, 0.1), (0.6, 0.1), (0.74, 0.22), (0.5, 0.44), (-0.72, 0.46)], 0.84, (0, 0, 0), paint,
                root, bevel=0.02),
        S.box('ramp', (0.6, 0.04, 0.32), (0, -0.735, 0.28), paint, root, bevel=0.01),
        S.box('ramp_door', (0.2, 0.012, 0.22), (0.12, -0.758, 0.3), paint, root, bevel=0.005),
        S.box('engine_grille', (0.3, 0.26, 0.02), (-0.24, 0.32, 0.455), metal, root, bevel=0.004,
              rot=(math.radians(-14), 0, 0)),
        S.box('trim_vane', (0.62, 0.03, 0.12), (0, 0.66, 0.26), paint, root, bevel=0.006,
              rot=(math.radians(30), 0, 0)),
    ]
    for side in (-1, 1):
        parts.append(S.cyl(f'hinge{side}', 0.03, 0.08, (side * 0.24, -0.74, 0.12), metal, root, rot=(0, R90, 0),
                           verts=10))
        parts.append(S.box(f'hatch{side}', (0.26, 0.28, 0.025), (side * 0.17, -0.42, 0.47), paint, root, bevel=0.008))
        parts.append(S.cyl(f'lamp{side}', 0.03, 0.03, (side * 0.3, 0.6, 0.3), lamp, root,
                           rot=(math.radians(-60), 0, 0), verts=10))
        parts.append(S.box(f'stow{side}', (0.08, 0.5, 0.1), (side * 0.38, -0.3, 0.5), paint, root, bevel=0.01))
        for i in range(3):
            parts.append(S.cyl(f'port{side}{i}', 0.025, 0.02, (side * 0.425, -0.45 + i * 0.28, 0.34), metal, root,
                               rot=(0, R90, 0), verts=10))
            parts.append(S.cyl(f'smoke{side}{i}', 0.02, 0.07, (side * (0.3 + i * 0.03), 0.46, 0.5), metal, root,
                               rot=(math.radians(-55), 0, math.radians(side * 25)), verts=8))
        parts.append(S.box(f'periscope{side}', (0.06, 0.04, 0.04), (side * 0.12 - 0.2, 0.46, 0.47), glass, root,
                           bevel=0.006))
    parts.append(S.cyl('antenna', 0.006, 0.55, (-0.34, -0.6, 0.74), metal, root, verts=6, bevel=0.0))
    return parts


def _gear(root, canvas, stencil):
    olive = M.plain('gear_olive', (0.2, 0.22, 0.12), rough=0.8)
    parts = [
        S.cyl('tarp', 0.06, 0.5, (0, -0.62, 0.52), canvas, root, rot=(0, R90, 0), verts=14),
        S.box('ammo', (0.14, 0.1, 0.08), (-0.3, 0.04, 0.5), olive, root, bevel=0.006),
        S.box('jerry', (0.08, 0.06, 0.13), (0.34, -0.66, 0.5), olive, root, bevel=0.008),
    ]
    for side in (-1, 1):
        parts.append(S.text(f'num{side}', '14', (side * 0.449, 0.12, 0.2), 0.1, stencil, root,
                            rot=(R90, 0, math.radians(90 * side))))
    return parts


def _cupola(troot, paint, metal, glass):
    x, y, z = 0.0, 0.0, PIVOT_Z
    return [
        S.cyl('ring', 0.12, 0.03, (x, y, z), metal, troot, verts=20),
        S.cyl('cupola', 0.1, 0.1, (x, y, z + 0.06), paint, troot, verts=16, r2=0.085),
        S.box('mg_box', (0.08, 0.2, 0.07), (x + 0.07, y + 0.08, z + 0.13), metal, troot, bevel=0.008),
        S.cyl('mg_barrel', 0.011, 0.28, (x + 0.07, y + 0.3, z + 0.13), metal, troot, rot=(R90, 0, 0), verts=8),
        S.box('mg_can', (0.06, 0.06, 0.06), (x + 0.14, y + 0.02, z + 0.12), paint, troot, bevel=0.006),
        S.box('vision', (0.1, 0.02, 0.03), (x - 0.02, y + 0.09, z + 0.1), glass, troot, bevel=0.004),
    ]


def build():
    hroot = S.root('carrier')
    hroot.scale = (SCALE, SCALE, SCALE)
    M.set_reference(hroot)
    paint = P.unit_paint('carrier_paint', WEAR)
    metal, rubber, canvas, glass = M.gun_metal(), M.rubber(), M.canvas(), M.glass()
    lamp = M.light('carrier_lamp', (1.0, 0.85, 0.55), 3.0)
    stencil = M.plain('stencil', (0.78, 0.74, 0.62), rough=0.8)
    hull = _tracks(hroot, paint, rubber, metal) + _hull(hroot, paint, metal, lamp, glass) + _gear(hroot, canvas, stencil)
    troot = S.root('carrier_gun')
    troot.parent = hroot
    return {'root': hroot, 'turret_root': troot, 'hull': hull, 'turret': _cupola(troot, paint, metal, glass)}


SHEETS = [
    {'name': 'carrier_hull', 'part': 'hull', 'dirs': 16, 'ortho': 2.9, 'target': (0.4, 0.1, 0.25), 'preview_angle': 35.0,
     'mask': True, 'px': 96},
    {'name': 'carrier_gun', 'part': 'turret', 'dirs': 16, 'ortho': 2.9, 'target': (0.4, 0.1, 0.25),
     'pivot': (0.0, 0.0, PIVOT_Z * SCALE), 'mask': True, 'px': 96},
]
