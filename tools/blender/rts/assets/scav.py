"""The scav (doc 159): the Warpacks' worker, a smaller brute stooped under a back-pack of scrap with a hook pole.
It loots wrecks and hammers up buildings. 16 directions × 7 poses."""
import math

from kit import brute_figure as B
from kit import figure as F
from kit import shapes as S

SET = 'warpack'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
R90 = math.radians(90)


def gear(j, mat):
    chest = j['chest']
    S.box('frame', (0.42, 0.08, 0.5), (0, -0.3, 0.38), mat['hide'], chest, bevel=0.02)
    pile = [((0.0, -0.42, 0.52), (0.4, 0.22, 0.14), 'iron', 0.2), ((0.05, -0.4, 0.68), (0.3, 0.2, 0.12), 'rust', -0.3),
            ((-0.06, -0.44, 0.8), (0.22, 0.18, 0.12), 'iron', 0.5), ((0.1, -0.38, 0.35), (0.3, 0.18, 0.16), 'rust', 0.0)]
    for k, (loc, size, m, rz) in enumerate(pile):
        S.box(f'scrap{k}', size, loc, mat[m], chest, rot=(0.15 * k, 0.1, rz), bevel=0.02)
    S.cyl('pipe', 0.04, 0.5, (-0.14, -0.36, 0.7), mat['metal'], chest, rot=(0.3, 0.4, 0), verts=8)
    hand = j['hand1']
    S.cyl('pole', 0.025, 1.1, (0, 0.1, -0.06), mat['hide'], hand, rot=(R90 - 0.35, 0, 0), verts=8)
    S.cyl('hook', 0.022, 0.2, (0, 0.62, 0.12), mat['metal'], hand, rot=(0.4, 0, 0), verts=6, r2=0.004)


def build():
    j, mat = B.build('scav', B.SCALE * 0.82)
    gear(j, mat)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


STOOP = {'chest': (-26, 0, 0), 'head': (20, 0, 0), 'shoulder1': (20, -12, 0), 'elbow1': (40, 0, 0)}
REACH = {'chest': (-46, 0, 10), 'head': (30, 0, 0), 'shoulder1': (70, -10, 0), 'elbow1': (20, 0, 0),
         'shoulder-1': (60, 14, 0), 'elbow-1': (30, 0, 0), 'hip-1': (16, 6, 0), 'knee-1': (-30, 0, 0),
         'hip1': (-8, -6, 0), 'knee1': (-26, 0, 0), 'drop': 0.12}
PULL = {**REACH, 'chest': (-30, 0, -6), 'shoulder1': (30, -10, 0), 'elbow1': (70, 0, 0), 'shoulder-1': (20, 14, 0),
        'drop': 0.08}


def pose(model, name):
    if name.startswith('walk'):
        p = B.walk(int(name[4]), STOOP)
    else:
        p = {'stand': B.stance(STOOP), 'act0': REACH, 'act1': PULL}[name]
    F.apply(model['joints'], p)


SHEETS = [{'name': 'scav', 'dirs': 16, 'poses': POSES, 'ortho': 1.6, 'target': (0.3, 0.12, 0.28),
           'samples': 48, 'preview_angle': 35.0}]
