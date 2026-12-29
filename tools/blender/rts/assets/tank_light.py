"""The look test's light tank (doc 121): a worn hull on tracks and a turret that turns on its own, in five wear levels
(0 new … 4 run-down) with neutral paint the game tints with a camo scheme. Forward is +Y; the turret's pivot sits
over the hull's origin. Modelled about 1.34 cells long and scaled by SCALE (doc 121: units a little smaller)."""
import math

from kit import detail as D
from kit import materials as M
from kit import paint as P
from kit import shapes as S

SCALE = 0.85
PIVOT_Z = 0.40  # in the model's own units; in cells it is PIVOT_Z * SCALE
LEVELS = P.LEVELS
SET = 'army'
RUN_DOWN = 4


def _tracks(root, paint, rubber, metal, level):
    parts = []
    for side in (-1, 1):
        x = side * 0.335
        bent = (math.radians(7), math.radians(-14), 0.0) if level == RUN_DOWN and side < 0 else (0.0, 0.0, 0.0)
        parts.append(S.box(f'track{side}', (0.2, 1.26, 0.24), (x, 0.0, 0.13), rubber, root, bevel=0.07))
        parts.append(S.box(f'fender{side}', (0.25, 1.34, 0.025), (x, 0.0, 0.27), paint, root, bevel=0.006, rot=bent))
        if not (level == RUN_DOWN and side > 0):
            parts.append(S.box(f'skirt{side}', (0.02, 1.0, 0.11), (side * 0.445, -0.02, 0.2), paint, root, bevel=0.004))
        for i in range(5):
            y = -0.46 + i * 0.23
            parts.append(S.cyl(f'wheel{side}{i}', 0.075, 0.03, (side * 0.44, y, 0.09), metal, root,
                               rot=(0.0, math.radians(90), 0.0), verts=14))
        parts.append(S.cyl(f'sprocket{side}', 0.085, 0.04, (side * 0.43, 0.56, 0.15), metal, root,
                           rot=(0.0, math.radians(90), 0.0), verts=12))
    return parts


def _hull(root, paint, metal, canvas, stencil, level):
    parts = [
        S.prism('lower_hull', [(-0.62, 0.08), (0.58, 0.08), (0.64, 0.2), (-0.62, 0.2)], 0.48, (0, 0, 0), paint, root),
        S.prism('upper_hull', [(-0.64, 0.2), (0.66, 0.2), (0.34, 0.37), (-0.6, 0.38)], 0.86, (0, 0, 0), paint, root,
                bevel=0.02),
        S.box('engine_deck', (0.5, 0.3, 0.03), (0.0, -0.42, 0.39), metal, root, bevel=0.005),
    ]
    for i in range(6):
        parts.append(S.box(f'grille{i}', (0.46, 0.018, 0.012), (0.0, -0.53 + i * 0.045, 0.41), metal, root, bevel=0.0))
    for side in (-1, 1):
        parts.append(S.box(f'stow{side}', (0.12, 0.34, 0.1), (side * 0.37, -0.36, 0.43), paint, root, bevel=0.01))
    for i in range(4):
        parts.append(S.box(f'link{i}', (0.09, 0.03, 0.02), (-0.15 + i * 0.1, 0.5, 0.31), M.rubber(), root,
                           rot=(math.radians(-28), 0.0, 0.0), bevel=0.003))
    bags = 3 if level == RUN_DOWN else 5
    parts += S.sandbag_row('bag', (-0.27, 0.42, 0.0), (0.135, 0.0, 0.0), bags, 0.375, canvas, root, size=0.075)
    if level == RUN_DOWN:
        parts.append(S.cyl('hull_antenna', 0.006, 0.2, (0.36, -0.55, 0.5), metal, root, verts=6, bevel=0.0,
                           rot=(0.0, math.radians(35), 0.0)))
    else:
        parts.append(S.cyl('hull_antenna', 0.006, 0.5, (0.36, -0.55, 0.62), metal, root, verts=6, bevel=0.0))
    for side in (-1, 1):
        parts.append(S.text(f'num{side}', '27', (side * 0.432, -0.05, 0.27), 0.11, stencil, root,
                            rot=(math.radians(90), 0.0, math.radians(90 * side))))
    return parts


