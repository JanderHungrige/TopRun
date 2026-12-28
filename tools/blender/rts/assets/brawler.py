"""The brawlers (doc 159): a Warpack melee pack, five to a squad. Shoulder plates, a scrap club with a spiked iron
head in the right fist, the left fist wrapped in chain. 16 directions × 8 poses (they fall, doc 152)."""
import math

from kit import brute_figure as B
from kit import figure as F
from kit import shapes as S

SET = 'warpack'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1', 'down']
R90 = math.radians(90)


def club(j, mat, length=0.62):
    """A club held in the right fist, pointing forward-down out of it."""
    hand = j['hand1']
    S.cyl('club_grip', 0.035, length, (0, 0.04 + length / 2, -0.07), mat['hide'], hand, rot=(R90, 0, 0), verts=8)
    S.box('club_head', (0.22, 0.32, 0.22), (0, 0.1 + length, -0.07), mat['iron'], hand, bevel=0.04)
    S.box('club_band', (0.24, 0.06, 0.24), (0, 0.0 + length, -0.07), mat['rust'], hand, bevel=0.01)
    for k, (x, z) in enumerate(((0.09, 0), (-0.09, 0), (0, 0.09), (0, -0.09))):
        S.cyl(f'spike{k}', 0.028, 0.12, (x * 1.6, 0.12 + length, -0.07 + z * 1.6), mat['metal'], hand,
              rot=(0, R90 if x else 0, 0), verts=6, r2=0.003)


def chain_fist(j, mat):
    hand = j['hand-1']
    for k in range(3):
        S.cyl(f'chain{k}', 0.1, 0.03, (0, 0.02, -0.02 - k * 0.045), mat['metal'], hand, rot=(0.25 * (k - 1), 0, 0),
              verts=10)


def build():
    j, mat = B.build('brawler')
    B.pauldron(j, -1, mat)
    B.pauldron(j, 1, mat, 0.8)
    club(j, mat)
    chain_fist(j, mat)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


READY = {'shoulder1': (34, -14, 0), 'elbow1': (40, 0, 0)}
WIND = {'chest': (-12, 0, 24), 'shoulder1': (160, -10, 0), 'elbow1': (70, 0, 0), 'shoulder-1': (30, 20, 0),
        'hip-1': (14, 6, 0), 'knee-1': (-18, 0, 0), 'hip1': (-12, -6, 0), 'knee1': (-14, 0, 0), 'drop': 0.06}
SMASH = {'chest': (-34, 0, -14), 'head': (24, 0, 0), 'shoulder1': (64, -6, 0), 'elbow1': (8, 0, 0),
         'shoulder-1': (-20, 20, 0), 'elbow-1': (50, 0, 0),
         'hip-1': (34, 4, 0), 'knee-1': (-34, 0, 0), 'hip1': (-22, -4, 0), 'knee1': (-6, 0, 0), 'drop': 0.1}


def pose(model, name):
    if name.startswith('walk'):
        p = B.walk(int(name[4]), {**B.HUNCH, **READY})
    else:
        p = {'stand': B.stance(READY), 'act0': WIND, 'act1': SMASH, 'down': F.down()}[name]
    F.apply(model['joints'], p)


SHEETS = [{'name': 'brawler', 'dirs': 16, 'poses': POSES, 'ortho': 1.7, 'target': (0.3, 0.12, 0.3),
           'samples': 48, 'preview_angle': 35.0}]
