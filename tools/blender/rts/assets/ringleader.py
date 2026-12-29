"""The ringleader (doc 159): a head taller than the pack, a bone-white mask, heavy plates and a trophy pole on its
back with a ragged bone-white banner bearing the family's sigil (three slash marks over a broken ring). It swings a
great scrap cleaver. The detail pass (kit/pack_wear, doc 219): the pack's rivets, scars, charms, rags and slugs,
riveted shoulder plates and trophies, torn rag strips under the banner, bone charms on the pole, a rust run and
nicks on the cleaver. 16 directions × 7 poses."""
import math

from kit import brute_figure as B
from kit import figure as F
from kit import pack_wear as W
from kit import shapes as S

SET = 'warpack'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
R90 = math.radians(90)


def mask(j, mat):
    head = j['head']
    S.box('mask', (0.26, 0.05, 0.2), (0, 0.17, 0.08), mat['bone'], head, bevel=0.03)
    for side in (-1, 1):
        S.box(f'slit{side}', (0.07, 0.02, 0.025), (side * 0.06, 0.196, 0.11), mat['dark'], head, bevel=0.0)
        S.cyl(f'horn{side}', 0.035, 0.18, (side * 0.14, 0.0, 0.2), mat['bone'], head, rot=(0, side * 0.5, 0), verts=8,
              r2=0.008)


def banner(j, mat):
    chest = j['chest']
    S.cyl('pole', 0.03, 1.5, (0.12, -0.32, 0.95), mat['iron'], chest, verts=8)
    S.cyl('bar', 0.022, 0.5, (0.12, -0.32, 1.6), mat['iron'], chest, rot=(0, R90, 0), verts=8)
    S.box('cloth', (0.46, 0.015, 0.55), (0.12, -0.33, 1.3), mat['bone'], chest, bevel=0.0)
    for face, y in (('f', -0.317), ('b', -0.343)):  # painted on both sides of the cloth
        for k in range(3):
            S.box(f'sigil{face}{k}', (0.04, 0.008, 0.24), (0.04 + k * 0.08, y, 1.36), mat['dark'], chest,
                  rot=(0, 0.4, 0), bevel=0.0)
        for k in range(5):  # the broken ring: five pieces of a circle, one gap
            a = k * 1.15 + 0.4
            S.box(f'ring{face}{k}', (0.09, 0.008, 0.025), (0.12 + 0.17 * math.cos(a), y, 1.25 + 0.17 * math.sin(a)),
                  mat['dark'], chest, rot=(0, -a + R90, 0), bevel=0.0)
    for k, x in enumerate((-0.04, 0.3)):
        S.box(f'trophy{k}', (0.12, 0.1, 0.1), (x, -0.32, 1.58 - k * 0.05), mat['rust'], chest, bevel=0.02)


def cleaver(j, mat):
    hand = j['hand1']
    S.cyl('haft', 0.04, 0.5, (0, 0.24, -0.07), mat['hide'], hand, rot=(R90, 0, 0), verts=8)
    S.box('blade', (0.05, 0.42, 0.3), (0, 0.6, -0.16), mat['iron'], hand, bevel=0.02)
    S.box('edge', (0.055, 0.42, 0.04), (0, 0.6, -0.32), mat['metal'], hand, bevel=0.01)


def plate_rivets(j, side, mat, size):
    """Four rivets round the outer rim of a shoulder plate (kit/brute_figure.pauldron's ellipsoid)."""
    rx, ry, rz = 0.204 * size, 0.1955 * size, 0.105 * size
    for k, a in enumerate((-0.9, -0.3, 0.3, 0.9)):
        a += 0.0 if side > 0 else math.pi
        S.sphere(f'plate_rivet{side}{k}', 0.02, (side * 0.03 + math.cos(a) * rx * 0.75, math.sin(a) * ry * 0.75,
                 0.03 + rz * 0.66), mat['metal'], j[f'shoulder{side}'], seg=6)


def _banner(chest, mat):
    for k, (x, length) in enumerate(((-0.06, 0.13), (0.1, 0.09), (0.26, 0.15))):  # the cloth's torn hem
        W.rag(f'hem{k}', chest, (x, -0.33, 1.035), mat, length=length, rot=(0.0, 0.08 * (k - 1), 0.0))
    W.charms('pole_charm', chest, (0.12, -0.352, 0.95), mat)
    for k, x in enumerate((-0.04, 0.3)):  # a rivet on each trophy's top
        W.rivets(f'trophy_rivet{k}', chest, (x - 0.03, -0.32, 1.63 - k * 0.05), (0.06, 0.0, 0.0), 2, mat, r=0.016)
    W.streak('pole_rust', chest, (0.12, -0.352, 0.7), (0.03, 0.008, 0.3), mat)


def _detail(j, mat):
    W.add(j, mat)
    plate_rivets(j, -1, mat, 1.3)
    plate_rivets(j, 1, mat, 1.15)
    _banner(j['chest'], mat)
    hand = j['hand1']
    W.streak('blade_rust', hand, (0.027, 0.66, -0.12), (0.006, 0.2, 0.1), mat)
    for k, y in enumerate((0.5, 0.7)):  # nicks in the edge
        S.box(f'nick{k}', (0.06, 0.025, 0.02), (0.0, y, -0.335), mat['dark'], hand, bevel=0.0)
    W.stitches('mask_crack', j['head'], (0.05, 0.196, 0.05), 0.08, mat, n=2)


def build():
    j, mat = B.build('ringleader', B.SCALE * 1.2)
    B.pauldron(j, -1, mat, 1.3)
    B.pauldron(j, 1, mat, 1.15)
    mask(j, mat)
    banner(j, mat)
    cleaver(j, mat)
    _detail(j, mat)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


PROUD = {'chest': (-8, 0, 0), 'head': (6, 0, 0), 'shoulder1': (30, -14, 0), 'elbow1': (50, 0, 0)}
RAISE = {'chest': (-4, 0, 20), 'shoulder1': (170, -12, 0), 'elbow1': (40, 0, 0), 'shoulder-1': (40, 20, 0),
         'elbow-1': (40, 0, 0), 'hip-1': (12, 6, 0), 'knee-1': (-14, 0, 0), 'hip1': (-10, -6, 0), 'knee1': (-12, 0, 0),
         'drop': 0.05}
CHOP = {'chest': (-30, 0, -16), 'head': (22, 0, 0), 'shoulder1': (70, -8, 0), 'elbow1': (6, 0, 0),
        'shoulder-1': (-10, 20, 0), 'elbow-1': (40, 0, 0), 'hip-1': (30, 4, 0), 'knee-1': (-30, 0, 0),
        'hip1': (-20, -4, 0), 'knee1': (-8, 0, 0), 'drop': 0.1}


def pose(model, name):
    if name.startswith('walk'):
        p = B.walk(int(name[4]), PROUD)
    else:
        p = {'stand': B.stance(PROUD), 'act0': RAISE, 'act1': CHOP}[name]
    F.apply(model['joints'], p)


SHEETS = [{'name': 'ringleader', 'dirs': 16, 'poses': POSES, 'ortho': 2.1, 'target': (0.35, 0.12, 0.45),
           'samples': 48, 'preview_angle': 35.0, 'px': 96}]