def _turret(troot, paint, metal, level):
    z = PIVOT_Z
    if level == RUN_DOWN:
        hatch = ((-0.1, -0.16, z + 0.3), (math.radians(-100), 0.0, 0.0))
    else:
        hatch = ((-0.1, -0.06, z + 0.225), (0.0, 0.0, 0.0))
    parts = [
        S.cyl('ring', 0.25, 0.04, (0, 0, z + 0.01), metal, troot, verts=24),
        S.prism('turret', [(-0.3, z), (0.22, z), (0.3, z + 0.08), (0.2, z + 0.2), (-0.26, z + 0.21), (-0.34, z + 0.1)],
                0.52, (0, 0, 0), paint, troot, bevel=0.02),
        S.box('mantlet', (0.2, 0.08, 0.13), (0.0, 0.3, z + 0.1), paint, troot, bevel=0.015),
        S.cyl('barrel', 0.03, 0.6, (0.0, 0.6, z + 0.1), metal, troot, rot=(math.radians(90), 0, 0), verts=12, r2=0.026),
        S.box('muzzle', (0.075, 0.09, 0.055), (0.0, 0.92, z + 0.1), metal, troot, bevel=0.01),
        S.cyl('hatch', 0.075, 0.035, hatch[0], paint, troot, rot=hatch[1], verts=16),
        S.box('periscope', (0.05, 0.04, 0.04), (0.09, 0.08, z + 0.23), metal, troot, bevel=0.004),
        S.box('basket', (0.4, 0.12, 0.08), (0.0, -0.36, z + 0.12), metal, troot, bevel=0.004),
        S.cyl('mg', 0.012, 0.22, (-0.1, 0.06, z + 0.3), metal, troot, rot=(math.radians(90), 0, 0), verts=6),
    ]
    for side in (-1, 1):
        for i in range(3):
            parts.append(S.cyl(f'smoke{side}{i}', 0.02, 0.07, (side * 0.27, 0.12 - i * 0.045, z + 0.16), metal, troot,
                               rot=(math.radians(-60), 0, math.radians(side * 30)), verts=8))
    return parts


def _gear(hroot, troot, canvas, stencil, metal, level):
    """What a crew adds over time: cans, an ammo box and a tarp (experienced on), welded patches, spare links and kill
    rings on the gun (veteran on)."""
    z = PIVOT_Z
    hull, turret = [], []
    if level >= 2:
        olive = M.plain('gear_olive', (0.2, 0.22, 0.12), rough=0.8)
        for side in (-1, 1):
            hull.append(S.box(f'jerry{side}', (0.08, 0.06, 0.13), (side * 0.34, -0.6, 0.35), olive, hroot, bevel=0.008))
        hull.append(S.box('ammo', (0.16, 0.1, 0.08), (0.12, -0.45, 0.45), olive, hroot, bevel=0.006))
        turret.append(S.cyl('tarp', 0.05, 0.38, (0.0, -0.36, z + 0.21), canvas, troot,
                            rot=(0.0, math.radians(90), 0.0), verts=14))
    if level >= 3:
        primer = M.plain('weld_plate', (0.17, 0.14, 0.12), rough=0.55, metal=0.3)
        hull.append(S.box('patch0', (0.22, 0.16, 0.012), (0.15, 0.5, 0.292), primer, hroot, bevel=0.003,
                          rot=(math.radians(-28), 0.0, 0.0)))
        turret.append(S.box('patch1', (0.012, 0.18, 0.1), (0.266, -0.04, z + 0.1), primer, troot, bevel=0.003))
        for i in range(3):
            turret.append(S.box(f'spare{i}', (0.014, 0.09, 0.03), (-0.268, -0.12 + i * 0.1, z + 0.09), metal, troot,
                                bevel=0.003))
            turret.append(S.cyl(f'kill{i}', 0.034, 0.012, (0.0, 0.44 + i * 0.03, z + 0.1), stencil, troot,
                                rot=(math.radians(90), 0, 0), verts=12, bevel=0.0))
    return hull, turret


