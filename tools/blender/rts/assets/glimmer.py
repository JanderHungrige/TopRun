"""The glimmer (doc 207): the Stewards' flying eye. A single eye of pale hull with a magenta iris in a ring of
floating shards, a small ring above; it finds what hides. It flies: a shadow sheet of its own (as the skimmer, doc
166). 16 directions × 7 poses."""
import math

from kit import figure as F
from kit import lumen as L
from kit import materials as M
from kit import shapes as S

SET = 'steward'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
BODY_Z = 0.32
FLY = 1.175  # cells: the game draws fliers 1.4 rows up
SHARDS = 6


def build():
    root = S.root('glimmer')
    M.set_reference(root)
    mat = L.materials('glimmer')
    frame = F.joint('frame', root, (0, 0, BODY_Z))
    eye = F.joint('eye', frame, (0, 0, 0))
    S.sphere('eyeball', 0.07, (0, 0, 0), mat['trim'], eye, seg=20)
    S.sphere('lid', 0.074, (0, -0.03, 0.03), mat['hull'], eye, scale=(1.02, 0.8, 0.7), seg=20)
    S.sphere('iris', 0.048, (0, 0.052, 0), mat['glow'], eye, scale=(1, 0.42, 1), seg=16)
    S.sphere('pupil', 0.022, (0, 0.07, 0), mat['core'], eye, seg=10)
    L.torus('iris_rim', 0.048, 0.006, (0, 0.05, 0), mat['core'], eye, rot=(math.radians(90), 0, 0), seg=24)
    shards = F.joint('shards', frame, (0, 0, 0))
    for k in range(SHARDS):
        a = 2 * math.pi * k / SHARDS
        L.blade(f'shard{k}', 0.09, 0.02, 0.01, (math.cos(a) * 0.13, math.sin(a) * 0.13, -0.04), mat['hull'], shards,
                rot=(-math.sin(a) * 0.3, math.cos(a) * 0.3, 0))
        S.sphere(f'shard_glow{k}', 0.009, (math.cos(a) * 0.13, math.sin(a) * 0.13, -0.04), mat['glow'], shards, seg=6)
    L.torus('girdle', 0.13, 0.006, (0, 0, -0.04), mat['glow'], shards, seg=30)
    halo = L.halo('halo', frame, 0.05, 0.11, mat, studs=2, tube=0.01)
    model = {'root': root, 'frame': frame, 'rings': [halo, shards], 'flashes': [], 'eye': eye}
    pose(model, 'stand')
    return model


def pose(model, name):
    L.hover(model, name, BODY_Z, lean=0.0, bob=0.02)
    look = {'act0': -12, 'act1': 12}.get(name, 0)
    model['eye'].rotation_euler = (math.radians(-30), 0, math.radians(look))


SHEETS = [
    {'name': 'glimmer', 'dirs': 16, 'poses': POSES, 'ortho': 1.1, 'target': (0.0, 0.05, 0.3), 'catcher': False,
     'samples': 48, 'preview_angle': 35.0},
    {'name': 'glimmer_shadow', 'dirs': 16, 'poses': POSES, 'ortho': 2.0, 'target': (1.0, 0.5, 0.0), 'shadow_only': True,
     'lift': FLY, 'samples': 32},
]
