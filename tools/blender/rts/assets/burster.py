"""The burster (doc 212): a round, swollen grub on six short legs, its belly a taut bag of glowing acid under a thin
cracked shell, a small head with stubby mandibles. It runs in and bursts: act0 the belly swells, act1 it crouches,
about to go. 16 directions × 7 poses."""
from kit import creature as C
from kit import figure as F
from kit import shapes as S

SET = 'hive'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
SCALE = 0.55
BODY_Z = 0.24
# glowing acid blisters bulging between the plates and on the flanks
BLISTERS = [(-0.2, 0.02, 0.06, 0.07), (0.21, -0.02, 0.05, 0.07), (-0.16, -0.18, 0.04, 0.06), (0.17, -0.17, 0.06, 0.06),
            (0.0, -0.27, 0.06, 0.06), (-0.07, 0.17, 0.12, 0.05), (0.08, 0.16, 0.12, 0.05), (0.0, -0.06, 0.2, 0.06)]


def _belly(j, mat):
    belly = j['belly'] = F.joint('belly', j['body'], (0, -0.06, 0.04))
    C.shell('belly', 0.26, (0, 0, 0), mat['flesh'], belly, scale=(1.0, 1.15, 0.92), bumps=0.012, seg=22)
    for k, (x, y, z, r) in enumerate(BLISTERS):
        S.sphere(f'blister{k}', r, (x, y, z), mat['glow'], belly, seg=12)
    for k, (x, y, r) in enumerate(((0.0, 0.08, 0.17), (-0.13, -0.09, 0.12), (0.13, -0.1, 0.12), (0.0, -0.22, 0.11))):
        C.shell(f'plate{k}', r, (x, y, 0.19), mat['shell'], belly, scale=(1.1, 1.0, 0.45), bumps=0.012, seg=14)
    for k, x in enumerate((-0.17, 0.17)):
        S.cyl(f'vein{k}', 0.012, 0.36, (x, -0.04, 0.06), mat['flesh'], belly, rot=(1.5708, 0, 0), verts=6)


def _head(j, mat):
    head = j['head'] = F.joint('head', j['body'], (0, 0.24, 0.0))
    C.shell('head', 0.1, (0, 0.04, 0), mat['shell'], head, scale=(1.15, 1.0, 0.8), bumps=0.01)
    for side in (-1, 1):
        C.cone(f'mandible{side}', (side * 0.05, 0.1, -0.03), (side * 0.02, 0.17, -0.05), 0.022, 0.004, mat['bone'], head)
    C.eyes(head, mat, [(-0.05, 0.1, 0.04), (0.05, 0.1, 0.04)], r=0.018)


def build():
    j, mat = C.start('burster', SCALE, BODY_Z, base=(0.2, 0.04, 0.03))
    _belly(j, mat)
    _head(j, mat)
    C.legs6(j, j['body'], 0.16, (0.14, -0.04, -0.2), -BODY_Z, 0.18, 0.026, (mat['limb'], mat['limb']), knee_up=0.1)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


def pose(model, name):
    if name.startswith('walk'):
        f = int(name[4])
        p = C.walk(f, {'body@': (0, 0, BODY_Z + 0.02 * (f % 2)), 'belly%': 1.0 + 0.03 * (f % 2)}, swing=28)
    elif name == 'act0':  # the belly swells
        p = {'body@': (0, 0, BODY_Z + 0.02), 'belly%': 1.18, 'head': (-12, 0, 0)}
    elif name == 'act1':  # crouched, about to burst
        p = {'body@': (0, 0.02, BODY_Z - 0.05), 'belly%': 1.3, 'head': (14, 0, 0), 'body': (8, 0, 0)}
    else:
        p = {'body@': (0, 0, BODY_Z)}
    C.apply(model['joints'], p)


SHEETS = [{'name': 'burster', 'alpha_q': 70, 'dirs': 16, 'poses': POSES, 'ortho': 1.2, 'target': (0.25, 0.1, 0.15),
           'samples': 48, 'preview_angle': 35.0}]
