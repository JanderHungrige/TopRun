"""The brute (doc 150): a heavy six-legged ram, plated like a tank. A wide bone-rimmed head shield with tusks, small
glowing eyes under it, overlapping back plates with spines, thick legs. It lowers its head and rams. 16 × 7 poses."""
from kit import creature as C
from kit import figure as F

SET = 'hive'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
SCALE = 1.08
BODY_Z = 0.36


def _plates(j, mat):
    body = j['body']
    for k in range(4):
        y = 0.22 - k * 0.2
        C.shell(f'plate{k}', 0.26 - k * 0.02, (0, y, 0.1 - k * 0.015), mat['shell'], body,
                scale=(1.15, 0.85, 0.62), rot=(-0.25, 0, 0), bumps=0.03)
    C.shell('belly', 0.24, (0, -0.1, -0.06), mat['flesh'], body, scale=(1.0, 1.7, 0.55), bumps=0.0)
    C.spines('spine', body, mat, [(x, 0.15 - k * 0.2, 0.26 - k * 0.02) for k in range(4) for x in (-0.1, 0.1)],
             length=0.09, r=0.03)


def _head(j, mat):
    head = j['head'] = F.joint('head', j['body'], (0, 0.42, 0.04))
    C.shell('shield', 0.2, (0, 0.05, 0.08), mat['shell'], head, scale=(1.55, 0.55, 1.0), rot=(-0.35, 0, 0),
            bumps=0.03)
    C.shell('rim', 0.21, (0, 0.03, 0.08), mat['limb'], head, scale=(1.6, 0.4, 1.05), rot=(-0.35, 0, 0), bumps=0.01)
    C.shell('snout', 0.12, (0, 0.14, -0.04), mat['shell'], head, scale=(1.2, 1.0, 0.8), bumps=0.01)
    C.eyes(head, mat, [(-0.09, 0.2, 0.0), (0.09, 0.2, 0.0)], r=0.025)
    for side in (-1, 1):
        C.cone(f'tusk{side}', (side * 0.1, 0.2, -0.06), (side * 0.2, 0.38, 0.0), 0.04, 0.005, mat['bone'], head)


def build():
    j, mat = C.start('brute', SCALE, BODY_Z, base=(0.2, 0.03, 0.025))
    _plates(j, mat)
    _head(j, mat)
    C.legs6(j, j['body'], 0.24, (0.22, -0.04, -0.3), -BODY_Z, 0.22, 0.075, (mat['limb'], mat['limb']),
            knee_up=0.1)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


def pose(model, name):
    if name.startswith('walk'):
        f = int(name[4])
        p = C.walk(f, {'body@': (0, 0, BODY_Z + 0.015 * (f % 2)), 'body': (0, 2 * ((f % 4) - 1.5), 0)}, swing=16,
                   lift=14)
    elif name == 'act0':  # head down, braced
        p = {'head': (22, 0, 0), 'body': (6, 0, 0), 'body@': (0, -0.03, BODY_Z - 0.03)}
    elif name == 'act1':  # the ram
        p = {'head': (8, 0, 0), 'body': (4, 0, 0), 'body@': (0, 0.1, BODY_Z - 0.01)}
    else:
        p = {'body@': (0, 0, BODY_Z)}
    C.apply(model['joints'], p)


# Lossy alpha: the baked shadow in it packs a third smaller, no visible change (doc 182, the wave 12 budget).
SHEETS = [{'name': 'brute', 'alpha_q': 70, 'dirs': 16, 'poses': POSES, 'ortho': 1.9, 'target': (0.35, 0.12, 0.25),
           'samples': 48, 'preview_angle': 35.0}]
