"""The rattler (doc 200, art doc 202): a four-wheeled flatbed of scrap — a plated cab with a slit, a grille of bars,
high bed sides — with a drum of six pipes on a ring mount in the bed, raised steeply at the sky, an ammo can and a
brute gunner behind a plate. It shoots only fliers. The drum turns on its own (hull and gun sheets). Forward is +Y."""
import math

from kit import brute_figure as B
from kit import gear_pack as G
from kit import materials as M
from kit import scrap_ride as R
from kit import shapes as S

SET = 'warpack'
SCALE = 0.82
PIVOT_Z = 0.5
RAISE = math.radians(38)
R90 = math.radians(90)


def _hull(root, mat):
    parts = [S.box('chassis', (0.62, 1.36, 0.14), (0, 0, 0.3), mat['iron'], root, bevel=0.02),
             S.box('cab', (0.6, 0.36, 0.34), (0, 0.46, 0.52), mat['iron'], root, bevel=0.04),
             S.box('cab_roof', (0.64, 0.4, 0.04), (0, 0.46, 0.71), mat['rust'], root, bevel=0.01),
             S.box('slit', (0.4, 0.02, 0.05), (0, 0.645, 0.6), mat['dark'], root, bevel=0.0),
             S.box('hood', (0.5, 0.18, 0.2), (0, 0.66, 0.42), mat['iron'], root, rot=(-0.2, 0, 0), bevel=0.03)]
    for k in range(4):
        parts.append(S.cyl(f'bar{k}', 0.015, 0.22, (-0.18 + k * 0.12, 0.77, 0.38), mat['metal'], root, verts=6))
    for side in (-1, 1):
        parts.append(S.box(f'side{side}', (0.04, 0.8, 0.26), (side * 0.3, -0.2, 0.5), mat['iron' if side < 0 else 'rust'],
                           root, rot=(0, side * 0.05, 0), bevel=0.01))
        parts.append(S.box(f'mark{side}', (0.045, 0.3, 0.05), (side * 0.3, -0.2, 0.56), mat['bone'], root, bevel=0.0))
        parts.append(S.cyl(f'stack{side}', 0.03, 0.4, (side * 0.26, 0.3, 0.8), mat['metal'], root, verts=8))
    parts.append(S.box('tailgate', (0.6, 0.04, 0.22), (0, -0.62, 0.46), mat['iron'], root, bevel=0.01))
    hubs = [R.wheel(f'w{s}{k}', (s * 0.36, y, 0.2), 0.2, 0.12, mat, root) for s in (-1, 1) for k, y in enumerate((-0.42, 0.42))]
    return parts + [c for h in hubs for c in h.children]


def _drum(troot, mat):
    z = PIVOT_Z
    parts = [S.cyl('ring', 0.24, 0.05, (0, 0, z), mat['metal'], troot, verts=20),
             S.box('mount', (0.16, 0.22, 0.18), (0, 0.02, z + 0.12), mat['iron'], troot, bevel=0.02),
             S.box('shield', (0.4, 0.04, 0.24), (0, 0.16, z + 0.2), mat['iron'], troot, rot=(-0.3, 0, 0), bevel=0.01),
             S.box('can', (0.12, 0.14, 0.14), (0.2, -0.04, z + 0.1), mat['rust'], troot, bevel=0.02)]
    cy, cz = math.cos(RAISE), math.sin(RAISE)
    for k in range(6):
        a = k * math.pi / 3
        ox, oz = math.cos(a) * 0.055, math.sin(a) * 0.055
        mid = (ox, 0.1 + cy * 0.3, z + 0.22 + cz * 0.3 + oz)
        parts.append(S.cyl(f'pipe{k}', 0.018, 0.6, mid, mat['metal'], troot, rot=(R90 + RAISE, 0, 0), verts=8))
    parts.append(S.cyl('band', 0.085, 0.06, (0, 0.1 + cy * 0.5, z + 0.22 + cz * 0.5), mat['rust'], troot,
                       rot=(R90 + RAISE, 0, 0), verts=12))
    G.flash('flash', (0, 0.1 + cy * 0.66, z + 0.22 + cz * 0.66), troot, 0.1)  # hidden: not a sheet part
    return parts


def build():
    hroot = S.root('rattler')
    hroot.scale = (SCALE, SCALE, SCALE)
    troot = S.root('rattler_turret')
    troot.parent = hroot
    gunner = R.crew('rattler_gunner', troot, (0, -0.2, PIVOT_Z + 0.08), 0.29 / SCALE,
                    {'chest': (-20, 0, 0), 'head': (-10, 0, 0), 'shoulder-1': (90, 30, 0), 'shoulder1': (90, -30, 0)})
    M.set_reference(hroot)
    mat = B.materials()
    hull = _hull(hroot, mat)
    turret = _drum(troot, mat)
    turret += [o for o in gunner['root'].children_recursive if o.type == 'MESH']
    return {'root': hroot, 'turret_root': troot, 'hull': hull, 'turret': turret}


SHEETS = [
    {'name': 'rattler_hull', 'part': 'hull', 'dirs': 16, 'ortho': 2.9, 'target': (0.4, 0.1, 0.25),
     'preview_angle': 35.0, 'px': 96},
    {'name': 'rattler_gun', 'part': 'turret', 'dirs': 16, 'ortho': 2.9, 'target': (0.4, 0.1, 0.25),
     'pivot': (0.0, 0.0, PIVOT_Z * SCALE), 'px': 96},
]
