"""The quill (doc 212): a low, broad beetle with a fan of long bone quills along its back that it raises and flicks
up at fliers. act0 the fan raised and aimed up, act1 the flick. 16 directions × 7 poses."""
import math

from kit import creature as C
from kit import figure as F
from kit import shapes as S

SET = 'hive'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
SCALE = 0.72
BODY_Z = 0.24
QUILLS = 7


def _fan(j, mat):
    fan = j['fan'] = F.joint('fan', j['body'], (0, -0.08, 0.12))
    for k in range(QUILLS):
        a = math.radians(-60 + k * 20)
        x, y = math.sin(a) * 0.12, -math.cos(a) * 0.04
        tip = (math.sin(a) * 0.3, -0.16 - math.cos(a) * 0.1, 0.3 + 0.06 * math.cos(a))
        C.cone(f'quill{k}', (x, y, 0), tip, 0.02, 0.003, mat['bone'], fan, verts=6)
        S.sphere(f'quill_root{k}', 0.022, (x, y, 0), mat['glow'], fan, seg=8)


def build():
    j, mat = C.start('quill', SCALE, BODY_Z, base=(0.17, 0.03, 0.04))
    body = j['body']
    C.shell('thorax', 0.16, (0, 0.16, 0.0), mat['shell'], body, scale=(1.15, 1.0, 0.65))
    C.shell('abdomen', 0.22, (0, -0.16, -0.01), mat['shell'], body, scale=(1.25, 1.3, 0.55))
    C.shell('head', 0.09, (0, 0.32, -0.02), mat['shell'], body, scale=(1.2, 1.0, 0.75), bumps=0.01)
    C.eyes(body, mat, [(-0.06, 0.38, 0.02), (0.06, 0.38, 0.02), (0.0, 0.39, 0.05)], r=0.018)
    for side in (-1, 1):
        C.cone(f'horn{side}', (side * 0.06, 0.36, 0.02), (side * 0.1, 0.46, 0.08), 0.02, 0.004, mat['bone'], body)
    _fan(j, mat)
    C.legs6(j, body, 0.22, (0.18, -0.02, -0.24), -BODY_Z, 0.24, 0.028, (mat['limb'], mat['limb']), knee_up=0.1)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


def pose(model, name):
    if name.startswith('walk'):
        f = int(name[4])
        p = C.walk(f, {'body@': (0, 0, BODY_Z + 0.012 * (f % 2)), 'fan': (12, 0, 0)})
    elif name == 'act0':  # the fan raised, aimed up
        p = {'body@': (0, 0, BODY_Z + 0.03), 'body': (-8, 0, 0), 'fan': (-28, 0, 0)}
    elif name == 'act1':  # the flick
        p = {'body@': (0, 0, BODY_Z + 0.02), 'body': (-4, 0, 0), 'fan': (-48, 0, 0), 'fan%': 1.06}
    else:
        p = {'body@': (0, 0, BODY_Z), 'fan': (12, 0, 0)}
    C.apply(model['joints'], p)


SHEETS = [{'name': 'quill', 'alpha_q': 70, 'dirs': 16, 'poses': POSES, 'ortho': 1.5, 'target': (0.3, 0.12, 0.2),
           'samples': 48, 'preview_angle': 35.0}]
