"""The barrel runner (doc 159): a lean brute running a barrel charge over its head into the enemy's walls, a red
lamp blinking on the barrel. 16 directions × 7 poses."""
import math

from kit import brute_figure as B
from kit import figure as F
from kit import materials as M
from kit import shapes as S

SET = 'warpack'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
R90 = math.radians(90)


def barrel(j, mat):
    """The barrel rides on a joint over the head, so the arms can lift and thrust it."""
    keg = j['barrel'] = F.joint('barrel', j['chest'], (0.0, 0.06, 0.98))
    S.cyl('keg', 0.17, 0.44, (0, 0, 0), mat['rust'], keg, rot=(0, R90, 0), verts=16)
    for k, x in enumerate((-0.15, 0.0, 0.15)):
        S.cyl(f'hoop{k}', 0.178, 0.035, (x, 0, 0), mat['iron'], keg, rot=(0, R90, 0), verts=16)
    S.box('mark', (0.2, 0.01, 0.08), (0, 0.172, 0.0), mat['bone'], keg, bevel=0.0)
    S.sphere('lamp', 0.045, (0, 0, 0.18), M.light('w_red', (1.0, 0.08, 0.04), 14.0), keg, seg=10)
    S.cyl('wick', 0.01, 0.12, (0.12, 0, 0.2), mat['metal'], keg, rot=(0, 0.5, 0), verts=6)


def build():
    j, mat = B.build('sapper', B.SCALE * 0.86)
    barrel(j, mat)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


LIFT = {'shoulder-1': (170, 0, 12), 'shoulder1': (170, 0, -12), 'elbow-1': (24, 0, 0), 'elbow1': (24, 0, 0)}
RUN = {**LIFT, 'chest': (-22, 0, 0), 'head': (16, 0, 0)}
LUNGE = {**RUN, 'chest': (-34, 0, 0), 'hip-1': (40, 4, 0), 'knee-1': (-30, 0, 0), 'hip1': (-30, -4, 0),
         'knee1': (-20, 0, 0), 'drop': 0.1}
THRUST = {**LUNGE, 'shoulder-1': (130, 0, 12), 'shoulder1': (130, 0, -12), 'elbow-1': (6, 0, 0), 'elbow1': (6, 0, 0),
          'barrel@': (0.0, 0.42, 0.86)}


def pose(model, name):
    j = model['joints']
    if name.startswith('walk'):
        p = B.walk(int(name[4]), RUN)
    else:
        p = {'stand': B.stance(LIFT), 'act0': LUNGE, 'act1': THRUST}[name]
    p.setdefault('barrel@', (0.0, 0.06, 0.98))
    F.apply(j, p)


SHEETS = [{'name': 'sapper', 'dirs': 16, 'poses': POSES, 'ortho': 1.7, 'target': (0.3, 0.12, 0.34),
           'samples': 48, 'preview_angle': 35.0}]
