"""The drummer (doc 199, art doc 202): one big brute with a war drum on a frame on his back, two skulls on its poles,
a bone mallet in each fist. He beats the drum over his shoulders whenever he stands (act0/act1 in a loop, doc 202);
his beat makes the packs round him shoot faster. 16 directions × 7 poses."""
from kit import brute_figure as B
from kit import figure as F
from kit import gear_pack as G

SET = 'warpack'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']


def build():
    j, mat = B.build('drummer', B.SCALE * 1.08)
    B.pauldron(j, -1, mat, 1.1)
    B.pauldron(j, 1, mat, 1.1)
    G.war_drum(j, mat)
    G.mallets(j, mat)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


CARRY = {'shoulder1': (20, -20, 0), 'elbow1': (70, 0, 0), 'shoulder-1': (20, 20, 0), 'elbow-1': (70, 0, 0)}
# The beats: one mallet high over the shoulder, the other coming down on the skin behind the head.
BEAT0 = {**B.HUNCH, 'chest': (-8, 0, 6), 'shoulder1': (170, -20, 0), 'elbow1': (60, 0, 0),
         'shoulder-1': (130, 24, 0), 'elbow-1': (90, 0, 0), 'hip-1': (6, 8, 0), 'hip1': (-6, -8, 0),
         'knee-1': (-12, 0, 0), 'knee1': (-12, 0, 0), 'drop': 0.05}
BEAT1 = {**BEAT0, 'chest': (-8, 0, -6), 'shoulder1': (130, -24, 0), 'elbow1': (90, 0, 0),
         'shoulder-1': (170, 20, 0), 'elbow-1': (60, 0, 0)}


def pose(model, name):
    if name.startswith('walk'):
        p = B.walk(int(name[4]), {**B.HUNCH, **CARRY})
    else:
        p = {'stand': B.stance(CARRY), 'act0': BEAT0, 'act1': BEAT1}[name]
    F.apply(model['joints'], p)


SHEETS = [{'name': 'drummer', 'dirs': 16, 'poses': POSES, 'ortho': 1.9, 'target': (0.3, 0.12, 0.34),
           'samples': 48, 'preview_angle': 35.0, 'px': 96}]
