"""The scrap hauler (doc 200, art doc 202): a long six-wheeled truck — a ram plough of girders, plates bolted over the
cab, a bed with high scrap sides and a ladder at the back where its packs climb in and out — with a brute on an MG in a
nest of plates over the middle of the bed (the gun turns on its own: hull and gun sheets). It carries ten figures.
Forward is +Y."""
import math

from kit import brute_figure as B
from kit import gear_pack as G
from kit import materials as M
from kit import scrap_ride as R
from kit import shapes as S

SET = 'warpack'
SCALE = 0.8
PIVOT_Z = 0.86
R90 = math.radians(90)


def _plough(root, mat):
    parts = []
    for k in range(4):
        x = -0.3 + k * 0.2
        parts.append(R.girder(f'ram{k}', (x, 0.98, 0.18), (x * 0.7, 0.86, 0.56), mat['iron'], root, 0.06))
    parts.append(R.girder('ram_bar', (-0.36, 0.96, 0.24), (0.36, 0.96, 0.24), mat['rust'], root, 0.07))
    parts.append(R.girder('ram_top', (-0.26, 0.88, 0.5), (0.26, 0.88, 0.5), mat['rust'], root, 0.05))
    return parts


def _cab(root, mat):
    parts = [S.box('cab', (0.66, 0.42, 0.42), (0, 0.6, 0.56), mat['iron'], root, bevel=0.04),
             S.box('cab_roof', (0.7, 0.46, 0.04), (0, 0.6, 0.79), mat['rust'], root, bevel=0.01),
             S.box('visor', (0.5, 0.02, 0.05), (0, 0.815, 0.66), mat['dark'], root, bevel=0.0)]
    for side in (-1, 1):
        parts.append(S.box(f'door{side}', (0.03, 0.3, 0.3), (side * 0.34, 0.6, 0.56), mat['rust'], root,
                           rot=(0.05 * side, 0, 0), bevel=0.01))
        parts.append(S.cyl(f'stack{side}', 0.035, 0.5, (side * 0.3, 0.36, 0.86), mat['metal'], root, verts=8))
    return parts


def _bed(root, mat):
    parts = [S.box('chassis', (0.66, 1.9, 0.16), (0, 0.0, 0.32), mat['iron'], root, bevel=0.02),
             S.box('floor', (0.62, 1.12, 0.04), (0, -0.32, 0.42), mat['rust'], root, bevel=0.01)]
    for side in (-1, 1):
        for k, (y, m) in enumerate(((-0.6, 'iron'), (-0.24, 'rust'), (0.1, 'iron'))):
            parts.append(S.box(f'wall{side}{k}', (0.04, 0.38, 0.4), (side * 0.32, y, 0.62), mat[m], root,
                               rot=(0, side * 0.04 * (k - 1), 0), bevel=0.01))
        parts.append(S.box(f'mark{side}', (0.045, 0.5, 0.05), (side * 0.33, -0.24, 0.7), mat['bone'], root, bevel=0.0))
    for k in range(4):
        parts.append(S.box(f'rung{k}', (0.3, 0.03, 0.03), (0, -0.9, 0.3 + k * 0.12), mat['metal'], root, bevel=0.0))
    for side in (-1, 1):
        parts.append(S.box(f'ladder{side}', (0.03, 0.03, 0.5), (side * 0.15, -0.9, 0.5), mat['metal'], root, bevel=0.0))
    return parts


def _nest(troot, mat):
    z = PIVOT_Z
    parts = [S.cyl('ring', 0.2, 0.05, (0, 0, z), mat['metal'], troot, verts=18)]
    for k in range(5):
        a = math.radians(-70 + k * 35)
        parts.append(S.box(f'plate{k}', (0.16, 0.03, 0.2), (math.sin(a) * 0.2, math.cos(a) * 0.2, z + 0.1), mat['iron'],
                           troot, rot=(0, 0, -a), bevel=0.01))
    parts.append(S.box('mg_body', (0.08, 0.26, 0.09), (0, 0.18, z + 0.24), mat['iron'], troot, bevel=0.015))
    parts.append(S.cyl('mg_barrel', 0.02, 0.36, (0, 0.46, z + 0.25), mat['metal'], troot, rot=(R90, 0, 0), verts=8))
    parts.append(S.cyl('mg_pan', 0.06, 0.03, (0, 0.14, z + 0.3), mat['rust'], troot, verts=12))
    G.flash('flash', (0, 0.66, z + 0.25), troot, 0.08)  # hidden: not a sheet part
    return parts


def build():
    hroot = S.root('hauler')
    hroot.scale = (SCALE, SCALE, SCALE)
    troot = S.root('hauler_turret')
    troot.parent = hroot
    gunner = R.crew('hauler_gunner', troot, (0, -0.06, PIVOT_Z + 0.06), 0.29 / SCALE,
                    {'chest': (-24, 0, 0), 'shoulder-1': (80, 26, 0), 'shoulder1': (80, -26, 0)})
    M.set_reference(hroot)
    mat = B.materials()
    hubs = [R.wheel(f'w{s}{k}', (s * 0.37, y, 0.2), 0.2, 0.12, mat, hroot) for s in (-1, 1)
            for k, y in enumerate((-0.7, -0.26, 0.56))]
    hull = _plough(hroot, mat) + _cab(hroot, mat) + _bed(hroot, mat) + [c for h in hubs for c in h.children]
    turret = _nest(troot, mat) + [o for o in gunner['root'].children_recursive if o.type == 'MESH']
    return {'root': hroot, 'turret_root': troot, 'hull': hull, 'turret': turret}


SHEETS = [
    {'name': 'hauler_hull', 'part': 'hull', 'dirs': 16, 'ortho': 2.9, 'target': (0.4, 0.1, 0.25),
     'preview_angle': 35.0, 'px': 96},
    {'name': 'hauler_gun', 'part': 'turret', 'dirs': 16, 'ortho': 2.9, 'target': (0.4, 0.1, 0.25),
     'pivot': (0.0, 0.0, PIVOT_Z * SCALE), 'px': 96},
]
