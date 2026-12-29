"""The nurse (doc 212): a soft, pale-bellied creature on four short legs carrying a swollen brood sac of wine flesh,
with long feeding tubes hanging from its head, glowing at their tips. act0 the tubes reach, act1 they feed. 16
directions × 7 poses."""
from kit import creature as C
from kit import figure as F
from kit import organic as O
from kit import shapes as S

SET = 'hive'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
SCALE = 0.68
BODY_Z = 0.26
TUBES = [(-0.06, 0.0), (0.06, 0.0), (-0.025, 0.02), (0.025, 0.02)]
LEGS = ('l0l', 'l0r', 'l1l', 'l1r')


def _tubes(j, mat):
    head = j['head'] = F.joint('head', j['body'], (0, 0.24, 0.04))
    C.shell('head', 0.085, (0, 0.04, 0), mat['shell'], head, scale=(1.15, 1.0, 0.8), bumps=0.01)
    C.eyes(head, mat, [(-0.05, 0.09, 0.04), (0.05, 0.09, 0.04)], r=0.016)
    for k, (x, z) in enumerate(TUBES):
        t = j[f'tube{k}'] = F.joint(f'tube{k}', head, (x, 0.1, z - 0.02))
        C.cone(f'tube{k}a', (0, 0, 0), (x * 0.6, 0.1, -0.08), 0.018, 0.014, mat['pale'], t, verts=8)
        C.cone(f'tube{k}b', (x * 0.6, 0.1, -0.08), (x, 0.16, -0.2), 0.014, 0.008, mat['pale'], t, verts=8)
        S.sphere(f'tube{k}tip', 0.016, (x, 0.16, -0.2), mat['glow'], t, seg=8)


def build():
    j, mat = C.start('nurse', SCALE, BODY_Z, base=(0.19, 0.04, 0.04))
    mat['pale'] = O.flesh('nurse_pale', col=(0.6, 0.42, 0.38))
    body = j['body']
    C.shell('thorax', 0.13, (0, 0.12, 0.0), mat['shell'], body, scale=(1.1, 1.1, 0.8))
    sac = j['sac'] = F.joint('sac', body, (0, -0.14, 0.02))
    C.shell('sac', 0.22, (0, 0, 0), mat['flesh'], sac, scale=(1.05, 1.2, 0.95), bumps=0.015)
    C.shell('belly', 0.16, (0, -0.02, -0.1), mat['pale'], sac, scale=(1.0, 1.2, 0.6), bumps=0.0)
    for k, (x, y) in enumerate(((-0.12, 0.04), (0.12, 0.02), (0.0, -0.14), (-0.08, -0.12), (0.09, -0.13))):
        S.sphere(f'egg{k}', 0.035, (x, y, 0.17), mat['glow'], sac, seg=10)
    _tubes(j, mat)
    C.legs6(j, body, 0.14, (0.12, -0.12), -BODY_Z, 0.18, 0.026, (mat['limb'], mat['limb']), knee_up=0.08)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


def _sway(a):
    return {f'tube{k}': (a * (1 if k % 2 else -1), 0, 0) for k in range(len(TUBES))}


def pose(model, name):
    if name.startswith('walk'):
        f = int(name[4])
        p = C.walk(f, {'body@': (0, 0, BODY_Z + 0.015 * (f % 2)), **_sway(8 * (f % 2))}, legs=LEGS,
                   group_a={'l0l', 'l1r'})
    elif name == 'act0':  # the tubes reach forward
        p = {'body@': (0, 0, BODY_Z), 'head': (-14, 0, 0), **{f'tube{k}': (-35, 0, 0) for k in range(len(TUBES))}}
    elif name == 'act1':  # feeding, the sac pulsing
        p = {'body@': (0, 0, BODY_Z - 0.02), 'head': (10, 0, 0), 'sac%': 1.08,
             **{f'tube{k}': (-20, 0, 0) for k in range(len(TUBES))}}
    else:
        p = {'body@': (0, 0, BODY_Z)}
    C.apply(model['joints'], p)


SHEETS = [{'name': 'nurse', 'alpha_q': 70, 'dirs': 16, 'poses': POSES, 'ortho': 1.4, 'target': (0.3, 0.12, 0.2),
           'samples': 48, 'preview_angle': 35.0}]
