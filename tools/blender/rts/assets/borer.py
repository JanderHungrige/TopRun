"""The borer (doc 212): a heavy, high-backed beetle with thick plates and a long ridged drilling proboscis, an acid
gland glowing under it. act0 the proboscis lowered and aimed, act1 the squirt. 16 directions × 7 poses."""
from kit import creature as C
from kit import figure as F
from kit import shapes as S

SET = 'hive'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
SCALE = 0.82
BODY_Z = 0.3


def _drill(j, mat):
    d = j['drill'] = F.joint('drill', j['body'], (0, 0.32, 0.02))
    C.shell('head', 0.1, (0, 0.03, 0), mat['shell'], d, scale=(1.2, 1.1, 0.85), bumps=0.012)
    C.eyes(d, mat, [(-0.07, 0.08, 0.05), (0.07, 0.08, 0.05)], r=0.018)
    for k in range(4):
        y = 0.1 + k * 0.07
        C.cone(f'drill{k}', (0, y, -0.02 - k * 0.01), (0, y + 0.08, -0.03 - k * 0.012), 0.045 - k * 0.008,
               0.04 - k * 0.008, mat['bone'] if k % 2 else mat['shell'], d, verts=10)
    S.sphere('nozzle', 0.02, (0, 0.4, -0.07), mat['glow'], d, seg=8)


def build():
    j, mat = C.start('borer', SCALE, BODY_Z, base=(0.15, 0.025, 0.03))
    body = j['body']
    C.shell('thorax', 0.19, (0, 0.16, 0.04), mat['shell'], body, scale=(1.1, 1.0, 0.85))
    C.shell('abdomen', 0.27, (0, -0.18, 0.04), mat['shell'], body, scale=(1.0, 1.25, 0.8))
    S.sphere('gland', 0.1, (0, 0.02, -0.12), mat['glow'], body, scale=(1.3, 1.6, 0.6), seg=14)
    C.spines('spine', body, mat, [(-0.12, 0.2, 0.18), (0.12, 0.2, 0.18), (-0.18, -0.1, 0.2), (0.18, -0.1, 0.2)], 0.12)
    _drill(j, mat)
    C.legs6(j, body, 0.22, (0.16, -0.06, -0.26), -BODY_Z, 0.22, 0.036, (mat['limb'], mat['limb']), knee_up=0.12)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


def pose(model, name):
    if name.startswith('walk'):
        f = int(name[4])
        p = C.walk(f, {'body@': (0, 0, BODY_Z + 0.01 * (f % 2)), 'drill': (6, 0, 4 * (f % 2))}, swing=16)
    elif name == 'act0':  # proboscis lowered and aimed
        p = {'body@': (0, 0, BODY_Z - 0.02), 'body': (6, 0, 0), 'drill': (18, 0, 0)}
    elif name == 'act1':  # the squirt: thrown forward
        p = {'body@': (0, 0.03, BODY_Z - 0.03), 'body': (10, 0, 0), 'drill': (8, 0, 0), 'drill@': (0, 0.37, 0.0)}
    else:
        p = {'body@': (0, 0, BODY_Z), 'drill': (6, 0, 0)}
    C.apply(model['joints'], p)


SHEETS = [{'name': 'borer', 'alpha_q': 70, 'dirs': 16, 'poses': POSES, 'ortho': 1.7, 'target': (0.3, 0.12, 0.25),
           'samples': 48, 'preview_angle': 35.0}]
