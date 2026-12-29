"""The patchers (doc 199, art doc 202): two brutes to a team with a bulging rag sack, a coil of wire and a staple tool,
a rag in the other fist. Unarmed: they kneel by the wounded and patch them (act0/act1 while they heal). 16 directions ×
8 poses (they fall, doc 152)."""
from kit import brute_figure as B
from kit import figure as F
from kit import gear_pack as G
from kit import shapes as S

SET = 'warpack'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1', 'down']


def build():
    j, mat = B.build('patcher', B.SCALE * 0.93)
    B.pauldron(j, -1, mat, 0.75)
    G.rag_sack(j, mat)
    S.box('apron', (0.4, 0.03, 0.4), (0, 0.27, 0.2), mat['rag'], j['chest'], bevel=0.01)
    for k in range(2):  # the family's pale marks for a mender: two crossed staples on the apron
        S.box(f'staple{k}', (0.2, 0.012, 0.035), (0, 0.29, 0.25), mat['bone'], j['chest'], rot=(0, 0.6 - 1.2 * k, 0),
              bevel=0.0)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


CARRY = {'shoulder1': (30, -14, 0), 'elbow1': (50, 0, 0), 'shoulder-1': (20, 14, 0), 'elbow-1': (40, 0, 0)}
KNEEL = {'chest': (-30, 0, 0), 'head': (24, 0, 0), 'hip-1': (80, 6, 0), 'knee-1': (-100, 0, 0), 'hip1': (10, -6, 0),
         'knee1': (-100, 0, 0), 'drop': 0.28, 'shoulder-1': (60, 10, 0), 'elbow-1': (40, 0, 0)}
PATCH0 = {**KNEEL, 'shoulder1': (70, -10, 10), 'elbow1': (50, 0, 0)}
PATCH1 = {**KNEEL, 'shoulder1': (50, -10, 0), 'elbow1': (20, 0, 0), 'chest': (-36, 0, 6)}


def pose(model, name):
    if name.startswith('walk'):
        p = B.walk(int(name[4]), {**B.HUNCH, **CARRY})
    else:
        p = {'stand': B.stance(CARRY), 'act0': PATCH0, 'act1': PATCH1, 'down': F.down()}[name]
    F.apply(model['joints'], p)


SHEETS = [{'name': 'patcher', 'dirs': 16, 'poses': POSES, 'ortho': 1.7, 'target': (0.3, 0.12, 0.3),
           'samples': 48, 'preview_angle': 35.0, 'px': 96}]
