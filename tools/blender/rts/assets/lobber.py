"""The lobbers (doc 159): three to a squad, throwing glowing charges. Goggles of scrap glass, a hide sling bag of
charges at the hip, a charge glowing in the throwing hand. The detail pass (kit/pack_wear, doc 219): the pack's
rivets, scars, charms, rags and slugs, the three slash marks on the back plate and the sling bag, a riveted shoulder
plate, a rag tail knotted to the goggle band and a fuse cord coiled on the sling. 16 directions × 8 poses."""
import math

from kit import brute_figure as B
from kit import figure as F
from kit import materials as M
from kit import pack_wear as W
from kit import shapes as S

SET = 'warpack'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1', 'down']


def gear(j, mat):
    head = j['head']
    S.cyl('goggle_band', 0.16, 0.04, (0, 0.02, 0.12), mat['hide'], head, verts=14)
    lens = M.glass()
    for side in (-1, 1):
        S.cyl(f'lens{side}', 0.04, 0.04, (side * 0.065, 0.17, 0.12), lens, head, rot=(1.5708, 0, 0), verts=10)
    pelvis = j['pelvis']
    S.box('sling', (0.2, 0.16, 0.24), (0.27, 0.04, -0.06), mat['hide'], pelvis, bevel=0.04)
    for k in range(3):
        S.sphere(f'charge{k}', 0.05, (0.22 + k * 0.05, 0.06 + (k % 2) * 0.04, 0.08), mat['glow'], pelvis, seg=8)
    S.sphere('held', 0.07, (0, 0.04, -0.1), mat['glow'], j['hand1'], seg=10)
    S.cyl('fuse', 0.012, 0.08, (0, 0.04, -0.01), mat['metal'], j['hand1'], verts=6)


def _detail(j, mat):
    W.add(j, mat)
    chest, pelvis, head = j['chest'], j['pelvis'], j['head']
    for k in range(3):  # the family's slash marks on the back plate and on the sling's outer face
        S.box(f'back_slash{k}', (0.03, 0.016, 0.13), (-0.13 + k * 0.055, -0.276, 0.42), mat['bone'], chest,
              rot=(0.0, 0.35, 0.0), bevel=0.0)
        S.box(f'sling_slash{k}', (0.012, 0.028, 0.12), (0.371, 0.005 + k * 0.035, -0.07), mat['bone'], pelvis,
              rot=(0.35, 0.0, 0.0), bevel=0.0)
    for k, a in enumerate((2.4, 3.14, 3.9)):  # rivets round the left shoulder plate's rim
        S.sphere(f'plate_rivet{k}', 0.018, (-0.03 + math.cos(a) * 0.115, math.sin(a) * 0.11, 0.082), mat['metal'],
                 j['shoulder-1'], seg=6)
    W.rag('band_tail', head, (0.03, -0.147, 0.12), mat, length=0.13, rot=(-0.25, 0.0, 0.0))
    W.rag('band_tail2', head, (-0.02, -0.147, 0.12), mat, length=0.09, rot=(-0.15, 0.0, 0.2))
    S.pipe('fuse_coil', [(0.3, -0.045, 0.02), (0.36, -0.045, -0.02), (0.3, -0.045, -0.06), (0.36, -0.045, -0.1)], 0.008,
           mat['hide'], pelvis)
    W.streak('sling_rust', pelvis, (0.33, 0.121, -0.1), (0.05, 0.008, 0.08), mat)


def build():
    j, mat = B.build('lobber', B.SCALE * 0.94)
    B.pauldron(j, -1, mat, 0.75)
    gear(j, mat)
    _detail(j, mat)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


CARRY = {'shoulder1': (24, -12, 0), 'elbow1': (60, 0, 0)}
COCK = {'chest': (-8, 0, -26), 'shoulder1': (-50, -30, 0), 'elbow1': (100, 0, 0), 'shoulder-1': (50, 18, 0),
        'elbow-1': (30, 0, 0), 'hip-1': (20, 6, 0), 'knee-1': (-12, 0, 0), 'hip1': (-14, -6, 0), 'knee1': (-16, 0, 0),
        'drop': 0.05}
THROW = {'chest': (-26, 0, 20), 'head': (20, 0, 0), 'shoulder1': (140, -10, 0), 'elbow1': (12, 0, 0),
         'shoulder-1': (-24, 20, 0), 'elbow-1': (40, 0, 0), 'hip-1': (28, 4, 0), 'knee-1': (-22, 0, 0),
         'hip1': (-18, -4, 0), 'knee1': (-8, 0, 0), 'drop': 0.08}


def pose(model, name):
    if name.startswith('walk'):
        p = B.walk(int(name[4]), {**B.HUNCH, **CARRY})
    else:
        p = {'stand': B.stance(CARRY), 'act0': COCK, 'act1': THROW, 'down': F.down()}[name]
    F.apply(model['joints'], p)


SHEETS = [{'name': 'lobber', 'dirs': 16, 'poses': POSES, 'ortho': 1.7, 'target': (0.3, 0.12, 0.3),
           'samples': 48, 'preview_angle': 35.0, 'px': 96}]
