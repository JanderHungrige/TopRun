"""The warrior (doc 150): a fast, low mantis-beetle. Two bone scythes on long forelimbs, four running legs, a
sloping abdomen with spines, four glowing eyes. The detail pass (kit/hive_wear, doc 219): chitin scutes on the
thorax and the abdomen's flanks, bone barbs along the scythe arms, a pore and a short vein either side of the abdomen
and pale scratches across the thorax. 16 directions × 7 poses."""
import math

from kit import creature as C
from kit import figure as F
from kit import hive_wear as H

SET = 'hive'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
SCALE = 0.72
BODY_Z = 0.34
PAIRS = ('l0l', 'l0r', 'l1l', 'l1r')


def _scythes(j, mat):
    for side in (-1, 1):
        arm = j[f'arm{side}'] = F.joint(f'arm{side}', j['body'], (side * 0.11, 0.3, 0.06))
        C.cone(f'upper{side}', (0, 0, 0), (side * 0.08, 0.2, 0.34), 0.055, 0.045, mat['limb'], arm)
        fore = j[f'fore{side}'] = F.joint(f'fore{side}', arm, (side * 0.08, 0.2, 0.34))
        C.cone(f'blade{side}', (0, 0, 0), (side * 0.03, 0.42, -0.16), 0.055, 0.008, mat['bone'], fore)
        for k in range(3):
            y = 0.07 + k * 0.07
            C.cone(f'tooth{side}{k}', (side * 0.005, y, -y * 0.4), (side * 0.005, y - 0.02, -y * 0.4 - 0.05), 0.012,
                   0.002, mat['bone'], fore, verts=5)


def _body(j, mat):
    body = j['body']
    C.shell('thorax', 0.17, (0, 0.14, 0.05), mat['shell'], body, scale=(0.95, 1.4, 0.8), bumps=0.025)
    C.shell('abdomen', 0.22, (0, -0.32, 0.06), mat['shell'], body, scale=(1.0, 1.55, 0.72), rot=(0.2, 0, 0))
    C.shell('belly', 0.17, (0, -0.28, -0.04), mat['flesh'], body, scale=(0.9, 1.6, 0.5), bumps=0.0)
    C.spines('spine', body, mat, [(0.0, -0.2 - i * 0.1, 0.2 - i * 0.02) for i in range(4)], length=0.12)
    head = j['head'] = F.joint('head', body, (0, 0.38, 0.1))
    C.shell('head', 0.11, (0, 0.06, 0), mat['shell'], head, scale=(1.25, 1.0, 0.8), bumps=0.015)
    C.eyes(head, mat, [(x, 0.14, 0.04 + abs(x) * 0.3) for x in (-0.08, -0.04, 0.04, 0.08)], r=0.022)
    for side in (-1, 1):
        C.cone(f'mand{side}', (side * 0.05, 0.14, -0.04), (side * 0.01, 0.22, -0.06), 0.02, 0.004, mat['bone'], head)


THORAX = ((0, 0.14, 0.05), (0.1615, 0.238, 0.136), 0.0)  # centre, radii and tilt of the shells
ABDOMEN = ((0, -0.32, 0.06), (0.22, 0.341, 0.158), 0.2)


def _top(shell, u, v, lift=0.0):
    """A point on top of a shell, `u` across and `v` along its own axes from the centre."""
    (cx, cy, cz), (a, b, c), tilt = shell
    w = c * math.sqrt(max(0.0, 1 - (u / a) ** 2 - (v / b) ** 2)) + lift
    return cx + u, cy + v * math.cos(tilt) - w * math.sin(tilt), cz + v * math.sin(tilt) + w * math.cos(tilt)


def _detail(j, mat):
    body = j['body']
    pts = [(*_top(THORAX, s * 0.1, v, -0.015), s * 0.3) for s in (-1, 1) for v in (0.06, -0.06)]
    pts += [(*_top(ABDOMEN, s * 0.15, v, -0.02), s * 0.2) for s in (-1, 1) for v in (0.08, -0.08)]
    H.scutes('scute', body, mat, pts, size=0.06, flat=0.45)
    for side in (-1, 1):  # barbs down the outer edge of each scythe arm
        H.barbs(f'arm_barb{side}', j[f'arm{side}'], mat, (side * 0.072, 0.06, 0.102), (side * 0.016, 0.04, 0.068), 3,
                length=0.05, lean=(side * 0.8, -0.3, 0.5))
    H.pores('pore', body, mat, [_top(ABDOMEN, s * 0.13, -0.2, -0.004) for s in (-1, 1)], r=0.022)
    H.veins('vein', body, mat, [[_top(ABDOMEN, s * (0.1 + 0.01 * math.sin(k * 1.5)), 0.12 - k * 0.04, -0.003)
                                 for k in range(5)] for s in (-1, 1)], r=0.007)
    H.scars('scar', body, mat, [(*_top(THORAX, -0.05, 0.08, 0.002), 0.6), (*_top(THORAX, 0.06, -0.02, 0.002), -0.5)],
            length=0.06)


def build():
    j, mat = C.start('warrior', SCALE, BODY_Z, base=(0.22, 0.03, 0.03))
    _body(j, mat)
    _scythes(j, mat)
    C.legs6(j, j['body'], 0.12, (0.0, -0.3), -BODY_Z, 0.32, 0.03, (mat['limb'], mat['limb']), spread=0.3)
    _detail(j, mat)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


GUARD = {'arm-1': (-10, 0, 0), 'arm1': (-10, 0, 0), 'fore-1': (-20, 0, 0), 'fore1': (-20, 0, 0)}


def pose(model, name):
    if name.startswith('walk'):
        f = int(name[4])
        p = C.walk(f, {**GUARD, 'body@': (0, 0, BODY_Z + 0.02 * (f % 2))}, legs=PAIRS, swing=28,
                   group_a={'l0l', 'l1r'})
    elif name == 'act0':  # scythes raised high
        p = {'arm-1': (-45, 0, 10), 'arm1': (-45, 0, -10), 'fore-1': (-50, 0, 0), 'fore1': (-50, 0, 0),
             'body': (-12, 0, 0), 'body@': (0, 0, BODY_Z + 0.03)}
    elif name == 'act1':  # the slash: scythes down and forward
        p = {'arm-1': (40, 0, -6), 'arm1': (40, 0, 6), 'fore-1': (35, 0, 0), 'fore1': (35, 0, 0),
             'body': (10, 0, 0), 'head': (10, 0, 0), 'body@': (0, 0.06, BODY_Z - 0.03)}
    else:
        p = {**GUARD, 'body@': (0, 0, BODY_Z)}
    C.apply(model['joints'], p)


# Lossy alpha: the baked shadow in it packs a third smaller, no visible change (doc 182, the wave 12 budget).
SHEETS = [{'name': 'warrior', 'alpha_q': 70, 'dirs': 16, 'poses': POSES, 'ortho': 1.5, 'target': (0.3, 0.12, 0.15),
           'samples': 48, 'preview_angle': 35.0, 'px': 96}]
