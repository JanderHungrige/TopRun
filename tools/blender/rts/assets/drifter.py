"""The drifter (doc 212): a big, slow floating bladder — a veined dome of wine flesh under a crown of chitin plates,
glowing acid sacs round its rim and long tendrils hanging below that drip acid on what is under it. Its walk frames
are a slow pulse and tendril sway, act0 the bladder squeezes, act1 the drip. 16 directions × 7 poses, without a
baked shadow, and a shadow sheet."""
import math

from kit import creature as C
from kit import figure as F
from kit import shapes as S

SET = 'hive'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
SCALE = 1.1
BODY_Z = 0.5
FLY = 1.175
TENDRILS = 7
SACS = 6


def _tendrils(j, mat):
    for k in range(TENDRILS):
        a = 2 * math.pi * k / TENDRILS
        x, y = math.cos(a) * 0.14, math.sin(a) * 0.14
        t = j[f'tendril{k}'] = F.joint(f'tendril{k}', j['body'], (x, y, -0.14))
        C.cone(f'tendril{k}a', (0, 0, 0), (x * 0.3, y * 0.3, -0.18), 0.022, 0.014, mat['flesh'], t, verts=6)
        C.cone(f'tendril{k}b', (x * 0.3, y * 0.3, -0.18), (x * 0.5, y * 0.5, -0.36), 0.014, 0.004, mat['flesh'], t, verts=6)
        S.sphere(f'drop{k}', 0.016, (x * 0.5, y * 0.5, -0.37), mat['glow'], t, seg=8)


def build():
    j, mat = C.start('drifter', SCALE, BODY_Z, base=(0.15, 0.025, 0.03))
    body = j['body']
    b = j['bladder'] = F.joint('bladder', body, (0, 0, 0))
    C.shell('bladder', 0.28, (0, 0, 0.02), mat['flesh'], b, scale=(1.0, 1.0, 0.8), bumps=0.025)
    for k in range(5):
        a = 2 * math.pi * k / 5
        C.shell(f'plate{k}', 0.12, (math.cos(a) * 0.1, math.sin(a) * 0.1, 0.2), mat['shell'], b, scale=(1.2, 1.0, 0.45),
                rot=(0, 0, a), bumps=0.01, seg=14)
    for k in range(SACS):
        a = 2 * math.pi * (k + 0.5) / SACS
        S.sphere(f'sac{k}', 0.05, (math.cos(a) * 0.26, math.sin(a) * 0.26, -0.04), mat['glow'], b, seg=10)
    C.spines('crown', b, mat, [(0.0, 0.0, 0.26), (0.08, 0.08, 0.24), (-0.08, -0.08, 0.24)], 0.1)
    _tendrils(j, mat)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


def _sway(a):
    return {f'tendril{k}': (a * math.sin(k), a * math.cos(k), 0) for k in range(TENDRILS)}


def pose(model, name):
    if name.startswith('walk'):
        f = int(name[4])
        p = {'body@': (0, 0, BODY_Z + 0.02 * (f % 2)), 'bladder%': 1.0 + 0.03 * (f % 2), **_sway(10 * (1 - 2 * (f // 2)))}
    elif name == 'act0':  # the bladder squeezes
        p = {'body@': (0, 0, BODY_Z), 'bladder%': 0.92, **_sway(4)}
    elif name == 'act1':  # the drip: tendrils hang straight
        p = {'body@': (0, 0, BODY_Z - 0.02), 'bladder%': 1.06}
    else:
        p = {'body@': (0, 0, BODY_Z), **_sway(3)}
    C.apply(model['joints'], p)


SHEETS = [
    {'name': 'drifter', 'dirs': 16, 'poses': POSES, 'ortho': 2.0, 'target': (0.0, 0.1, 0.45), 'catcher': False,
     'samples': 48, 'preview_angle': 35.0},
    {'name': 'drifter_shadow', 'dirs': 16, 'poses': POSES, 'ortho': 3.0, 'target': (1.0, 0.5, 0.0), 'shadow_only': True,
     'lift': FLY, 'samples': 32},
]
