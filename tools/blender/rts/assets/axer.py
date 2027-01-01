"""The axe bearers (doc 276): the Ice Hewers' line, four to a squad. A long-handled axe with a blade of ice, a round shield of
hide with a rim of ice blocks on the left arm, plates of grown ice on the shoulders. 16 directions × 8 poses."""
import math

from kit import figure as F
from kit import hewer_figure as HF
from kit import hewer_mats as H
from kit import shapes as S

SET = 'hewer'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1', 'down']
R90 = math.radians(90)


def axe(j, mat, length=1.0):
    """Held in the right fist near its middle, the blade forward-up."""
    gun = j['gun'] = F.joint('gun', j['hand1'], (0.0, 0.03, -0.08))
    S.cyl('haft', 0.03, length, (0, 0.14, 0), mat['wood'], gun, rot=(R90, 0, 0), verts=8)
    for k, y in enumerate((-0.22, 0.02, 0.4)):
        S.cyl(f'haft_cord{k}', 0.037, 0.05, (0, y, 0), mat['cord'], gun, rot=(R90, 0, 0), verts=8)
    S.box('socket', (0.07, 0.16, 0.12), (0, 0.55, 0.02), mat['iron'], gun, bevel=0.02)
    blade = [(0.47, 0.05), (0.63, 0.05), (0.76, 0.34), (0.55, 0.42), (0.35, 0.33)]
    S.prism('blade', blade, 0.06, (0, 0, 0), mat['ice'], gun, bevel=0.022)
    H.shard('beak', 0.2, 0.045, (0, 0.55, -0.03), (0, 0.15, -1), mat['ice'], gun, seed=4)


def shield(j, mat):
    el = j['elbow-1']
    at = F.joint('shield', el, (-0.15, 0.06, -0.17))
    at.rotation_euler = (0, math.radians(-82), 0)
    S.cyl('disc', 0.33, 0.05, (0, 0, 0), mat['hide'], at, verts=20)
    S.cyl('boss', 0.1, 0.1, (0, 0, 0.03), mat['iron'], at, verts=12, r2=0.05)
    for k in range(9):
        a = k * 2 * math.pi / 9
        H.block(f'rim{k}', (0.1, 0.19, 0.09), (math.cos(a) * 0.33, math.sin(a) * 0.33, 0), mat['ice'], at, seed=k, rot=(0, 0, a), bevel=0.012)
    for k in range(2):
        S.box(f'mark{k}', (0.05, 0.42, 0.012), (-0.13 + k * 0.26, 0, 0.028), mat['cord'], at, rot=(0, 0, 0.25 - k * 0.5), bevel=0.0)


def build():
    j, mat = HF.build('axer')
    HF.plates(j, -1, mat, 1)
    HF.plates(j, 1, mat, 5, 0.85, 2)
    axe(j, mat)
    shield(j, mat)
    model = {'root': j['root'], 'joints': j}
    pose(model, 'stand')
    return model


READY = {'shoulder1': (22, -12, 0), 'elbow1': (52, 0, 0), 'gun': (34, 0, 0), 'shoulder-1': (26, 16, 0), 'elbow-1': (46, 0, 0)}
WIND = {'chest': (6, 0, 26), 'head': (-6, 0, -18), 'shoulder1': (152, -8, 0), 'elbow1': (64, 0, 0), 'gun': (20, 0, 0), 'shoulder-1': (52, 16, 0),
        'elbow-1': (52, 0, 0), 'hip-1': (20, 8, 0), 'knee-1': (-20, 0, 0), 'hip1': (-16, -8, 0), 'knee1': (-14, 0, 0), 'drop': 0.09}
CHOP = {'chest': (-34, 0, -16), 'head': (20, 0, 8), 'shoulder1': (62, -4, 0), 'elbow1': (10, 0, 0), 'gun': (-22, 0, 0), 'shoulder-1': (-8, 22, 0),
        'elbow-1': (54, 0, 0), 'hip-1': (36, 6, 0), 'knee-1': (-36, 0, 0), 'hip1': (-24, -6, 0), 'knee1': (-8, 0, 0), 'drop': 0.13}


def pose(model, name):
    if name.startswith('walk'):
        p = HF.walk(int(name[4]), {**HF.PLANTED, **READY})
    else:
        p = {'stand': HF.stance(READY), 'act0': WIND, 'act1': CHOP, 'down': F.down()}[name]
    F.apply(model['joints'], p)


SHEETS = [{'name': 'axer', 'dirs': 16, 'poses': POSES, 'ortho': 1.8, 'target': (0.3, 0.12, 0.3), 'samples': 48, 'preview_angle': 35.0, 'px': 96}]
