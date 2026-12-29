"""The feeler (doc 212): a floating, veined sac of wine flesh held up by two small beating wings, two long
antennae sweeping ahead and clusters of glowing eyes round its front; thin tendrils trail below. Unarmed — it finds
the hidden. Its walk frames are the wing beat, act0/act1 the antennae sweep. 16 directions × 7 poses, without a
baked shadow, and a shadow sheet lifted to the fliers' height."""
from kit import creature as C
from kit import figure as F
from kit import organic as O
from kit import shapes as S

SET = 'hive'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
SCALE = 0.7
BODY_Z = 0.36
FLY = 1.175  # cells: the game draws fliers 1.4 rows up
BEAT = [34, 6, -26, 6]
EYES = [(-0.09, 0.17, 0.06), (0.09, 0.17, 0.06), (-0.05, 0.2, 0.11), (0.05, 0.2, 0.11), (0.0, 0.21, 0.02),
        (-0.12, 0.12, 0.13), (0.12, 0.12, 0.13)]


def _antennae(j, mat):
    for side in (-1, 1):
        a = j[f'ant{side}'] = F.joint(f'ant{side}', j['body'], (side * 0.05, 0.16, 0.12))
        C.cone(f'ant{side}a', (0, 0, 0), (side * 0.08, 0.2, 0.12), 0.016, 0.011, mat['limb'], a, verts=6)
        C.cone(f'ant{side}b', (side * 0.08, 0.2, 0.12), (side * 0.14, 0.44, 0.08), 0.011, 0.003, mat['limb'], a, verts=6)
        S.sphere(f'ant{side}tip', 0.016, (side * 0.14, 0.44, 0.08), mat['glow'], a, seg=8)


def build():
    j, mat = C.start('feeler', SCALE, BODY_Z, base=(0.2, 0.04, 0.04))
    mat['wing'] = O.membrane('feeler_wing')
    body = j['body']
    C.shell('sac', 0.2, (0, 0, 0), mat['flesh'], body, scale=(1.0, 1.1, 0.95), bumps=0.02)
    C.shell('cap', 0.15, (0, 0.03, 0.1), mat['shell'], body, scale=(1.1, 1.2, 0.55), bumps=0.012)
    C.eyes(body, mat, EYES, r=0.022)
    for side in (-1, 1):
        w = j[f'wing{side}'] = F.joint(f'wing{side}', body, (side * 0.1, -0.02, 0.14))
        S.sphere(f'wing{side}', 0.5, (side * 0.15, -0.04, 0), mat['wing'], w, scale=(0.3, 0.14, 0.01), rot=(0, 0, side * 0.3),
                 seg=14)
    for k, x in enumerate((-0.08, 0.0, 0.08)):
        C.cone(f'tendril{k}', (x, -0.04, -0.15), (x * 1.4, -0.12, -0.34), 0.016, 0.003, mat['flesh'], body, verts=6)
    _antennae(j, mat)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


def _beat(angle, extra=None):
    p = {f'wing{s}': (0, -s * angle, 0) for s in (-1, 1)}
    p.update(extra or {})
    return p


def pose(model, name):
    if name.startswith('walk'):
        f = int(name[4])
        p = _beat(BEAT[f], {'body@': (0, 0, BODY_Z + (0.02 if f == 2 else 0.0))})
    elif name == 'act0':  # the antennae sweep left
        p = _beat(20, {'ant-1': (0, 0, 22), 'ant1': (0, 0, 22)})
    elif name == 'act1':  # and right
        p = _beat(-8, {'ant-1': (0, 0, -22), 'ant1': (0, 0, -22)})
    else:
        p = _beat(4)
    C.apply(model['joints'], p)


SHEETS = [
    {'name': 'feeler', 'dirs': 16, 'poses': POSES, 'ortho': 1.4, 'target': (0.0, 0.1, 0.3), 'catcher': False,
     'samples': 48, 'preview_angle': 35.0},
    {'name': 'feeler_shadow', 'dirs': 16, 'poses': POSES, 'ortho': 2.4, 'target': (1.0, 0.5, 0.0), 'shadow_only': True,
     'lift': FLY, 'samples': 32},
]