def _detail(hroot, troot, paint, level):
    """Doc 217's kit: tools on the deck, tow cables, guarded headlights, kit jerrycans and exhausts with soot at the
    back, mud on the tracks and flaps, bolts, periscopes, grab rails, a pennant on the antenna, oil stains."""
    k, z = D.materials((0.28, 0.55, 0.9)), PIVOT_Z
    hull = D.shovel('shovel', hroot, (0.36, 0.12, 0.395), k) + D.pick('pick', hroot, (-0.36, 0.1, 0.395), k)
    hull += D.bolts('glacis_bolt', hroot, (-0.3, 0.345, 0.378), (0.085, 0.0, 0.0), 8, k['steel'])
    for side in (-1, 1):
        x = side * 0.437
        hull += D.tow_cable(f'cable{side}', hroot, [(x, -0.52, 0.33), (x, -0.12, 0.345), (x, 0.26, 0.33)], k)
        if not (level == RUN_DOWN and side > 0):
            hull += D.headlight(f'lamp{side}', hroot, (side * 0.3, 0.58, 0.3), k)
        hull += D.jerrycan(f'can{side}', hroot, (side * 0.12, -0.675, 0.3), k, rot_z=math.radians(90))
        hull += D.exhaust(f'exhaust{side}', hroot, (side * 0.27, -0.66, 0.24), k, length=0.08)
        hull += D.mud_flap(f'flap{side}', hroot, (side * 0.335, -0.67, 0.27), 0.2, 0.1, k)
        hull.append(S.box(f'mud{side}', (0.206, 1.22, 0.04 + 0.012 * level), (side * 0.335, 0.0, 0.03 + 0.006 * level),
                          k['mud'], hroot, bevel=0.01))
    hull += D.streak('oil0', hroot, (0.1, -0.36, 0.392), (0.06, 0.16), k['oil'])
    hull += D.streak('soot0', hroot, (0.0, -0.645, 0.3), (0.3, 0.12), k['soot'], rot=(math.radians(90), 0.0, 0.0))
    turret = D.periscope('scope_l', troot, (-0.16, 0.14, z + 0.215), k)
    turret += D.periscope('scope_r', troot, (0.17, 0.1, z + 0.215), k, rot_z=math.radians(-25))
    turret += D.bolts('mantlet_bolt', troot, (-0.075, 0.343, z + 0.155), (0.05, 0.0, 0.0), 4, k['steel'],
                      rot=(math.radians(90), 0.0, 0.0))
    for side in (-1, 1):
        turret += D.rail(f'turret_rail{side}', [(side * 0.27, -0.22, z + 0.15), (side * 0.29, -0.2, z + 0.17),
                                                (side * 0.29, 0.06, z + 0.17), (side * 0.27, 0.08, z + 0.15)], k['steel'], troot)
    turret += D.antenna('antenna', troot, (0.18, -0.2, z + 0.21), 0.55, k)
    turret += D.ammo_box('mg_ammo', troot, (-0.18, 0.04, z + 0.27), k, s=0.6)
    return hull, turret


def build(level=2):
    """The hull root (turns), the turret root (child of the hull, turns with it or alone) and their parts."""
    hroot = S.root('tank')
    hroot.scale = (SCALE, SCALE, SCALE)
    M.set_reference(hroot)
    paint = P.unit_paint('tank_paint', level)
    metal, rubber, canvas = M.gun_metal(), M.rubber(), M.canvas()
    stencil = M.plain('stencil', (0.78, 0.74, 0.62), rough=0.8)
    hull = _tracks(hroot, paint, rubber, metal, level) + _hull(hroot, paint, metal, canvas, stencil, level)
    troot = S.root('turret')
    troot.parent = hroot
    turret = _turret(troot, paint, metal, level)
    gear_hull, gear_turret = _gear(hroot, troot, canvas, stencil, metal, level)
    kit_hull, kit_turret = _detail(hroot, troot, paint, level)
    return {'root': hroot, 'turret_root': troot, 'hull': hull + gear_hull + kit_hull,
            'turret': turret + gear_turret + kit_turret}


SHEETS = [
    {'name': 'tank_hull', 'part': 'hull', 'dirs': 16, 'ortho': 2.9, 'target': (0.4, 0.1, 0.25), 'preview_angle': 35.0,
     'mask': True, 'px': 96},
    {'name': 'tank_turret', 'part': 'turret', 'dirs': 16, 'ortho': 2.9, 'target': (0.4, 0.1, 0.25),
     'pivot': (0.0, 0.0, PIVOT_Z * SCALE), 'mask': True, 'px': 96},
]
