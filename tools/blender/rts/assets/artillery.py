"""The artillery (doc 147): a six-wheeled self-propelled howitzer. The hull is a truck chassis with an armoured cab,
outriggers and stowage; the gun is a turntable with a shielded long howitzer raised for indirect fire, recoil
cylinders and an ammo rack, turning on its own. Five wear levels, neutral paint for the camo tint, masks. Forward is
+Y; the gun's pivot sits behind the hull's middle."""
import math

from kit import detail as D
from kit import materials as M
from kit import paint as P
from kit import shapes as S

SCALE = 0.85
PIVOT_Y = -0.22
PIVOT_Z = 0.42
LEVELS = P.LEVELS
SET = 'army'
R90 = math.radians(90)
RUN_DOWN = 4


def _chassis(root, paint, metal, rubber, level):
    parts = [S.box('frame', (0.62, 1.5, 0.12), (0, 0.0, 0.22), metal, root, bevel=0.01),
             S.prism('bed', [(-0.74, 0.27), (0.28, 0.27), (0.3, 0.38), (-0.72, 0.4)], 0.78, (0, 0, 0), paint, root)]
    for side in (-1, 1):
        for i, y in enumerate((-0.5, -0.1, 0.48)):
            parts.append(S.cyl(f'wheel{side}{i}', 0.14, 0.1, (side * 0.37, y, 0.14), rubber, root, rot=(0, R90, 0),
                               verts=18, bevel=0.02))
            parts.append(S.cyl(f'hub{side}{i}', 0.06, 0.11, (side * 0.37, y, 0.14), metal, root, rot=(0, R90, 0),
                               verts=10))
        parts.append(S.box(f'mudguard{side}', (0.14, 0.5, 0.025), (side * 0.37, -0.3, 0.3), paint, root, bevel=0.005))
        lean = math.radians(-12) if level == RUN_DOWN and side > 0 else 0.0
        parts.append(S.box(f'spade{side}', (0.05, 0.3, 0.1), (side * 0.32, -0.82, 0.18), metal, root,
                           rot=(math.radians(30) + lean, 0, 0)))
        parts.append(S.box(f'locker{side}', (0.06, 0.6, 0.12), (side * 0.41, -0.25, 0.33), paint, root, bevel=0.008))
    return parts


def _cab(root, paint, metal, glass):
    parts = [S.prism('cab', [(0.3, 0.27), (0.74, 0.27), (0.76, 0.42), (0.62, 0.62), (0.3, 0.64)], 0.72, (0, 0, 0),
                     paint, root, bevel=0.02),
             S.box('windshield', (0.6, 0.02, 0.1), (0, 0.685, 0.53), glass, root, rot=(math.radians(-50), 0, 0),
                   bevel=0.0),
             S.box('grille', (0.4, 0.02, 0.08), (0, 0.765, 0.34), metal, root, bevel=0.0),
             S.box('roof_box', (0.22, 0.16, 0.06), (0.14, 0.42, 0.67), metal, root, bevel=0.008)]
    for side in (-1, 1):
        parts.append(S.box(f'mirror{side}', (0.03, 0.02, 0.06), (side * 0.4, 0.62, 0.5), metal, root, bevel=0.003))
    return parts


def _gun(troot, paint, metal, canvas, level):
    z, y0 = PIVOT_Z, PIVOT_Y
    up = math.radians(30)
    parts = [S.cyl('turntable', 0.3, 0.05, (0, y0, z), metal, troot, verts=24),
             S.box('carriage', (0.36, 0.34, 0.16), (0, y0, z + 0.1), paint, troot, bevel=0.015),
             S.box('shield', (0.5, 0.04, 0.26), (0, y0 + 0.2, z + 0.2), paint, troot, rot=(math.radians(-12), 0, 0),
                   bevel=0.01),
             S.box('breech', (0.16, 0.24, 0.14), (0, y0 - 0.05, z + 0.24), metal, troot, rot=(up, 0, 0), bevel=0.012)]
    dy, dz = math.cos(up), math.sin(up)
    parts.append(S.cyl('barrel', 0.035, 1.1, (0, y0 + 0.55 * dy, z + 0.26 + 0.55 * dz), metal, troot,
                       rot=(R90 + up, 0, 0), verts=14, r2=0.03))
    parts.append(S.box('brake', (0.1, 0.12, 0.07), (0, y0 + 1.1 * dy, z + 0.26 + 1.1 * dz), metal, troot,
                       rot=(up, 0, 0), bevel=0.01))
    for side in (-1, 1):
        parts.append(S.cyl(f'recoil{side}', 0.022, 0.4, (side * 0.06, y0 + 0.22 * dy, z + 0.33 + 0.22 * dz), metal,
                           troot, rot=(R90 + up, 0, 0), verts=10))
    for i in range(4):
        parts.append(S.cyl(f'shell{i}', 0.03, 0.18, (-0.12 + i * 0.08, y0 - 0.3, z + 0.12), M.plain('brass', (
            0.6, 0.45, 0.18), metal=0.8, rough=0.35), troot, verts=10))
    if level >= 2:
        parts.append(S.cyl('tarp', 0.06, 0.34, (0, y0 - 0.2, z + 0.3), canvas, troot, rot=(0, R90, 0), verts=14))
    return parts


