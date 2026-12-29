"""The scav (doc 159): the Warpacks' worker, a smaller brute stooped under a back-pack of scrap with a hook pole.
It loots wrecks and hammers up buildings. The detail pass (kit/pack_wear, doc 219): the pack's rivets, scars, charms,
rags and slugs, and on the scrap pile rivets, rust runs, a bone slash mark, a stitched hide patch and a rag tied to the
frame. 16 directions × 7 poses."""
import math

from mathutils import Euler, Vector

from kit import brute_figure as B
from kit import figure as F
from kit import pack_wear as W
from kit import shapes as S

SET = 'warpack'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
R90 = math.radians(90)


PILE = [((0.0, -0.42, 0.52), (0.4, 0.22, 0.14), 'iron', 0.2), ((0.05, -0.4, 0.68), (0.3, 0.2, 0.12), 'rust', -0.3),
        ((-0.06, -0.44, 0.8), (0.22, 0.18, 0.12), 'iron', 0.5), ((0.1, -0.38, 0.35), (0.3, 0.18, 0.16), 'rust', 0.0)]


def gear(j, mat):
    chest = j['chest']
    S.box('frame', (0.42, 0.08, 0.5), (0, -0.3, 0.38), mat['hide'], chest, bevel=0.02)
    for k, (loc, size, m, rz) in enumerate(PILE):
        S.box(f'scrap{k}', size, loc, mat[m], chest, rot=(0.15 * k, 0.1, rz), bevel=0.02)
    S.cyl('pipe', 0.04, 0.5, (-0.14, -0.36, 0.7), mat['metal'], chest, rot=(0.3, 0.4, 0), verts=8)
    hand = j['hand1']
    S.cyl('pole', 0.025, 1.1, (0, 0.1, -0.06), mat['hide'], hand, rot=(R90 - 0.35, 0, 0), verts=8)
    S.cyl('hook', 0.022, 0.2, (0, 0.577, -0.157), mat['metal'], hand, rot=(0.4, 0, 0), verts=6, r2=0.004)  # on the tip


def _on(k, off, turn=0.0):
    """A point on scrap plate k (its own axes, from its centre) and the rotation that lays a part flat on it."""
    loc, _, _, rz = PILE[k]
    rot = Euler((0.15 * k, 0.1, rz)).to_matrix()
    return tuple(Vector(loc) + rot @ Vector(off)), tuple((rot @ Euler((0, 0, turn)).to_matrix()).to_euler())


def _pile(chest, mat):
    for k, (x, y) in enumerate(((-0.16, 0.08), (0.16, 0.08), (-0.16, -0.08), (0.16, -0.08))):
        S.sphere(f'pile_rivet{k}', 0.02, _on(0, (x, y, 0.072))[0], mat['metal'], chest, seg=6)
    for k, (x, y) in enumerate(((-0.08, 0.06), (0.08, -0.06))):
        S.sphere(f'top_rivet{k}', 0.018, _on(2, (x, y, 0.062))[0], mat['metal'], chest, seg=6)
    loc, rot = _on(0, (0.06, -0.02, 0.072))
    W.streak('pile_rust', chest, loc, (0.04, 0.16, 0.008), mat, rot=rot)
    loc, rot = _on(2, (0.0, 0.0, 0.062), turn=0.5)
    S.box('pile_slash', (0.03, 0.14, 0.01), loc, mat['bone'], chest, rot=rot, bevel=0.0)
    loc, rot = _on(1, (0.0, 0.0, 0.062), turn=0.3)
    S.box('patch', (0.14, 0.1, 0.012), loc, mat['hide'], chest, rot=rot, bevel=0.004)
    for k, (x, y) in enumerate(((-0.05, 0.03), (0.05, -0.03))):  # the hide patch riveted over a hole
        S.sphere(f'patch_rivet{k}', 0.016, _on(1, (x * 0.95 + y * 0.3, y * 0.95 - x * 0.3, 0.07))[0], mat['metal'],
                 chest, seg=6)


def _detail(j, mat):
    W.add(j, mat)
    chest = j['chest']
    _pile(chest, mat)
    W.rag('frame_rag', chest, (0.214, -0.29, 0.6), mat, length=0.18, rot=(0.0, 0.0, R90))
    W.charms('pole_charm', j['hand1'], (0.0, 0.38, -0.163), mat, n=2)


def build():
    j, mat = B.build('scav', B.SCALE * 0.82)
    gear(j, mat)
    _detail(j, mat)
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
           'samples': 48, 'preview_angle': 35.0, 'px': 96}]
