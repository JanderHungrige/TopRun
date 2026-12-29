"""The luminary (doc 207): the Stewards' greatest being. A tall figure in a long robe of dark light, a crown of
three rings over its head, two raised hands each holding an orb, and three orbs that circle round it; its beam leaps
from one foe to the next. act0/act1 send the leaping beam. 16 directions × 7 poses."""
import math

from kit import figure as F
from kit import lumen as L
from kit import materials as M
from kit import shapes as S

SET = 'steward'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
BODY_Z = 0.12
ORBS = 3


def _robe(frame, mat):
    S.cyl('robe', 0.22, 0.4, (0, 0, 0.2), mat['hull'], frame, verts=20, r2=0.12)
    L.torus('hem', 0.22, 0.014, (0, 0, 0.006), mat['glow'], frame, seg=40)
    for k in range(6):
        a = 2 * math.pi * k / 6
        S.cyl(f'robe_vein{k}', 0.005, 0.38, (math.cos(a) * 0.17, math.sin(a) * 0.17, 0.2), mat['glow'], frame,
              rot=(-math.sin(a) * 0.22, math.cos(a) * 0.22, 0), verts=5)
    S.cyl('chest', 0.12, 0.2, (0, 0, 0.5), mat['trim'], frame, verts=18, r2=0.16)
    S.sphere('heart', 0.035, (0, 0.13, 0.52), mat['core'], frame, seg=12)
    for side in (-1, 1):
        L.crescent(f'mantle{side}', 0.14, 0.05, 120, 0.02, (side * 0.12, 0, 0.6), mat['hull'], frame,
                   rot=(0, side * math.radians(-70), side * math.radians(90)))


def _head(frame, mat):
    head = F.joint('head', frame, (0, 0.01, 0.68))
    S.sphere('helm', 0.07, (0, 0, 0.03), mat['hull'], head, scale=(1, 1.05, 1.25), seg=18)
    S.box('visor', (0.07, 0.012, 0.014), (0, 0.068, 0.04), mat['glow'], head, bevel=0.004)
    return head


def _arm(frame, mat, side):
    arm = F.joint(f'arm{side}', frame, (side * 0.16, 0.0, 0.58))
    S.cyl(f'upper{side}', 0.03, 0.22, (side * 0.07, 0.02, 0.06), mat['trim'], arm, rot=(math.radians(-20), side * math.radians(45), 0), verts=10)
    hand = F.joint(f'hand{side}', arm, (side * 0.15, 0.06, 0.15))
    S.sphere(f'palm{side}', 0.028, (0, 0, 0), mat['hull'], hand, seg=10)
    S.sphere(f'orb{side}', 0.045, (0, 0.01, 0.07), mat['core'], hand, seg=14)
    L.torus(f'orb_ring{side}', 0.06, 0.006, (0, 0.01, 0.07), mat['glow'], hand, rot=(math.radians(70), 0, 0), seg=24)
    return arm, hand


def _circling(frame, mat):
    ring = F.joint('circling', frame, (0, 0, 0.42))
    for k in range(ORBS):
        a = 2 * math.pi * k / ORBS
        S.sphere(f'moon{k}', 0.032, (math.cos(a) * 0.3, math.sin(a) * 0.3, 0.06 * math.sin(a * 2)), mat['core'], ring, seg=12)
    L.torus('moon_path', 0.3, 0.004, (0, 0, 0), mat['glow'], ring, seg=48)
    return ring


def build():
    root = S.root('luminary')
    M.set_reference(root)
    mat = L.materials('luminary')
    frame = F.joint('frame', root, (0, 0, BODY_Z))
    _robe(frame, mat)
    head = _head(frame, mat)
    arms = [_arm(frame, mat, s) for s in (-1, 1)]
    circling = _circling(frame, mat)
    crown = [L.halo(f'crown{k}', frame, 0.1 + k * 0.035, 0.86 + k * 0.06, mat, studs=3 + k, tilt=4 * k) for k in range(3)]
    flashes = [L.beam_flash(f'flash{side}', (side * 0.31, 0.08, 0.8), frame, mat, 0.07) for side in (-1, 1)]
    model = {'root': root, 'frame': frame, 'rings': crown + [circling], 'flashes': flashes, 'arms': arms, 'head': head}
    pose(model, 'stand')
    return model


def pose(model, name):
    step = L.hover(model, name, BODY_Z, lean=2.0, bob=0.02)
    lift = {'act0': 25, 'act1': 40}.get(name, 6 * math.sin(step * math.pi / 2))
    for (arm, hand), side in zip(model['arms'], (-1, 1)):
        arm.rotation_euler = (math.radians(-lift), 0, math.radians(side * lift * 0.3))
        hand.rotation_euler = (math.radians(lift * 0.5), 0, 0)
    model['head'].rotation_euler.x = math.radians(-8 if name == 'act1' else 0)


SHEETS = [{'name': 'luminary', 'dirs': 16, 'poses': POSES, 'ortho': 2.8, 'target': (0.4, 0.15, 0.55),
           'samples': 48, 'preview_angle': 35.0}]
