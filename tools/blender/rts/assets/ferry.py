"""The ferry (doc 207): the Stewards' carrier. A wide flat body of hull with two great crescent wings folded down
round a hollow under it, where a ring of light holds what it carries; a ring stands over its back. It flies: a shadow
sheet of its own. 16 directions × 7 poses."""
import math

from kit import figure as F
from kit import lumen as L
from kit import materials as M
from kit import shapes as S

SET = 'steward'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
BODY_Z = 0.42
FLY = 1.175
BANK = [0, 5, 0, -5]
R90 = math.radians(90)


def _wings(frame, mat):
    wings = []
    for side in (-1, 1):
        w = F.joint(f'wing{side}', frame, (side * 0.16, 0, 0.04))
        L.crescent(f'wing_plate{side}', 0.4, 0.2, 150, 0.03, (side * 0.06, 0.05, 0), mat['hull'], w,
                   rot=(0, side * math.radians(-28), side * -R90))
        L.crescent(f'wing_edge{side}', 0.405, 0.025, 150, 0.035, (side * 0.06, 0.05, 0.002), mat['glow'], w,
                   rot=(0, side * math.radians(-28), side * -R90))
        wings.append(w)
    return wings


def build():
    root = S.root('ferry')
    M.set_reference(root)
    mat = L.materials('ferry')
    frame = F.joint('frame', root, (0, 0, BODY_Z))
    S.sphere('body', 0.22, (0, 0, 0.06), mat['hull'], frame, scale=(0.9, 1.5, 0.4), seg=26)
    S.box('keel', (0.08, 0.5, 0.05), (0, 0, 0.13), mat['trim'], frame, bevel=0.015)
    S.cyl('keel_vein', 0.007, 0.44, (0, 0, 0.16), mat['glow'], frame, rot=(R90, 0, 0), verts=6)
    L.blade('prow', 0.18, 0.06, 0.03, (0, 0.3, 0.05), mat['trim'], frame, rot=(-R90, 0, 0))
    S.sphere('eye', 0.03, (0, 0.3, 0.08), mat['core'], frame, seg=10)
    L.torus('hold', 0.14, 0.014, (0, 0, -0.1), mat['glow'], frame, seg=30)
    S.cyl('hold_light', 0.13, 0.01, (0, 0, -0.1), mat['core'], frame, verts=24)
    for k in range(4):
        L.blade(f'tail{k}', 0.16, 0.03, 0.012, ((k - 1.5) * 0.04, -0.3, 0.06), mat['hull'], frame,
                rot=(math.radians(-110), 0, (k - 1.5) * 0.2))
    wings = _wings(frame, mat)
    halo = L.halo('halo', frame, 0.1, 0.32, mat, studs=3, tube=0.014)
    model = {'root': root, 'frame': frame, 'rings': [halo], 'flashes': [], 'wings': wings}
    pose(model, 'stand')
    return model


def pose(model, name):
    L.hover(model, name, BODY_Z, lean=0.0, bob=0.03)
    step = int(name[4]) if name.startswith('walk') else 0
    roll = BANK[step] if name.startswith('walk') else 0
    model['frame'].rotation_euler = (0, math.radians(roll), 0)
    fold = {'act0': 12, 'act1': 22}.get(name, 4 * math.sin(step * math.pi / 2))
    for w, side in zip(model['wings'], (-1, 1)):
        w.rotation_euler = (0, math.radians(side * fold), 0)


SHEETS = [
    {'name': 'ferry', 'dirs': 16, 'poses': POSES, 'ortho': 2.4, 'target': (0.0, 0.1, 0.4), 'catcher': False,
     'samples': 48, 'preview_angle': 35.0},
    {'name': 'ferry_shadow', 'dirs': 16, 'poses': POSES, 'ortho': 3.2, 'target': (1.0, 0.5, 0.0), 'shadow_only': True,
     'lift': FLY, 'samples': 32},
]