def _hull_detail(root, paint, rubber, metal, level):
    """Doc 217's kit on the chassis and cab: guarded headlights, a roof hatch, an antenna with its pennant, an exhaust
    stack, folded outrigger jacks, a spare wheel, jerrycans, tools, a rolled camo net, hazard bands, mud and flaps."""
    k = D.materials((0.28, 0.55, 0.9))
    parts = D.hatch('cab_hatch', root, (-0.14, 0.48, 0.645), 0.08, paint, k)
    parts += D.antenna('antenna', root, (-0.3, 0.36, 0.64), 0.45, k)
    parts += D.exhaust('stack', root, (0.33, 0.3, 0.62), k, rot=(0.0, 0.0, 0.0), length=0.2)
    parts += D.tarp_roll('net_roll', root, (0.0, 0.17, 0.44), 0.55, k, r=0.05)
    parts += D.shovel('shovel', root, (-0.41, -0.3, 0.405), k) + D.pick('pick', root, (0.41, -0.32, 0.405), k)
    parts += D.hazard('rear_band', root, (0.0, -0.76, 0.24), (0.56, 0.02, 0.05), 9, k)
    for i, y in enumerate((-0.1, -0.42)):
        parts += D.jerrycan(f'can{i}', root, (0.47, y, 0.4), k)
    parts += [S.cyl('spare', 0.12, 0.06, (-0.47, -0.25, 0.4), rubber, root, rot=(0, R90, 0), verts=18, bevel=0.015),
              S.cyl('spare_hub', 0.05, 0.065, (-0.47, -0.25, 0.4), metal, root, rot=(0, R90, 0), verts=10)]
    for side in (-1, 1):
        parts += D.headlight(f'lamp{side}', root, (side * 0.28, 0.77, 0.4), k)
        parts += D.mud_flap(f'flap{side}', root, (side * 0.37, -0.66, 0.29), 0.14, 0.12, k)
        parts.append(S.cyl(f'jack{side}', 0.025, 0.22, (side * 0.42, 0.18, 0.34), metal, root, verts=10))
        parts.append(S.cyl(f'jack_pad{side}', 0.06, 0.02, (side * 0.42, 0.18, 0.23), metal, root, verts=14))
        parts += D.streak(f'mud{side}', root, (side * 0.442, -0.25, 0.3), (0.12, 0.56), k['mud'], rot=(0, R90, 0))
        parts += D.bolts(f'bed_bolt{side}', root, (side * 0.392, -0.7, 0.36), (0.0, 0.12, 0.0), 8, k['steel'],
                         rot=(0, R90, 0))
    for side in (-1, 1):
        for i, y in enumerate((-0.5, -0.1, 0.48)):
            parts.append(S.cyl(f'wheel_mud{side}{i}', 0.142, 0.07 + 0.006 * level, (side * 0.37, y, 0.14), k['mud'], root,
                               rot=(0, R90, 0), verts=18, bevel=0.0))
    return parts


def _gun_detail(troot, paint):
    """Doc 217's kit on the gun: a sight on the shield, handwheels, an ammo box and bolts on the shield."""
    k, z, y0 = D.materials(), PIVOT_Z, PIVOT_Y
    parts = D.periscope('gun_sight', troot, (-0.2, y0 + 0.24, z + 0.36), k)
    parts += D.ammo_box('gun_ammo', troot, (0.2, y0 - 0.22, z + 0.07), k, rot_z=R90)
    parts += D.bolts('shield_bolt', troot, (-0.21, y0 + 0.226, z + 0.3), (0.06, 0.0, 0.0), 8, k['steel'],
                     rot=(math.radians(78), 0, 0))
    for side in (-1, 1):
        parts.append(S.cyl(f'handwheel{side}', 0.05, 0.015, (side * 0.19, y0 - 0.02, z + 0.14), k['steel'], troot,
                           rot=(0, R90, 0), verts=12, bevel=0.0))
    return parts


def build(level=2):
    hroot = S.root('artillery')
    hroot.scale = (SCALE, SCALE, SCALE)
    M.set_reference(hroot)
    paint = P.unit_paint('art_paint', level)
    metal, rubber, canvas, glass = M.gun_metal(), M.rubber(), M.canvas(), M.glass()
    hull = _chassis(hroot, paint, metal, rubber, level) + _cab(hroot, paint, metal, glass)
    hull += _hull_detail(hroot, paint, rubber, metal, level)
    if level >= 2:
        hull += S.sandbag_row('bag', (-0.25, -0.62, 0.0), (0.125, 0.0, 0.0), 5, 0.43, canvas, hroot, size=0.07)
    troot = S.root('gun')
    troot.parent = hroot
    gun = _gun(troot, paint, metal, canvas, level) + _gun_detail(troot, paint)
    return {'root': hroot, 'turret_root': troot, 'hull': hull, 'turret': gun}


SHEETS = [
    {'name': 'artillery_hull', 'part': 'hull', 'dirs': 16, 'ortho': 3.0, 'target': (0.4, 0.1, 0.25),
     'preview_angle': 35.0, 'mask': True, 'px': 96},
    {'name': 'artillery_gun', 'part': 'turret', 'dirs': 16, 'ortho': 3.0, 'target': (0.4, 0.1, 0.25),
     'pivot': (0.0, PIVOT_Y * SCALE, PIVOT_Z * SCALE), 'mask': True, 'px': 96},
]
