"""The flak tank (doc 189, art doc 191): a tracked hull like the tank's with a wide, flat turret carrying twin long
autocannons raised steeply, an ammo drum on each side, and a search radar dish on a mast at the turret's back. The
turret turns on its own (hull and gun sheets). Rendered once (no wear levels), camo-tinted. Forward is +Y; modelled
1.34 long, scaled by SCALE."""
import math

from kit import materials as M
from kit import paint as P
from kit import shapes as S

SET = 'army'
SCALE = 0.85
WEAR = 1  # medium, as the figures and the buggy (doc 171)
PIVOT_Z = 0.4
RAISE = math.radians(28)  # the guns' elevation
R90 = math.radians(90)


def _tracks(root, paint, rubber, metal):
    parts = []
    for side in (-1, 1):
        x = side * 0.335
        parts.append(S.box(f'track{side}', (0.2, 1.26, 0.24), (x, 0.0, 0.13), rubber, root, bevel=0.07))
        parts.append(S.box(f'fender{side}', (0.25, 1.34, 0.025), (x, 0.0, 0.27), paint, root, bevel=0.006))
        parts.append(S.box(f'skirt{side}', (0.02, 1.0, 0.11), (side * 0.445, -0.02, 0.2), paint, root, bevel=0.004))
        for i in range(5):
            parts.append(S.cyl(f'wheel{side}{i}', 0.075, 0.03, (side * 0.44, -0.46 + i * 0.23, 0.09), metal, root,
                               rot=(0.0, R90, 0.0), verts=14))
    return parts


def _hull(root, paint, metal, lamp, stencil):
    parts = [
        S.prism('lower_hull', [(-0.62, 0.08), (0.58, 0.08), (0.64, 0.2), (-0.62, 0.2)], 0.48, (0, 0, 0), paint, root),
        S.prism('upper_hull', [(-0.64, 0.2), (0.66, 0.2), (0.4, 0.36), (-0.6, 0.37)], 0.86, (0, 0, 0), paint, root,
                bevel=0.02),
        S.box('engine_deck', (0.5, 0.28, 0.03), (0.0, -0.44, 0.38), metal, root, bevel=0.005),
        S.box('generator', (0.22, 0.14, 0.1), (0.2, -0.5, 0.43), paint, root, bevel=0.01),
    ]
    for i in range(5):
        parts.append(S.box(f'grille{i}', (0.44, 0.018, 0.012), (0.0, -0.54 + i * 0.045, 0.4), metal, root, bevel=0.0))
    for side in (-1, 1):
        parts.append(S.cyl(f'exhaust{side}', 0.035, 0.12, (side * 0.22, -0.66, 0.3), metal, root,
                           rot=(R90, 0.0, 0.0), verts=10))
        parts.append(S.cyl(f'lamp{side}', 0.03, 0.03, (side * 0.3, 0.58, 0.3), lamp, root,
                           rot=(math.radians(-70), 0.0, 0.0), verts=10))
        parts.append(S.box(f'stow{side}', (0.12, 0.3, 0.1), (side * 0.37, -0.38, 0.42), paint, root, bevel=0.01))
        parts.append(S.text(f'num{side}', '31', (side * 0.432, -0.05, 0.27), 0.11, stencil, root,
                            rot=(R90, 0.0, math.radians(90 * side))))
    return parts


def _guns(troot, paint, metal):
    z = PIVOT_Z + 0.16
    out = []
    for side in (-1, 1):
        x = side * 0.13
        long = 0.62
        cy, cz = math.cos(RAISE), math.sin(RAISE)
        mid = (x, 0.2 + cy * long / 2, z + cz * long / 2)
        out.append(S.cyl(f'barrel{side}', 0.022, long, mid, metal, troot, rot=(R90 + RAISE, 0, 0), verts=10))
        tip = (x, 0.2 + cy * long, z + cz * long)
        out.append(S.cyl(f'flash_hider{side}', 0.032, 0.08, tip, metal, troot, rot=(R90 + RAISE, 0, 0), verts=10))
        out.append(S.box(f'cradle{side}', (0.07, 0.24, 0.1), (x, 0.18, z), paint, troot, bevel=0.012,
                         rot=(RAISE, 0, 0)))
        out.append(S.cyl(f'drum{side}', 0.1, 0.1, (side * 0.31, -0.02, PIVOT_Z + 0.14), paint, troot,
                         rot=(0, R90, 0), verts=18))
    return out


def _turret(troot, paint, metal, dish):
    z = PIVOT_Z
    parts = [
        S.cyl('ring', 0.27, 0.04, (0, 0, z + 0.01), metal, troot, verts=24),
        S.prism('turret', [(-0.3, z), (0.24, z), (0.3, z + 0.07), (0.2, z + 0.18), (-0.28, z + 0.19)], 0.56, (0, 0, 0),
                paint, troot, bevel=0.02),
        S.box('sight_box', (0.1, 0.1, 0.08), (-0.18, 0.08, z + 0.23), paint, troot, bevel=0.01),
        S.box('sight_glass', (0.07, 0.01, 0.04), (-0.18, 0.135, z + 0.24), M.glass(), troot, bevel=0.004),
        S.cyl('mast', 0.02, 0.26, (0, -0.24, z + 0.32), metal, troot, verts=8),
        S.cyl('dish', 0.14, 0.02, (0, -0.25, z + 0.48), dish, troot, rot=(math.radians(70), 0, 0), verts=20, r2=0.06),
        S.box('dish_arm', (0.02, 0.06, 0.02), (0, -0.2, z + 0.46), metal, troot, bevel=0.003),
        S.cyl('antenna', 0.005, 0.5, (0.2, -0.22, z + 0.45), metal, troot, verts=6, bevel=0.0),
    ]
    return parts + _guns(troot, paint, metal)


def build():
    hroot = S.root('flak_tank')
    hroot.scale = (SCALE, SCALE, SCALE)
    M.set_reference(hroot)
    paint = P.unit_paint('flak_paint', WEAR)
    metal, rubber = M.gun_metal(), M.rubber()
    lamp = M.light('flak_lamp', (1.0, 0.85, 0.55), 3.0)
    stencil = M.plain('stencil', (0.78, 0.74, 0.62), rough=0.8)
    dish = M.plain('radar_dish', (0.34, 0.35, 0.33), rough=0.45, metal=0.4)
    hull = _tracks(hroot, paint, rubber, metal) + _hull(hroot, paint, metal, lamp, stencil)
    troot = S.root('flak_turret')
    troot.parent = hroot
    return {'root': hroot, 'turret_root': troot, 'hull': hull, 'turret': _turret(troot, paint, metal, dish)}


SHEETS = [
    {'name': 'flak_tank_hull', 'part': 'hull', 'dirs': 16, 'ortho': 2.9, 'target': (0.4, 0.1, 0.25),
     'preview_angle': 35.0, 'mask': True, 'px': 96},
    {'name': 'flak_tank_gun', 'part': 'turret', 'dirs': 16, 'ortho': 2.9, 'target': (0.4, 0.1, 0.25),
     'pivot': (0.0, 0.0, PIVOT_Z * SCALE), 'mask': True, 'px': 96},
]
