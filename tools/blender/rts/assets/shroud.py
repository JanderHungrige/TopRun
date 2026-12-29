"""The shroud (doc 207): a being wrapped in a cloak of dark light down to the ground, a hood with two magenta eyes
and a dim ring over it; it barely moves. The veil round it is drawn in code. 16 directions × 7 poses."""
import math

from kit import figure as F
from kit import lumen as L
from kit import materials as M
from kit import shapes as S

SET = 'steward'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
BODY_Z = 0.06
FOLDS = 9
TILT = 0.2  # radians the folds lean in against the cloak


def _cloak(frame, mat):
    S.cyl('cloak', 0.2, 0.5, (0, 0, 0.25), mat['hull'], frame, verts=FOLDS * 2, r2=0.07)
    L.torus('hem', 0.2, 0.012, (0, 0, 0.005), mat['glow'], frame, seg=FOLDS * 2)
    folds = []
    for k in range(FOLDS):
        a = 2 * math.pi * (k + 0.5) / FOLDS
        f = L.blade(f'fold{k}', 0.4, 0.035, 0.015, (math.cos(a) * 0.19, math.sin(a) * 0.19, 0.0), mat['trim'], frame,
                    rot=(math.sin(a) * TILT, -math.cos(a) * TILT, 0), base=1.2)
        folds.append(f)
    S.cyl('collar', 0.09, 0.06, (0, 0, 0.5), mat['trim'], frame, verts=14, r2=0.1)
    return folds


def _hood(frame, mat):
    head = F.joint('head', frame, (0, 0.02, 0.56))
    S.sphere('hood', 0.09, (0, -0.01, 0.04), mat['hull'], head, scale=(1, 1.15, 1.25), seg=18)
    S.sphere('face', 0.05, (0, 0.05, 0.03), mat['trim'], head, scale=(1, 0.6, 1.2), seg=12)
    for side in (-1, 1):
        S.sphere(f'eye{side}', 0.012, (side * 0.022, 0.08, 0.04), mat['core'], head, seg=8)
    L.blade('peak', 0.12, 0.04, 0.02, (0, -0.03, 0.12), mat['hull'], head, rot=(math.radians(-40), 0, 0))
    return head


def build():
    root = S.root('shroud')
    M.set_reference(root)
    mat = L.materials('shroud')
    frame = F.joint('frame', root, (0, 0, BODY_Z))
    folds = _cloak(frame, mat)
    head = _hood(frame, mat)
    halo = L.halo('halo', frame, 0.08, 0.8, mat, studs=2, tilt=4, tube=0.012)
    model = {'root': root, 'frame': frame, 'rings': [halo], 'flashes': [], 'folds': folds, 'head': head}
    pose(model, 'stand')
    return model


def pose(model, name):
    step = L.hover(model, name, BODY_Z, lean=1.5, bob=0.01)
    ripple = {'act0': 0.06, 'act1': -0.06}.get(name, 0.03 * math.sin(step * math.pi / 2))
    for k, f in enumerate(model['folds']):
        a = 2 * math.pi * (k + 0.5) / FOLDS
        lean = TILT + ripple * (1 if k % 2 else -1)
        f.rotation_euler = (math.sin(a) * lean, -math.cos(a) * lean, 0)
    model['head'].rotation_euler.x = math.radians(-6 if name.startswith('act') else 0)


SHEETS = [{'name': 'shroud', 'dirs': 16, 'poses': POSES, 'ortho': 1.8, 'target': (0.3, 0.12, 0.42),
           'samples': 48, 'preview_angle': 35.0}]
