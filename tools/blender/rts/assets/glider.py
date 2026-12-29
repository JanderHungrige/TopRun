"""The glider (doc 150): a flying beetle with two pairs of veined, see-through wings, a slim segmented body and claws
hanging below. Its walk frames are the wing beat; it dives to strike. 16 directions × 7 poses, rendered without a
baked shadow, and a shadow sheet lifted to the height the game draws fliers at (AIR_RISE × tan 40°). The detail pass
(kit/hive_wear, doc 219): overlapping scutes down the abdomen, two veins running to the tail light and a pore either
side of it, bone barbs between the wing roots, on the front wings' leading edges and round the tail, pale
scratches on the thorax."""
import math

from kit import creature as C
from kit import figure as F
from kit import hive_wear as H
from kit import organic as O
from kit import shapes as S

SET = 'hive'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
SCALE = 0.95
BODY_Z = 0.3
FLY = 1.175  # cells: the game draws fliers 1.4 rows up
BEAT = [38, 8, -28, 8]


def _wings(j, mat):
    for side in (-1, 1):
        # The roots sit on the thorax's back: the rear pair further in, where the shell is still under it (doc 219).
        for k, (x, y, z, length) in enumerate(((0.08, 0.1, 0.08, 0.55), (0.045, -0.06, 0.05, 0.46))):
            w = j[f'wing{k}{side}'] = F.joint(f'wing{k}{side}', j['body'], (side * x, y, z))
            S.sphere(f'wing{k}{side}', 0.5, (side * length * 0.5, -0.04 - k * 0.04, 0), mat['wing'], w,
                     scale=(length, 0.17 - k * 0.03, 0.012), rot=(0, 0, side * (0.18 + k * 0.25)), seg=16)


def _claws(j, mat):
    for side in (-1, 1):
        for k, y in enumerate((0.12, -0.04)):
            h = j[f'claw{k}{side}'] = F.joint(f'claw{k}{side}', j['body'], (side * 0.06, y, -0.04))
            C.cone(f'leg{k}{side}', (0, 0, 0), (side * 0.06, 0.06, -0.16), 0.022, 0.016, mat['limb'], h)
            C.cone(f'hook{k}{side}', (side * 0.06, 0.06, -0.16), (side * 0.04, 0.12, -0.24), 0.016, 0.003,
                   mat['bone'], h)


THORAX = ((0, 0.06, 0), (0.11, 0.154, 0.0935), 0.0)  # centre, radii and tilt of the shells
ABDOMEN = ((0, -0.24, -0.02), (0.09, 0.2, 0.075), 0.15)


def _top(shell, u, v, lift=0.0):
    """A point on top of a shell, `u` across and `v` along its own axes from the centre."""
    (cx, cy, cz), (a, b, c), tilt = shell
    w = c * math.sqrt(max(0.0, 1 - (u / a) ** 2 - (v / b) ** 2)) + lift
    return cx + u, cy + v * math.cos(tilt) - w * math.sin(tilt), cz + v * math.sin(tilt) + w * math.cos(tilt)


def _detail(j, mat):
    body = j['body']
    H.scutes('scute', body, mat, [(*_top(ABDOMEN, 0.0, v, -0.022), 0.0) for v in (0.08, 0.01, -0.06)], size=0.058,
             flat=0.3)
    H.veins('vein', body, mat, [[_top(ABDOMEN, s * (0.035 + 0.006 * math.sin(k * 1.6)), -0.04 - k * 0.03, -0.01)
                                 for k in range(4)] for s in (-1, 1)], r=0.006)
    H.pores('pore', body, mat, [_top(ABDOMEN, s * 0.055, -0.15, -0.003) for s in (-1, 1)], r=0.016)
    H.barbs('root_barb', body, mat, (-0.03, 0.0, 0.085), (0.06, 0.0, 0.0), 2, length=0.05, lean=(0.0, -0.6, 0.8))
    H.scars('scar', body, mat, [(*_top(THORAX, -0.04, 0.09, 0.002), 0.7), (*_top(THORAX, 0.05, 0.02, 0.002), -0.4)],
            length=0.045)
    for side in (-1, 1):  # spurs on the front wings' leading edges, beating with them
        for k, (x, y) in enumerate(((0.178, 0.025), (0.31, 0.05))):
            H.barbs(f'wing_barb{side}{k}', j[f'wing0{side}'], mat, (side * x, y, 0.0), (0, 0, 0), 1, length=0.04,
                    lean=(side * 0.5, 1.0, 0.15))
    for k, (cx, cy, _) in enumerate(H.ring_of(4, 0.035, 0.0, start=math.pi / 4)):  # a ring of barbs round the tail
        H.barbs(f'tail_barb{k}', body, mat, (cx, -0.4, -0.05 + cy), (0, 0, 0), 1, length=0.04,
                lean=(cx * 12, -1.0, cy * 12))


def build():
    j, mat = C.start('glider', SCALE, BODY_Z, base=(0.2, 0.05, 0.03))
    mat['wing'] = O.membrane('glider_wing')
    body = j['body']
    C.shell('thorax', 0.11, (0, 0.06, 0), mat['shell'], body, scale=(1.0, 1.4, 0.85), bumps=0.015)
    C.shell('abdomen', 0.1, (0, -0.24, -0.02), mat['shell'], body, scale=(0.9, 2.0, 0.75), rot=(0.15, 0, 0))
    S.sphere('tail_glow', 0.045, (0, -0.42, -0.05), mat['glow'], body, seg=10)
    C.shell('head', 0.075, (0, 0.24, 0.01), mat['shell'], body, scale=(1.2, 1.0, 0.85), bumps=0.01)
    C.eyes(body, mat, [(-0.05, 0.29, 0.04), (0.05, 0.29, 0.04)], r=0.022)
    _wings(j, mat)
    _claws(j, mat)
    _detail(j, mat)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


def _beat(angle, extra=None):
    p = {f'wing{k}{s}': (0, -s * (angle - k * 10), 0) for k in (0, 1) for s in (-1, 1)}
    p.update(extra or {})
    return p


def pose(model, name):
    if name.startswith('walk'):
        f = int(name[4])
        p = _beat(BEAT[f], {'body@': (0, 0, BODY_Z + (0.03 if f == 2 else 0.0))})
    elif name == 'act0':  # claws thrown forward
        p = _beat(30, {f'claw{k}{s}': (-50, 0, 0) for k in (0, 1) for s in (-1, 1)})
    elif name == 'act1':  # the dive
        p = _beat(-10, {'body': (24, 0, 0), **{f'claw{k}{s}': (-70, 0, 0) for k in (0, 1) for s in (-1, 1)}})
    else:
        p = _beat(4)
    C.apply(model['joints'], p)


SHEETS = [
    {'name': 'glider', 'dirs': 16, 'poses': POSES, 'ortho': 1.5, 'target': (0.0, 0.1, 0.3), 'catcher': False,
     'samples': 48, 'preview_angle': 35.0, 'px': 96},
    {'name': 'glider_shadow', 'dirs': 16, 'poses': POSES, 'ortho': 2.4, 'target': (1.0, 0.5, 0.0), 'shadow_only': True,
     'lift': FLY, 'samples': 32, 'px': 96},
]
