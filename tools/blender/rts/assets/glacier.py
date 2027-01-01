"""The glacier sling (doc 276): a throwing arm of a beast's long bone on a trestle over a long sled, a boulder of ice for its
counterweight and another in the sling, a stack of blocks behind, one Hewer at the cord. act0 draws the arm down, act1 has
thrown it. 16 directions × 7 poses."""
import math

from kit import figure as F
from kit import hewer_mats as H
from kit import hewer_ride as R
from kit import materials as M
from kit import shapes as S

SET = 'hewer'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
SCALE = 0.86
AXLE = (0, 0.06, 0.82)
R90 = math.radians(90)
CREW = {'chest': (-16, 0, 0), 'head': (0, 0, 0), 'hip-1': (20, 8, 0), 'hip1': (-12, -8, 0), 'knee-1': (-26, 0, 0), 'knee1': (-20, 0, 0),
        'shoulder-1': (84, 8, -10), 'shoulder1': (84, -8, 10), 'elbow-1': (30, 0, 0), 'elbow1': (30, 0, 0), 'drop': 0.1}


def _trestle(root, mat):
    for side in (-1, 1):
        for k, y in enumerate((0.5, -0.34)):
            R.beam(f'leg{side}{k}', (side * 0.34, y, 0.2), (side * 0.17, AXLE[1], AXLE[2] + 0.06), 0.045, mat['bone'], root)
        S.cyl(f'leg_cord{side}', 0.07, 0.1, (side * 0.18, AXLE[1], AXLE[2]), mat['cord'], root, rot=(0, R90, 0), verts=10)
        R.beam(f'brace{side}', (side * 0.3, 0.32, 0.38), (side * 0.27, -0.2, 0.42), 0.026, mat['wood'], root)
    S.cyl('axle', 0.045, 0.46, AXLE, mat['iron'], root, rot=(0, R90, 0), verts=12)
    for k in range(4):
        H.shard(f'bow_ice{k}', 0.24 + 0.06 * (k % 2), 0.045, (-0.24 + k * 0.16, 0.74, 0.16), ((k - 1.5) * 0.25, 0.8, 0.9), mat['ice'], root, seed=k)


def _arm(root, mat):
    arm = F.joint('arm', root, AXLE)
    R.beam('arm_bone', (0, 0.42, 0), (0, -1.0, 0), 0.07, mat['bone'], arm, r2=0.04, verts=10)
    S.sphere('arm_knuckle', 0.1, (0, 0.42, 0), mat['bone'], arm, seg=10)
    for k, y in enumerate((-0.25, -0.6)):
        S.cyl(f'arm_cord{k}', 0.075, 0.08, (0, y, 0), mat['cord'], arm, rot=(R90, 0, 0), verts=10)
    H.block('weight', (0.4, 0.34, 0.4), (0, 0.46, -0.24), mat['ice'], arm, seed=12, rough=0.14)
    for side in (-1, 1):
        R.beam(f'weight_cord{side}', (side * 0.1, 0.44, 0.04), (side * 0.19, 0.46, -0.3), 0.014, mat['cord'], arm, verts=6)
        R.beam(f'sling{side}', (0, -1.0, 0), (side * 0.1, -1.02, -0.2), 0.012, mat['hide'], arm, verts=6)
    return arm, H.block('load', (0.26, 0.26, 0.24), (0, -1.02, -0.25), mat['ice'], arm, seed=17, rough=0.14)


def build():
    root = S.root('glacier')
    root.scale = (SCALE, SCALE, SCALE)
    R.rider('glacier_crew', root, (0.0, -0.78, 0.2), 0.34 / SCALE * 0.84, CREW, 91)
    M.set_reference(root)
    mat = H.materials()
    R.runners(root, mat, 0.4, -1.0, 0.8, lift=0.4, r=0.05)
    R.deck(root, mat, 0.4, -0.95, 0.72, 0.2, n=8)
    _trestle(root, mat)
    R.lashed_blocks(root, mat, (0.24, -0.36, 0.34), 4, 0.17, seed=30)
    arm, load = _arm(root, mat)
    model = {'root': root, 'arm': arm, 'load': load}
    pose(model, 'stand')
    return model


REST, COCKED, THROWN = 20, 30, -84


def pose(model, name):
    f = int(name[4]) if name.startswith('walk') else -1
    model['root'].location.z = (0.0, 0.015, 0.0, 0.015)[f] if f >= 0 else 0.0
    model['arm'].rotation_euler = (math.radians({'act0': COCKED, 'act1': THROWN}.get(name, REST + (0, 1.5, 0, -1.5)[f] * (f >= 0))), 0, 0)
    model['load'].hide_render = name == 'act1'


SHEETS = [{'name': 'glacier', 'dirs': 16, 'poses': POSES, 'ortho': 3.1, 'target': (0.45, 0.1, 0.4), 'samples': 48, 'preview_angle': 35.0, 'px': 96}]
