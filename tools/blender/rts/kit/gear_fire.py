"""Wave 14's infantry gear (doc 191): the flame team's twin fuel tanks, hose and lance with its pilot light, and the
mortar team's tube, baseplate and shell bag. In metres, hung on the figure's joints like kit/gear.py's."""
import math

from kit import figure as F
from kit import materials as M
from kit import shapes as S

R90 = math.radians(90)


def fuel_tanks(j, mat, band):
    """Two fuel tanks and a pressure bottle on a back frame, a yellow hazard band round each tank."""
    chest = j['chest']
    S.box('tank_frame', (0.34, 0.05, 0.5), (0, -0.17, 0.28), mat['metal'], chest, bevel=0.01)
    for i, x in enumerate((-0.1, 0.1)):
        S.cyl(f'fuel{i}', 0.085, 0.5, (x, -0.27, 0.3), mat['armour'], chest, verts=16)
        S.sphere(f'fuel_top{i}', 0.083, (x, -0.27, 0.55), mat['armour'], chest, scale=(1, 1, 0.5), seg=12)
        S.sphere(f'fuel_bottom{i}', 0.083, (x, -0.27, 0.05), mat['armour'], chest, scale=(1, 1, 0.5), seg=12)
        S.cyl(f'band{i}', 0.088, 0.05, (x, -0.27, 0.4), band, chest, verts=16)
        S.cyl(f'valve{i}', 0.018, 0.06, (x, -0.27, 0.62), mat['metal'], chest, verts=8)
    S.cyl('bottle', 0.045, 0.36, (0, -0.36, 0.28), mat['metal'], chest, verts=12)
    S.box('gauge', (0.05, 0.02, 0.05), (0, -0.41, 0.4), M.glass(), chest, bevel=0.006)
    hose = [(0.1, -0.27, 0.0), (0.2, -0.2, -0.08), (0.24, 0.0, -0.06), (0.14, 0.16, 0.06), (0.08, 0.22, 0.12)]
    S.pipe('hose', hose, 0.02, mat['boot'], chest)


def lance(j, mat, pilot):
    """The flame lance along +Y with its rear grip at the 'gun' joint (a child of the chest) and a pilot light at its
    nozzle."""
    gun = j['gun'] = F.joint('gun', j['chest'], (0.08, 0.22, 0.12))
    S.cyl('lance', 0.026, 0.62, (0, 0.3, 0.03), mat['metal'], gun, rot=(R90, 0, 0), verts=10)
    S.box('grip_rear', (0.04, 0.06, 0.12), (0, 0.0, -0.04), mat['metal'], gun, bevel=0.008)
    S.box('grip_front', (0.04, 0.05, 0.1), (0, 0.3, -0.04), mat['metal'], gun, bevel=0.008)
    S.box('valve_box', (0.07, 0.12, 0.08), (0, 0.08, 0.04), mat['armour'], gun, bevel=0.012)
    S.cyl('shroud', 0.045, 0.12, (0, 0.6, 0.03), mat['armour'], gun, rot=(R90, 0, 0), verts=12)
    S.cyl('nozzle', 0.02, 0.06, (0, 0.68, 0.03), mat['metal'], gun, rot=(R90, 0, 0), verts=8)
    S.sphere('pilot', 0.018, (0, 0.67, -0.02), pilot, gun, seg=8)


def mortar_tube(j, mat):
    """The tube along +Y from its breech at the 'gun' joint, here a child of the figure's root so a pose can set it on
    the ground; a bipod halfway up, folded along it."""
    gun = j['gun'] = F.joint('gun', j['root'], (0.2, 0.0, 1.45))
    S.cyl('tube', 0.045, 0.8, (0, 0.4, 0), mat['armour'], gun, rot=(R90, 0, 0), verts=14)
    S.cyl('breech', 0.055, 0.08, (0, 0.03, 0), mat['metal'], gun, rot=(R90, 0, 0), verts=14)
    S.cyl('muzzle', 0.05, 0.04, (0, 0.79, 0), mat['metal'], gun, rot=(R90, 0, 0), verts=14)
    S.box('sight', (0.05, 0.08, 0.07), (-0.07, 0.3, 0.04), mat['metal'], gun, bevel=0.01)
    S.cyl('collar', 0.052, 0.05, (0, 0.42, 0), mat['metal'], gun, rot=(R90, 0, 0), verts=14)
    for side in (-1, 1):
        S.cyl(f'leg{side}', 0.012, 0.42, (side * 0.04, 0.24, -0.04), mat['metal'], gun, rot=(R90, 0, 0), verts=6)


def baseplate(j, mat):
    """The round baseplate on a joint of its own under the root: on the back while carried, on the ground when firing."""
    plate = j['plate'] = F.joint('plate', j['root'], (0.0, -0.3, 1.2))
    S.cyl('plate', 0.17, 0.035, (0, 0, 0), mat['metal'], plate, verts=18)
    S.box('plate_rib', (0.3, 0.03, 0.03), (0, 0, 0.025), mat['metal'], plate, bevel=0.004)
    S.box('plate_rib2', (0.03, 0.3, 0.03), (0, 0, 0.025), mat['metal'], plate, bevel=0.004)
    S.sphere('socket', 0.04, (0, 0, 0.04), mat['metal'], plate, seg=10)


def shell_bag(j, mat, fuze):
    """A canvas bag of shells on the hip and three shells with yellow fuzes in a chest rack."""
    S.box('shell_bag', (0.18, 0.14, 0.2), (-0.2, -0.04, 0.0), mat['web'], j['pelvis'], bevel=0.03)
    for i, x in enumerate((-0.1, 0.0, 0.1)):
        S.cyl(f'shell{i}', 0.03, 0.2, (x, 0.16, 0.3), mat['armour'], j['chest'], verts=10)
        S.sphere(f'fuze{i}', 0.03, (x, 0.16, 0.41), fuze, j['chest'], scale=(1, 1, 1.3), seg=8)
