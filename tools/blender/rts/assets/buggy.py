"""The scout buggy (doc 171): an open long-travel frame on four big wheels with a roll cage, a driver, a flare tube and
a gunner's MG on a ring in the middle, behind the driver, that turns on its own (the hull and gun sheets, like the tank's). Rendered once
(no wear levels, doc 171), camo-tinted. Forward is +Y; modelled 1.2 long, scaled by SCALE."""
import math

from kit import figure as F
from kit import detail as D
from kit import materials as M
from kit import paint as P
from kit import shapes as S

SET = 'army'
SCALE = 0.8
WEAR = 1  # medium, as the figures: a sheet with less weathering packs smaller (doc 171)
PIVOT_Z = 0.5
R90 = math.radians(90)


def _wheels(root, rubber, metal):
    parts = []
    for side in (-1, 1):
        for i, y in enumerate((-0.38, 0.4)):
            parts.append(S.cyl(f'tyre{side}{i}', 0.17, 0.14, (side * 0.38, y, 0.17), rubber, root, rot=(0, R90, 0),
                               verts=18, bevel=0.04))
            parts.append(S.cyl(f'hub{side}{i}', 0.07, 0.15, (side * 0.38, y, 0.17), metal, root, rot=(0, R90, 0),
                               verts=10))
            parts.append(S.box(f'arm{side}{i}', (0.26, 0.05, 0.04), (side * 0.25, y, 0.2), metal, root, bevel=0.006,
                               rot=(0, math.radians(side * -14), 0)))
            parts.append(S.cyl(f'shock{side}{i}', 0.02, 0.24, (side * 0.27, y - 0.06, 0.3), metal, root, verts=8,
                               rot=(math.radians(-20), math.radians(side * 30), 0)))
    return parts


def _frame(root, paint, metal, lamp, flare_tip):
    parts = [
        S.prism('tub', [(-0.52, 0.16), (0.46, 0.16), (0.62, 0.28), (0.5, 0.34), (-0.5, 0.34)], 0.42, (0, 0, 0),
                paint, root, bevel=0.02),
        S.box('nose', (0.36, 0.2, 0.06), (0, 0.5, 0.36), paint, root, bevel=0.015, rot=(math.radians(-16), 0, 0)),
        S.box('engine', (0.3, 0.24, 0.14), (0, -0.4, 0.42), metal, root, bevel=0.02),
        S.box('spare_rack', (0.34, 0.06, 0.04), (0, -0.56, 0.5), metal, root, bevel=0.005),
        S.cyl('spare', 0.13, 0.1, (0, -0.6, 0.44), M.rubber(), root, rot=(R90, 0, 0), verts=16, bevel=0.03),
        S.box('seat', (0.16, 0.14, 0.06), (-0.1, 0.16, 0.3), M.canvas(), root, bevel=0.02),
    ]
    cage = [(-0.2, 0.3, 0.34), (-0.2, 0.22, 0.74), (-0.2, -0.28, 0.74), (-0.2, -0.4, 0.34)]
    for side in (-1, 1):
        pts = [(side * abs(x) + 0.0, y, z) for x, y, z in cage]
        parts.append(S.pipe(f'cage{side}', pts, 0.018, metal, root))
        parts.append(S.cyl(f'lamp{side}', 0.035, 0.04, (side * 0.14, 0.6, 0.42), lamp, root,
                           rot=(math.radians(-70), 0, 0), verts=10))
    parts.append(S.cyl('cross_front', 0.018, 0.4, (0, 0.22, 0.74), metal, root, rot=(0, R90, 0), verts=8))
    parts.append(S.cyl('cross_back', 0.018, 0.4, (0, -0.28, 0.74), metal, root, rot=(0, R90, 0), verts=8))
    for i, x in enumerate((0.16, 0.22)):
        parts.append(S.cyl(f'flare_tube{i}', 0.03, 0.2, (x, -0.42, 0.56), metal, root, rot=(math.radians(-30), 0, 0),
                           verts=10))
        parts.append(S.cyl(f'flare_tip{i}', 0.031, 0.02, (x, -0.37, 0.65), flare_tip, root,
                           rot=(math.radians(-30), 0, 0), verts=10))
    return parts


