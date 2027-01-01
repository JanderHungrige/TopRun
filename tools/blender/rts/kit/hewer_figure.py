"""The Ice Hewers' figure (doc 276): the soldier's joints and poses (kit/figure.py) under a body of their own — a broad block
that stands planted, a small head low between the shoulders in a white mane, arms to the knees, a kilt of pelt over short
legs, plates of grown ice on the shoulders. The joints have the soldier's names, so figure.apply and figure.down pose it."""
from kit import figure as F
from kit import hewer_mats as H
from kit import materials as M
from kit import shapes as S

SCALE = 0.34
UPPER, FORE = 0.33, 0.32
PLANTED = {'chest': (-7, 0, 0), 'head': (4, 0, 0)}


def _torso(j, mat, seed):
    pelvis, chest = j['pelvis'], j['chest']
    S.box('hips', (0.46, 0.34, 0.22), (0, 0, 0.0), mat['hide'], pelvis, bevel=0.06)
    S.cyl('belt', 0.27, 0.09, (0, 0, 0.1), mat['hide'], pelvis, verts=16)
    S.box('buckle', (0.13, 0.04, 0.12), (0, 0.265, 0.1), mat['bone'], pelvis, bevel=0.02)
    H.fringe('kilt', H.ring(0.25, 0.08, 14, squash=0.86), mat['pelt'], pelvis, length=0.34, r=0.05, each=3, seed=seed)
    H.fringe('kilt_low', H.ring(0.22, -0.02, 12, squash=0.86), mat['grey'], pelvis, length=0.32, r=0.045, each=2, seed=seed + 1)
    S.sphere('belly', 0.25, (0, 0.06, 0.15), mat['skin'], chest, scale=(1.12, 0.95, 0.9), seg=18)
    S.sphere('torso', 0.33, (0, 0.0, 0.36), mat['skin'], chest, scale=(1.3, 0.86, 0.9), seg=20)
    S.box('strap', (0.09, 0.56, 0.05), (0.03, 0.03, 0.36), mat['hide'], chest, rot=(0.0, 0.75, 0.0), bevel=0.01)
    S.box('cord', (0.03, 0.58, 0.055), (-0.04, 0.03, 0.34), mat['cord'], chest, rot=(0.0, 0.75, 0.0), bevel=0.008)
    H.fur('mantle', (0.47, 0.34, 0.2), (0, -0.07, 0.52), mat['pelt'], chest, n=210, length=0.2, r=0.036, seed=seed + 2,
          keep=lambda x, y, z: z > -0.55 and not (y > 0.15 and abs(x) < 0.5))


def _head(j, mat, seed):
    head = j['head'] = F.joint('head', j['chest'], (0.0, 0.19, 0.6))
    S.cyl('neck', 0.15, 0.16, (0, -0.02, -0.03), mat['skin'], head, verts=12)
    S.sphere('skull', 0.14, (0, 0.03, 0.1), mat['skin'], head, scale=(1.05, 1.12, 0.98), seg=16)
    S.box('brow', (0.25, 0.08, 0.055), (0, 0.145, 0.145), mat['skin'], head, bevel=0.03)
    S.box('nose', (0.07, 0.07, 0.06), (0, 0.185, 0.085), mat['skin'], head, bevel=0.025)
    S.box('jaw', (0.24, 0.17, 0.1), (0, 0.11, 0.0), mat['skin'], head, bevel=0.045)
    for side in (-1, 1):
        S.sphere(f'eye{side}', 0.017, (side * 0.06, 0.18, 0.115), mat['eye'], head, seg=8)
        S.cyl(f'tusk{side}', 0.022, 0.1, (side * 0.085, 0.2, 0.055), mat['bone'], head, rot=(-0.25, side * 0.2, 0), verts=8, r2=0.008)
        S.cyl(f'tusk_ring{side}', 0.026, 0.02, (side * 0.083, 0.197, 0.035), mat['iron'], head, rot=(-0.25, side * 0.2, 0), verts=8)
    H.fur('mane', (0.19, 0.19, 0.17), (0, -0.05, 0.11), mat['pelt'], head, n=110, length=0.2, r=0.034, seed=seed + 5,
          keep=lambda x, y, z: y < 0.25 and not (y > -0.1 and z < -0.2))
    H.fringe('beard', [(-0.1, 0.17, -0.02), (0, 0.2, -0.03), (0.1, 0.17, -0.02)], mat['pelt'], head, length=0.24, r=0.034, each=4, seed=seed + 6)
    for side in (-1, 1):
        S.cyl(f'braid{side}', 0.024, 0.2, (side * 0.15, 0.1, -0.1), mat['grey'], head, rot=(0.12, 0, 0), verts=8, r2=0.016)
        S.cyl(f'braid_cord{side}', 0.03, 0.035, (side * 0.15, 0.09, -0.17), mat['cord'], head, rot=(0.12, 0, 0), verts=8)


