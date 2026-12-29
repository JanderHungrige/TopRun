"""The weaver (doc 207): a being with two raised arms of very long fingers that trail threads of light, spinning them
into the shields round it. act0/act1 are the spinning, which the game loops while it weaves. 16 directions × 7
poses."""
import math

from kit import figure as F
from kit import lumen as L
from kit import materials as M
from kit import shapes as S

SET = 'steward'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
BODY_Z = 0.26


def _body(frame, mat):
    L.blade('tail', 0.2, 0.05, 0.04, (0, 0, 0.04), mat['hull'], frame, rot=(math.pi, 0, 0))
    S.cyl('robe', 0.1, 0.18, (0, 0, 0.1), mat['trim'], frame, verts=14, r2=0.06)
    S.cyl('torso', 0.07, 0.22, (0, 0, 0.27), mat['hull'], frame, verts=14, r2=0.1)
    S.cyl('vein', 0.006, 0.2, (0, 0.08, 0.27), mat['glow'], frame, verts=6)
    head = F.joint('head', frame, (0, 0.01, 0.43))
    S.sphere('helm', 0.055, (0, 0, 0.02), mat['hull'], head, scale=(1, 1.05, 1.2), seg=16)
    S.box('slit', (0.05, 0.01, 0.012), (0, 0.054, 0.03), mat['glow'], head, bevel=0.003)
    L.crescent('hood', 0.09, 0.03, 200, 0.012, (0, -0.01, 0.06), mat['trim'], head, rot=(math.radians(70), 0, math.pi))


def _arm(frame, mat, side):
    arm = F.joint(f'arm{side}', frame, (side * 0.1, 0.0, 0.34))
    S.cyl(f'upper{side}', 0.02, 0.16, (side * 0.05, 0, 0.05), mat['trim'], arm, rot=(0, side * math.radians(40), 0), verts=10)
    hand = F.joint(f'hand{side}', arm, (side * 0.1, 0.02, 0.12))
    S.sphere(f'palm{side}', 0.022, (0, 0, 0), mat['hull'], hand, seg=10)
    for k in range(3):
        a = math.radians(-35 + k * 35)
        L.blade(f'finger{side}{k}', 0.17, 0.008, 0.006, (0, 0, 0), mat['hull'], hand, rot=(a * 0.6, side * math.radians(25) + a, 0))
        tip = (side * math.sin(math.radians(25) + a) * 0.17 * 0.4 + side * 0.06, math.sin(a) * 0.08, 0.15)
        S.cyl(f'thread{side}{k}', 0.004, 0.22, (tip[0], tip[1], tip[2] - 0.11), mat['glow'], hand, verts=5)
    return arm, hand


def build():
    root = S.root('weaver')
    M.set_reference(root)
    mat = L.materials('weaver')
    frame = F.joint('frame', root, (0, 0, BODY_Z))
    _body(frame, mat)
    arms = [_arm(frame, mat, s) for s in (-1, 1)]
    halo = L.halo('halo', frame, 0.085, 0.6, mat, studs=4, tilt=6)
    loom = L.halo('loom', frame, 0.2, 0.42, mat, studs=6, tilt=0, tube=0.008)
    model = {'root': root, 'frame': frame, 'rings': [halo, loom], 'flashes': [], 'arms': arms}
    pose(model, 'stand')
    return model


def pose(model, name):
    step = L.hover(model, name, BODY_Z, lean=3.0)
    spin = {'act0': 30, 'act1': -30}.get(name, 0)
    sway = math.sin(step * math.pi / 2) * 6 if name.startswith('walk') else 0
    for (arm, hand), side in zip(model['arms'], (-1, 1)):
        arm.rotation_euler = (math.radians(sway - 10), 0, math.radians(side * spin * 0.5))
        hand.rotation_euler = (0, 0, math.radians(spin * 2 * side))


SHEETS = [{'name': 'weaver', 'dirs': 16, 'poses': POSES, 'ortho': 1.8, 'target': (0.3, 0.12, 0.42),
           'samples': 48, 'preview_angle': 35.0}]
