"""The spitter (doc 150): a beetle carrying a swollen, glowing acid sac on its back, ringed by chitin straps, and a
long jointed neck ending in a spout. It rears up to spit. The detail pass (kit/hive_wear, doc 219): bone barbs down
the neck and through the sac's skin, chitin scutes on the thorax, a pore either side of the abdomen, pale scratches
on its flanks and acid drool at the spout. 16 directions × 7 poses."""
import math

from kit import creature as C
from kit import figure as F
from kit import hive_wear as H
from kit import shapes as S

SET = 'hive'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
SCALE = 0.72
BODY_Z = 0.3


def _sac(j, mat):
    sac = j['sac'] = F.joint('sac', j['body'], (0, -0.18, 0.2))
    S.sphere('sac', 0.22, (0, 0, 0.04), mat['glow'], sac, scale=(1.0, 1.15, 0.9), seg=18)
    for k, y in enumerate((-0.12, 0.0, 0.12)):
        S.cyl(f'strap{k}', 0.205 - abs(y) * 0.35, 0.035, (0, y, 0.04), mat['shell'], sac, rot=(1.5708, 0, 0), verts=18)


def _neck(j, mat):
    neck = j['neck'] = F.joint('neck', j['body'], (0, 0.3, 0.08))
    C.cone('neck0', (0, 0, 0), (0, 0.1, 0.16), 0.07, 0.06, mat['shell'], neck)
    mid = j['neck1'] = F.joint('neck1', neck, (0, 0.1, 0.16))
    C.cone('neck1', (0, 0, 0), (0, 0.14, 0.08), 0.06, 0.05, mat['shell'], mid)
    head = j['head'] = F.joint('head', mid, (0, 0.14, 0.08))
    C.shell('head', 0.08, (0, 0.04, 0), mat['shell'], head, scale=(1.1, 1.2, 0.8), bumps=0.01)
    C.cone('spout', (0, 0.1, 0), (0, 0.18, -0.02), 0.04, 0.03, mat['flesh'], head)
    S.sphere('mouth', 0.026, (0, 0.18, -0.02), mat['glow'], head, seg=8)
    C.eyes(head, mat, [(-0.06, 0.07, 0.04), (0.06, 0.07, 0.04)], r=0.02)


THORAX = ((0, 0.18, 0.0), (0.17, 0.204, 0.119))  # centres and radii of the shells
ABDOMEN = ((0, -0.2, -0.02), (0.252, 0.324, 0.149))
SAC = ((0, 0, 0.04), (0.22, 0.253, 0.198))  # in the sac joint


def _top(shell, u, v, lift=0.0):
    (cx, cy, cz), (a, b, c) = shell
    return cx + u, cy + v, cz + c * math.sqrt(max(0.0, 1 - (u / a) ** 2 - (v / b) ** 2)) + lift


def _detail(j, mat):
    body = j['body']
    H.barbs('neck_barb', j['neck'], mat, (0, -0.016, 0.088), (0, 0.035, 0.056), 2, length=0.05, lean=(0, -0.7, 0.7))
    H.barbs('neck1_barb', j['neck1'], mat, (0, 0.017, 0.067), (0, 0.056, 0.032), 2, length=0.045, lean=(0, -0.6, 0.8))
    for k, (u, v) in enumerate(((-0.1, 0.1), (0.1, 0.1), (-0.11, -0.1), (0.11, -0.1))):  # barbs through the sac
        H.barbs(f'sac_barb{k}', j['sac'], mat, _top(SAC, u, v, -0.01), (0, 0, 0), 1, length=0.08,
                lean=(u * 4, v * 3, 0.8))
    H.scutes('scute', body, mat, [(*_top(THORAX, s * 0.1, v, -0.015), s * 0.3) for s in (-1, 1) for v in (0.08, -0.0)],
             size=0.055, flat=0.45)
    H.pores('pore', body, mat, [_top(ABDOMEN, s * 0.21, -0.08, -0.004) for s in (-1, 1)], r=0.022)
    H.scars('scar', body, mat, [(*_top(ABDOMEN, -0.22, 0.05, 0.002), 1.2), (*_top(ABDOMEN, 0.21, -0.18, 0.002), -1.0)],
            length=0.06)
    H.drool('drool', j['head'], mat, (0.0, 0.18, -0.045), n=2, length=0.04)


def build():
    j, mat = C.start('spitter', SCALE, BODY_Z, base=(0.16, 0.03, 0.05))
    body = j['body']
    C.shell('thorax', 0.17, (0, 0.18, 0.0), mat['shell'], body, scale=(1.0, 1.2, 0.7))
    C.shell('abdomen', 0.24, (0, -0.2, -0.02), mat['shell'], body, scale=(1.05, 1.35, 0.62))
    _sac(j, mat)
    _neck(j, mat)
    C.legs6(j, body, 0.2, (0.2, -0.04, -0.28), -BODY_Z, 0.28, 0.03, (mat['limb'], mat['limb']))
    _detail(j, mat)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


def pose(model, name):
    if name.startswith('walk'):
        f = int(name[4])
        p = C.walk(f, {'body@': (0, 0, BODY_Z + 0.015 * (f % 2)), 'neck': (-10, 0, 0)})
    elif name == 'act0':  # reared up, the sac swollen, the spout aimed
        p = {'body': (-16, 0, 0), 'body@': (0, 0, BODY_Z + 0.05), 'neck': (-30, 0, 0), 'neck1': (20, 0, 0),
             'sac%': 1.15}
    elif name == 'act1':  # the spit: neck thrown forward, the sac squeezed
        p = {'body': (-6, 0, 0), 'body@': (0, 0.03, BODY_Z + 0.02), 'neck': (20, 0, 0), 'neck1': (10, 0, 0),
             'head': (-10, 0, 0), 'sac%': 0.88}
    else:
        p = {'body@': (0, 0, BODY_Z), 'neck': (-10, 0, 0)}
    C.apply(model['joints'], p)


# Lossy alpha: the baked shadow in it packs a third smaller, no visible change (doc 182, the wave 12 budget).
SHEETS = [{'name': 'spitter', 'alpha_q': 70, 'dirs': 16, 'poses': POSES, 'ortho': 1.5, 'target': (0.3, 0.12, 0.2),
           'samples': 48, 'preview_angle': 35.0, 'px': 96}]