def _leg(j, side, mat, seed):
    hip = j[f'hip{side}'] = F.joint(f'hip{side}', j['pelvis'], (side * 0.16, 0.0, -0.03))
    S.cyl(f'thigh{side}', 0.145, F.THIGH, (0, 0, -F.THIGH / 2), mat['hide'], hip, r2=0.12, verts=12)
    knee = j[f'knee{side}'] = F.joint(f'knee{side}', hip, (0, 0, -F.THIGH))
    S.cyl(f'shin{side}', 0.12, F.SHIN, (0, 0, -F.SHIN / 2), mat['skin'], knee, r2=0.1, verts=12)
    H.fringe(f'boot_fur{side}', H.ring(0.125, -0.13, 9), mat['grey'], knee, length=0.16, r=0.036, each=2, seed=seed + 20 + side)
    S.cyl(f'boot_cord{side}', 0.135, 0.035, (0, 0, -0.15), mat['cord'], knee, verts=12)
    ankle = j[f'ankle{side}'] = F.joint(f'ankle{side}', knee, (0, 0, -F.SHIN))
    S.box(f'foot{side}', (0.23, 0.38, 0.15), (0, 0.06, -0.02), mat['hide'], ankle, bevel=0.06)


def _arm(j, side, mat, seed):
    sh = j[f'shoulder{side}'] = F.joint(f'shoulder{side}', j['chest'], (side * 0.41, 0.0, 0.45))
    S.sphere(f'delt{side}', 0.165, (side * 0.02, 0.0, -0.03), mat['skin'], sh, seg=14)
    S.cyl(f'upper{side}', 0.12, UPPER, (0, 0, -UPPER / 2), mat['skin'], sh, r2=0.105, verts=12)
    el = j[f'elbow{side}'] = F.joint(f'elbow{side}', sh, (0, 0, -UPPER))
    S.cyl(f'fore{side}', 0.115, FORE, (0, 0, -FORE / 2), mat['skin'], el, r2=0.1, verts=12)
    H.fringe(f'cuff{side}', H.ring(0.11, -0.05, 9), mat['pelt'], el, length=0.16, r=0.036, each=2, seed=seed + 30 + side)
    S.cyl(f'band{side}', 0.117, 0.07, (0, 0, -FORE + 0.07), mat['iron'], el, verts=12)
    hand = j[f'hand{side}'] = F.joint(f'hand{side}', el, (0, 0, -FORE))
    S.box(f'fist{side}', (0.18, 0.18, 0.19), (0, 0.02, -0.07), mat['skin'], hand, bevel=0.055)


def plates(j, side, mat, seed=1, size=1.0, n=3):
    """Ice grown on a shoulder: a hewn plate with splinters standing out of it."""
    sh = j[f'shoulder{side}']
    H.block(f'ice_plate{side}', (0.3 * size, 0.32 * size, 0.12 * size), (side * 0.05, -0.01, 0.13), mat['ice'], sh, seed=seed, rot=(0.05, side * 0.42, 0.1 * side))
    for k in range(n):
        H.shard(f'ice_spike{side}{k}', (0.2 + 0.06 * (k % 2)) * size, 0.045 * size, (side * (0.05 + k * 0.045), -0.09 + k * 0.08, 0.14),
                (side * (0.5 + 0.2 * k), -0.35 + 0.15 * k, 1.0), mat['ice'], sh, seed=seed + k)


def build(name, scale=SCALE, seed=1):
    """The figure's root (scaled into cells), its joints by name and its materials."""
    root = S.root(name)
    root.scale = (scale, scale, scale)
    M.set_reference(root)
    mat = H.materials()
    j = {'root': root}
    j['pelvis'] = F.joint('pelvis', root, (0.0, 0.0, F.HIP_Z))
    j['chest'] = F.joint('chest', j['pelvis'], (0.0, 0.0, 0.1))
    _torso(j, mat, seed)
    _head(j, mat, seed)
    for side in (-1, 1):
        _leg(j, side, mat, seed)
        _arm(j, side, mat, seed)
    return j, mat


def stance(extra=None):
    """Feet wide, knees soft, arms hanging clear of the body, upright."""
    p = {**PLANTED, 'hip-1': (4, 9, 0), 'hip1': (-4, -9, 0), 'knee-1': (-12, 0, 0), 'knee1': (-12, 0, 0),
         'shoulder-1': (4, 13, 0), 'shoulder1': (4, -13, 0), 'elbow-1': (14, 0, 0), 'elbow1': (14, 0, 0), 'drop': 0.07}
    p.update(extra or {})
    return p


def walk(frame, base=None):
    """A short, heavy stride rolling from side to side; the arms swing unless the base holds them."""
    base = dict(base or PLANTED)
    p = F.walk(frame, base, swing=False)
    lh, _, rh, _, _ = F.STRIDE[frame]
    for key in ('hip-1', 'hip1'):
        p[key] = (p[key][0] * 0.85, 8 if key == 'hip-1' else -8, 0)
    p['drop'] = p['drop'] + 0.05
    lean = base.get('chest', (0, 0, 0))
    p['chest'] = (lean[0], lean[1] + (-4, 0, 4, 0)[frame], lean[2])
    p.setdefault('shoulder-1', (-lh * 0.7, 13, 0))
    p.setdefault('shoulder1', (-rh * 0.7, -13, 0))
    p.setdefault('elbow-1', (20, 0, 0))
    p.setdefault('elbow1', (20, 0, 0))
    return p
