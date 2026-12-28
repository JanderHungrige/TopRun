"""The drone (doc 150): the Swarm's small worker. A round, ridged back shell, a low head with glowing eyes and short
bone mandibles, a glowing gather sac under its tail, six short legs. 16 directions × 7 poses."""

from kit import creature as C
from kit import figure as F
from kit import organic as O
from kit import materials as M
from kit import shapes as S

SET = 'hive'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
SCALE = 0.52
BODY_Z = 0.3


def _head(j, mat):
    head = j['head'] = F.joint('head', j['body'], (0.0, 0.36, -0.02))
    C.shell('head', 0.17, (0, 0.08, 0), mat['shell'], head, scale=(1.15, 0.95, 0.75), bumps=0.02)
    for side in (-1, 1):
        S.sphere(f'eye{side}', 0.035, (side * 0.09, 0.2, 0.06), mat['glow'], head, seg=10)
        jaw = j[f'jaw{side}'] = F.joint(f'jaw{side}', head, (side * 0.07, 0.2, -0.05))
        C.cone(f'mandible{side}', (0, 0, 0), (side * 0.05, 0.1, -0.01), 0.03, 0.02, mat['bone'], jaw)
        C.cone(f'hook{side}', (side * 0.05, 0.1, -0.01), (-side * 0.03, 0.17, -0.03), 0.02, 0.004, mat['bone'], jaw)


def _body(j, mat):
    body = j['body']
    C.shell('back', 0.3, (0, -0.06, 0.05), mat['shell'], body, scale=(1.0, 1.3, 0.72), bumps=0.035)
    C.shell('belly', 0.24, (0, -0.04, -0.06), mat['flesh'], body, scale=(0.95, 1.25, 0.55), bumps=0.0)
    S.sphere('sac', 0.12, (0, -0.4, -0.04), mat['glow'], body, scale=(1.0, 1.1, 0.85), seg=14)
    for i in range(4):
        C.cone(f'spine{i}', (0, -0.22 + i * 0.12, 0.25 - abs(i - 1.5) * 0.02),
               (0, -0.26 + i * 0.12, 0.33 - abs(i - 1.5) * 0.02), 0.025, 0.004, mat['bone'], body, verts=6)


def build():
    root = S.root('drone')
    root.scale = (SCALE, SCALE, SCALE)
    M.set_reference(root)
    mat = O.materials('drone', base=(0.2, 0.05, 0.03))
    j = {'root': root, 'body': F.joint('body', root, (0, 0, BODY_Z))}
    _body(j, mat)
    _head(j, mat)
    C.legs6(j, j['body'], 0.22, (0.2, -0.02, -0.24), -BODY_Z, 0.26, 0.032, (mat['limb'], mat['limb']))
    pose({'joints': j}, 'stand')
    return {'root': root, 'joints': j}


def pose(model, name):
    if name.startswith('walk'):
        p = C.walk(int(name[4]), {'body@': (0, 0, BODY_Z + (0.015 if name in ('walk1', 'walk3') else 0))})
    elif name == 'act0':  # mandibles open, head up
        p = {'head': (-14, 0, 0), 'jaw-1': (0, 0, -30), 'jaw1': (0, 0, 30), 'body@': (0, 0, BODY_Z)}
    elif name == 'act1':  # dug in: head down, mandibles shut
        p = {'head': (24, 0, 0), 'body': (10, 0, 0), 'jaw-1': (0, 0, 12), 'jaw1': (0, 0, -12),
             'body@': (0, 0, BODY_Z - 0.04)}
    else:
        p = {'body@': (0, 0, BODY_Z)}
    C.apply(model['joints'], p)


SHEETS = [{'name': 'drone', 'dirs': 16, 'poses': POSES, 'ortho': 1.2, 'target': (0.22, 0.12, 0.1),
           'samples': 48, 'preview_angle': 35.0}]
