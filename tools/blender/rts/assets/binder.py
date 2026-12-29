"""The binder (doc 207): a slim being with two long hands held before it, rings of light round its wrists, that wind
a beam round its target. act0/act1 wind the hands round each other. 16 directions × 7 poses."""
import math

from kit import figure as F
from kit import lumen as L
from kit import materials as M
from kit import shapes as S

SET = 'steward'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
BODY_Z = 0.26


def _body(frame, mat):
    L.blade('tail', 0.22, 0.05, 0.04, (0, 0, 0.04), mat['hull'], frame, rot=(math.pi, 0, 0))
    S.cyl('waist', 0.055, 0.12, (0, 0, 0.09), mat['trim'], frame, verts=12, r2=0.07)
    S.cyl('torso', 0.075, 0.24, (0, 0, 0.25), mat['hull'], frame, verts=14, r2=0.105)
    for side in (-1, 1):
        L.crescent(f'mantle{side}', 0.13, 0.04, 110, 0.018, (side * 0.06, -0.03, 0.3), mat['trim'], frame,
                   rot=(math.radians(90), 0, side * math.radians(70)))
    S.cyl('vein', 0.006, 0.2, (0, 0.085, 0.25), mat['glow'], frame, verts=6)
    head = F.joint('head', frame, (0, 0.015, 0.43))
    S.sphere('helm', 0.055, (0, 0, 0.02), mat['hull'], head, scale=(0.85, 1.15, 1.5), seg=16)
    for side in (-1, 1):
        S.sphere(f'eye{side}', 0.011, (side * 0.022, 0.05, 0.03), mat['core'], head, seg=8)


def _hand(frame, mat, side):
    arm = F.joint(f'arm{side}', frame, (side * 0.1, 0.02, 0.33))
    S.cyl(f'upper{side}', 0.02, 0.2, (0, 0.08, -0.04), mat['trim'], arm, rot=(math.radians(-70), 0, 0), verts=10)
    hand = F.joint(f'hand{side}', arm, (0, 0.18, -0.08))
    L.torus(f'cuff{side}', 0.035, 0.01, (0, 0, 0), mat['glow'], hand, rot=(math.radians(90), 0, 0), seg=20)
    for k in range(3):
        a = math.radians(-30 + k * 30)
        L.blade(f'finger{side}{k}', 0.12, 0.01, 0.008, (math.sin(a) * 0.02, 0.01, math.cos(a) * 0.01), mat['hull'], hand,
                rot=(-math.radians(80), a, 0))
    return arm, hand


def build():
    root = S.root('binder')
    M.set_reference(root)
    mat = L.materials('binder')
    frame = F.joint('frame', root, (0, 0, BODY_Z))
    _body(frame, mat)
    hands = [_hand(frame, mat, s) for s in (-1, 1)]
    flash = L.beam_flash('flash', (0, 0.32, 0.26), frame, mat, 0.05)
    halo = L.halo('halo', frame, 0.08, 0.62, mat, studs=3, tilt=8)
    model = {'root': root, 'frame': frame, 'rings': [halo], 'flashes': [flash], 'hands': hands}
    pose(model, 'stand')
    return model


def pose(model, name):
    step = L.hover(model, name, BODY_Z, lean=5.0)
    wind = {'act0': 35, 'act1': -35}.get(name, 0)
    sway = math.sin(step * math.pi / 2) * 6 if name.startswith('walk') else 0
    for (arm, hand), side in zip(model['hands'], (-1, 1)):
        arm.rotation_euler = (math.radians(side * wind * 0.4 + sway), 0, math.radians(side * -8))
        hand.rotation_euler = (0, math.radians(side * wind * 2), 0)


SHEETS = [{'name': 'binder', 'dirs': 16, 'poses': POSES, 'ortho': 1.8, 'target': (0.3, 0.14, 0.42),
           'samples': 48, 'preview_angle': 35.0}]
