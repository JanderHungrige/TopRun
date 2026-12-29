"""The duelist (doc 207): slimmer than the lancer and leaning into its rush, a curved blade of light along each
forearm, swept-back shoulder blades and a small ring over its narrow helm. act0/act1 are two slashes. 16 directions ×
7 poses."""
import math

from kit import figure as F
from kit import lumen as L
from kit import materials as M
from kit import shapes as S

SET = 'steward'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
BODY_Z = 0.24


def _body(frame, mat):
    L.blade('tail', 0.18, 0.05, 0.04, (0, 0, 0.04), mat['hull'], frame, rot=(math.pi, 0, 0))
    S.cyl('waist', 0.055, 0.1, (0, 0, 0.08), mat['trim'], frame, verts=12, r2=0.065)
    S.cyl('torso', 0.07, 0.22, (0, 0, 0.23), mat['hull'], frame, verts=14, r2=0.11)
    S.box('breast', (0.1, 0.025, 0.12), (0, 0.085, 0.25), mat['trim'], frame, rot=(math.radians(-14), 0, 0), bevel=0.01)
    S.cyl('vein', 0.006, 0.18, (0, 0.1, 0.25), mat['glow'], frame, rot=(math.radians(-14), 0, 0), verts=6)
    for side in (-1, 1):
        L.blade(f'shoulder{side}', 0.22, 0.04, 0.025, (side * 0.1, -0.02, 0.31), mat['hull'], frame,
                rot=(math.radians(35), side * math.radians(-50), 0))
    head = F.joint('head', frame, (0, 0.02, 0.4))
    S.sphere('helm', 0.05, (0, 0, 0.02), mat['hull'], head, scale=(0.8, 1.2, 1.6), seg=16)
    S.box('slit', (0.05, 0.01, 0.012), (0, 0.055, 0.035), mat['glow'], head, bevel=0.003)
    L.blade('crest', 0.14, 0.01, 0.025, (0, -0.03, 0.08), mat['trim'], head, rot=(math.radians(-55), 0, 0))
    return L.halo('halo', frame, 0.07, 0.56, mat, studs=2, tilt=10, tube=0.014)


def _arm(frame, mat, side):
    arm = F.joint(f'arm{side}', frame, (side * 0.11, 0.0, 0.29))
    S.cyl(f'upper{side}', 0.024, 0.13, (0, 0, -0.06), mat['trim'], arm, verts=10)
    fore = F.joint(f'fore{side}', arm, (0, 0, -0.13))
    S.cyl(f'forearm{side}', 0.026, 0.14, (0, 0.06, 0), mat['hull'], fore, rot=(-math.radians(90), 0, 0), verts=10, r2=0.02)
    L.crescent(f'blade{side}', 0.22, 0.05, 80, 0.012, (side * 0.02, 0.12, 0.02), mat['glow'], fore,
               rot=(0, side * math.radians(90), 0))
    L.crescent(f'blade_edge{side}', 0.225, 0.014, 80, 0.016, (side * 0.02, 0.122, 0.02), mat['core'], fore,
               rot=(0, side * math.radians(90), 0))
    return arm, fore


def build():
    root = S.root('duelist')
    M.set_reference(root)
    mat = L.materials('duelist')
    frame = F.joint('frame', root, (0, 0, BODY_Z))
    halo = _body(frame, mat)
    arms = [_arm(frame, mat, s) for s in (-1, 1)]
    model = {'root': root, 'frame': frame, 'rings': [halo], 'flashes': [], 'arms': arms}
    pose(model, 'stand')
    return model


def pose(model, name):
    step = L.hover(model, name, BODY_Z, lean=12.0, bob=0.03)
    swing = math.sin(step * math.pi / 2) * 14 if name.startswith('walk') else 0
    cut = {'act0': (-95, 10), 'act1': (15, -80)}.get(name, (-30 + swing, -30 - swing))
    for (arm, fore), a in zip(model['arms'], cut):
        arm.rotation_euler = (math.radians(a), 0, 0)
        fore.rotation_euler = (math.radians(-35), 0, 0)


SHEETS = [{'name': 'duelist', 'dirs': 16, 'poses': POSES, 'ortho': 1.7, 'target': (0.28, 0.12, 0.38),
           'samples': 48, 'preview_angle': 35.0}]
