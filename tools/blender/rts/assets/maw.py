"""The maw (doc 212): the Swarm's capital creature — a huge, slow grub-beetle on eight thick legs, its back a row of
heavy bone-ridged plates, its front one vast round mouth ringed by teeth, glowing acid deep inside. act0 the mouth gapes,
act1 the bite slams down. 16 directions × 7 poses."""
import math

from kit import creature as C
from kit import figure as F
from kit import shapes as S

SET = 'hive'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
SCALE = 1.25
BODY_Z = 0.32
TEETH = 12
EIGHT = ('l0l', 'l0r', 'l1l', 'l1r', 'l2l', 'l2r', 'l3l', 'l3r')


def _mouth(j, mat):
    m = j['mouth'] = F.joint('mouth', j['body'], (0, 0.36, 0.04))
    C.shell('lip', 0.17, (0, 0.02, 0), mat['flesh'], m, scale=(1.1, 0.7, 0.95), bumps=0.01)
    S.sphere('throat', 0.1, (0, 0.09, 0), mat['glow'], m, scale=(1.0, 0.4, 0.9), seg=14)
    for k in range(TEETH):
        a = 2 * math.pi * k / TEETH
        x, z = math.cos(a) * 0.15, math.sin(a) * 0.14
        C.cone(f'tooth{k}', (x, 0.1, z), (x * 0.55, 0.16, z * 0.55), 0.024, 0.003, mat['bone'], m, verts=6)
    jaw = j['jaw'] = F.joint('jaw', m, (0, 0.05, -0.1))
    C.shell('jaw', 0.12, (0, 0.04, -0.03), mat['shell'], jaw, scale=(1.3, 0.8, 0.5), bumps=0.012)
    for side in (-1, 1):
        C.cone(f'tusk{side}', (side * 0.12, 0.08, -0.04), (side * 0.08, 0.24, 0.04), 0.035, 0.004, mat['bone'], jaw)


def _back(body, mat):
    for k, (y, r) in enumerate(((0.2, 0.26), (-0.06, 0.3), (-0.32, 0.27), (-0.54, 0.2))):
        C.shell(f'seg{k}', r, (0, y, 0.02), mat['shell'], body, scale=(1.1, 0.75, 0.82), bumps=0.025)
        C.cone(f'crest{k}', (-r * 0.7, y, r * 0.62), (r * 0.7, y, r * 0.62), 0.028, 0.028, mat['bone'], body, verts=8)
        C.spines(f'horn{k}', body, mat, [(-r * 0.5, y, r * 0.66), (r * 0.5, y, r * 0.66)], 0.14, 0.03)
    for k, x in enumerate((-0.27, 0.27)):
        S.sphere(f'vent{k}', 0.04, (x, -0.06, 0.05), mat['glow'], body, seg=10)


def build():
    j, mat = C.start('maw', SCALE, BODY_Z, base=(0.14, 0.02, 0.025))
    body = j['body']
    _back(body, mat)
    _mouth(j, mat)
    C.eyes(body, mat, [(-0.16, 0.34, 0.2), (0.16, 0.34, 0.2), (-0.1, 0.36, 0.24), (0.1, 0.36, 0.24)], r=0.022)
    C.legs6(j, body, 0.26, (0.18, -0.04, -0.28, -0.48), -BODY_Z, 0.18, 0.06, (mat['limb'], mat['shell']),
            knee_up=0.1, spread=0.2)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


def pose(model, name):
    if name.startswith('walk'):
        f = int(name[4])
        p = C.walk(f, {'body@': (0, 0, BODY_Z + 0.012 * (f % 2)), 'body': (0, 0, 2 * (1 - 2 * (f // 2)))}, legs=EIGHT,
                   swing=14, lift=12, group_a={'l0l', 'l1r', 'l2l', 'l3r'})
    elif name == 'act0':  # the mouth gapes
        p = {'body@': (0, 0, BODY_Z + 0.04), 'body': (-8, 0, 0), 'mouth': (-14, 0, 0), 'jaw': (34, 0, 0)}
    elif name == 'act1':  # the bite slams down
        p = {'body@': (0, 0.04, BODY_Z - 0.03), 'body': (8, 0, 0), 'mouth': (16, 0, 0), 'jaw': (-4, 0, 0)}
    else:
        p = {'body@': (0, 0, BODY_Z)}
    C.apply(model['joints'], p)


SHEETS = [{'name': 'maw', 'alpha_q': 70, 'dirs': 16, 'poses': POSES, 'ortho': 2.6, 'target': (0.35, 0.15, 0.35),
           'samples': 48, 'preview_angle': 35.0}]
