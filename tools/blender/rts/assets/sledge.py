"""The chase sled (doc 276): bone runners, a light deck, a bow of two ribs that shoots a harpoon of ice over the bow, its shot
kneeling behind it and two runners on the back who push it along with poles. Nothing draws it. 16 directions × 7 poses."""
import math

from kit import figure as F
from kit import hewer_mats as H
from kit import hewer_ride as R
from kit import materials as M
from kit import shapes as S

SET = 'hewer'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
SCALE = 0.84
R90 = math.radians(90)
KNEEL = {'chest': (-16, 0, 0), 'head': (12, 0, 0), 'hip-1': (64, 8, 0), 'knee-1': (-104, 0, 0), 'hip1': (30, -8, 0), 'knee1': (-112, 0, 0),
         'shoulder-1': (66, 8, -14), 'shoulder1': (66, -8, 14), 'elbow-1': (26, 0, 0), 'elbow1': (26, 0, 0), 'drop': F.HIP_Z - 0.34}


def _bow(root, mat):
    """A harpoon bow on a post: two ribs for arms, a cord, a long splinter of ice on the rail."""
    R.beam('bow_post', (0, 0.34, 0.2), (0, 0.36, 0.5), 0.045, mat['bone'], root)
    S.box('bow_rail', (0.07, 0.62, 0.06), (0, 0.42, 0.53), mat['wood'], root, rot=(0.06, 0, 0), bevel=0.01)
    for side in (-1, 1):
        S.pipe(f'bow_arm{side}', [(0, 0.66, 0.55), (side * 0.2, 0.7, 0.57), (side * 0.36, 0.58, 0.57), (side * 0.43, 0.46, 0.57)], 0.026, mat['bone'], root)
        R.beam(f'bow_cord{side}', (side * 0.43, 0.46, 0.57), (0, 0.24, 0.57), 0.009, mat['cord'], root, verts=6)
    bolt = H.shard('bolt', 0.72, 0.04, (0, 0.24, 0.585), (0, 1, 0.06), mat['ice'], root, seed=3)
    S.cyl('bow_wrap', 0.06, 0.1, (0, 0.66, 0.54), mat['cord'], root, rot=(R90, 0, 0), verts=10)
    return bolt


def _pusher(name, root, side, seed):
    """Standing on the runner's end with a pole; its arms are posed by the walk."""
    def pole(j, mat):
        j['gun'] = F.joint('gun', j['hand1' if side > 0 else 'hand-1'], (0, 0.02, -0.08))
        S.cyl('push_pole', 0.03, 1.7, (0, 0, -0.2), mat['wood'], j['gun'], verts=8)
        S.cyl('push_tip', 0.035, 0.16, (0, 0, -1.1), mat['iron'], j['gun'], rot=(math.pi, 0, 0), verts=6, r2=0.004)
    j, _ = R.rider(name, root, (side * 0.2, -0.6, 0.06), 0.34 / SCALE * 0.8, {}, seed, gear=pole)
    return j


def _pose_pusher(j, side, k):
    """k −1 … 1: the pole from reaching forward to pushed off behind."""
    arm, off = ('1', '-1') if side > 0 else ('-1', '1')
    F.apply(j, {'chest': (-14 - 8 * k, 0, 0), 'head': (12, 0, 0), 'hip-1': (14, 8, 0), 'hip1': (-6, -8, 0), 'knee-1': (-24, 0, 0), 'knee1': (-20, 0, 0),
                'shoulder' + arm: (34 - 34 * k, -side * 16, 0), 'elbow' + arm: (40 - 24 * k, 0, 0), 'gun': (-52 + 40 * k, 0, 0),
                'shoulder' + off: (48, side * 12, 0), 'elbow' + off: (50, 0, 0), 'drop': 0.09})


def build():
    root = S.root('sledge')
    root.scale = (SCALE, SCALE, SCALE)
    shot, _ = R.rider('sledge_shot', root, (0, -0.02, 0.26), 0.34 / SCALE * 0.8, KNEEL, 71)
    push = [_pusher(f'pusher{s}', root, s, 80 + s) for s in (-1, 1)]
    M.set_reference(root)
    mat = H.materials()
    R.runners(root, mat, 0.3, -0.72, 0.62)
    R.deck(root, mat, 0.3, -0.66, 0.5, 0.18)
    H.fur('throw', (0.3, 0.24, 0.05), (0, -0.04, 0.25), mat['pelt'], root, n=80, length=0.12, r=0.03, seed=5, droop=1.4, keep=lambda x, y, z: z > -0.2)
    model = {'root': root, 'bolt': _bow(root, mat), 'push': push, 'shot': shot}
    pose(model, 'stand')
    return model


def pose(model, name):
    f = int(name[4]) if name.startswith('walk') else -1
    for k, j in enumerate(model['push']):
        t = (-0.9, -0.1, 0.9, 0.1)[(f + 2 * k) % 4] if f >= 0 else -0.4
        _pose_pusher(j, -1 if k == 0 else 1, t)
    model['root'].location.z = (0.0, 0.012, 0.0, 0.012)[f] if f >= 0 else 0.0
    model['bolt'].hide_render = name == 'act1'


SHEETS = [{'name': 'sledge', 'dirs': 16, 'poses': POSES, 'ortho': 2.5, 'target': (0.35, 0.1, 0.25), 'samples': 48, 'preview_angle': 35.0, 'px': 96}]