def _driver(root):
    d, _ = F.build('buggy_driver')
    d['root'].parent = root
    d['root'].scale = (0.36, 0.36, 0.36)
    d['root'].location = (-0.1, 0.16, 0.3 - F.HIP_Z * 0.36)
    F.apply(d, {'hip-1': (80, 0, 6), 'hip1': (80, 0, -6), 'knee-1': (-80, 0, 0), 'knee1': (-80, 0, 0),
                'shoulder-1': (60, 0, -10), 'shoulder1': (60, 0, 10), 'elbow-1': (30, 0, 0), 'elbow1': (30, 0, 0),
                'chest': (6, 0, 0)})
    return [o for o in d['root'].children_recursive if o.type == 'MESH']


def _gun(troot, paint, metal):
    z = PIVOT_Z
    return [
        S.cyl('ring', 0.13, 0.03, (0, 0, z), metal, troot, verts=20),
        S.cyl('post', 0.025, 0.24, (0, 0, z + 0.12), metal, troot, verts=8),
        S.box('shield', (0.2, 0.03, 0.14), (0, 0.1, z + 0.24), paint, troot, bevel=0.01),
        S.box('receiver', (0.06, 0.26, 0.07), (0, 0.06, z + 0.27), metal, troot, bevel=0.008),
        S.cyl('barrel', 0.012, 0.3, (0, 0.33, z + 0.28), metal, troot, rot=(R90, 0, 0), verts=8),
        S.box('ammo_can', (0.07, 0.08, 0.07), (0.07, 0.02, z + 0.24), paint, troot, bevel=0.006),
        S.box('grips', (0.12, 0.03, 0.03), (0, -0.09, z + 0.27), metal, troot, bevel=0.004),
    ]


def _detail(root, troot):
    """Doc 217's kit: lamps on the roll cage, jerrycans on the back, sandbags on the floor, a shovel on the engine
    lid, a pennant on the whip, mud on the tyres and up the sides; bolts on the gun shield."""
    k = D.materials((0.28, 0.55, 0.9))
    parts = D.antenna('whip', root, (-0.2, -0.28, 0.76), 0.6, k)
    parts += D.shovel('shovel', root, (0.0, -0.42, 0.5), k)
    parts += S.sandbag_row('floor_bag', (0.06, 0.3, 0.0), (0.0, 0.1, 0.0), 2, 0.35, k['canvas'], root, size=0.06)
    for side in (-1, 1):
        parts += D.headlight(f'cage_lamp{side}', root, (side * 0.12, 0.24, 0.762), k, s=0.8,
                             rot=(math.radians(-60), 0, 0))
        parts += D.jerrycan(f'can{side}', root, (side * 0.25, -0.47, 0.43), k)
        parts += D.streak(f'side_mud{side}', root, (side * 0.212, 0.0, 0.22), (0.09, 0.9), k['mud'], rot=(0, R90, 0))
        for i, y in enumerate((-0.38, 0.4)):
            parts.append(S.cyl(f'tyre_mud{side}{i}', 0.173, 0.1, (side * 0.38, y, 0.17), k['mud'], root,
                               rot=(0, R90, 0), verts=18, bevel=0.0))
    gun = D.bolts('shield_bolt', troot, (-0.075, 0.117, PIVOT_Z + 0.29), (0.05, 0.0, 0.0), 4, k['steel'],
                  rot=(R90, 0, 0))
    return parts, gun


def build():
    hroot = S.root('buggy')
    hroot.scale = (SCALE, SCALE, SCALE)
    driver = _driver(hroot)
    M.set_reference(hroot)
    paint = P.unit_paint('buggy_paint', WEAR)
    metal = M.gun_metal()
    lamp = M.light('buggy_lamp', (1.0, 0.85, 0.55), 3.0)
    flare_tip = M.light('flare_tip', (1.0, 0.9, 0.6), 2.0)
    hull = _wheels(hroot, M.rubber(), metal) + _frame(hroot, paint, metal, lamp, flare_tip) + driver
    troot = S.root('buggy_gun')
    troot.parent = hroot
    kit_hull, kit_gun = _detail(hroot, troot)
    return {'root': hroot, 'turret_root': troot, 'hull': hull + kit_hull, 'turret': _gun(troot, paint, metal) + kit_gun}


SHEETS = [
    {'name': 'buggy_hull', 'part': 'hull', 'dirs': 16, 'ortho': 2.9, 'target': (0.4, 0.1, 0.25), 'preview_angle': 35.0,
     'mask': True, 'px': 96},
    {'name': 'buggy_gun', 'part': 'turret', 'dirs': 16, 'ortho': 2.9, 'target': (0.4, 0.1, 0.25),
     'pivot': (0.0, 0.0, PIVOT_Z * SCALE), 'mask': True, 'px': 96},
]
