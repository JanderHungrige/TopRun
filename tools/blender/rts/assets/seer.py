"""The seer (doc 166): the Stewards' long-range caster. A slender hovering column under a great eye-disc with a
magenta iris, and a ring of floating shards turning round it that point forward when it casts its orb.
16 directions × 7 poses."""
import math

from kit import figure as F
from kit import lumen as L
from kit import materials as M
from kit import shapes as S

SET = 'steward'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
BODY_Z = 0.28
SHARDS = 5


def _shards(frame, mat):
    ring = F.joint('shards', frame, (0, 0, 0.5))
    for k in range(SHARDS):
        a = 2 * math.pi * k / SHARDS
        L.blade(f'shard{k}', 0.1, 0.022, 0.012, (math.cos(a) * 0.2, math.sin(a) * 0.2, -0.05), mat['trim'], ring,
                rot=(0, 0, 0))
        S.sphere(f'shard_glow{k}', 0.012, (math.cos(a) * 0.2, math.sin(a) * 0.2, 0.0), mat['glow'], ring, seg=8)
    return ring


def build():
    root = S.root('seer')
    M.set_reference(root)
    mat = L.materials('seer')
    frame = F.joint('frame', root, (0, 0, BODY_Z))
    L.blade('tail', 0.18, 0.05, 0.04, (0, 0, 0.02), mat['hull'], frame, rot=(math.pi, 0, 0))
    S.cyl('column', 0.055, 0.34, (0, 0, 0.18), mat['hull'], frame, verts=12, r2=0.075)
    for side in (-1, 1):
        L.crescent(f'mantle{side}', 0.14, 0.05, 120, 0.02, (side * 0.06, -0.02, 0.24), mat['trim'], frame,
                   rot=(math.radians(90), 0, side * math.radians(75)))
    S.cyl('vein', 0.006, 0.28, (0, 0.07, 0.18), mat['glow'], frame, verts=6)
    eye = F.joint('eye', frame, (0, 0.02, 0.5))
    S.sphere('disc', 0.14, (0, 0, 0), mat['hull'], eye, scale=(1, 0.38, 1), seg=24)
    L.torus('rim', 0.135, 0.012, (0, 0, 0), mat['trim'], eye, rot=(math.radians(90), 0, 0))
    S.sphere('iris', 0.055, (0, 0.045, 0), mat['glow'], eye, scale=(1, 0.4, 1), seg=16)
    S.sphere('pupil', 0.022, (0, 0.065, 0), mat['core'], eye, seg=10)
    flash = L.beam_flash('flash', (0, 0.12, 0), eye, mat, 0.05)
    ring = _shards(frame, mat)
    model = {'root': root, 'frame': frame, 'rings': [ring], 'flashes': [flash], 'eye': eye, 'shard_ring': ring}
    pose(model, 'stand')
    return model


def pose(model, name):
    L.hover(model, name, BODY_Z, lean=5.0)
    cast = name.startswith('act')
    model['shard_ring'].rotation_euler.x = math.radians(-70 if cast else 0)
    model['eye'].rotation_euler.x = math.radians(10 if cast else 0)


SHEETS = [{'name': 'seer', 'dirs': 16, 'poses': POSES, 'ortho': 1.9, 'target': (0.3, 0.12, 0.45),
           'samples': 48, 'preview_angle': 35.0}]
