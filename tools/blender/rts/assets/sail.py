"""The sail (doc 207): a broad, slow flier like a sail of dark glass with magenta ribs, a slim body hanging under
it and the emitter at its bottom that burns a wide beam into the ground. It flies: a shadow sheet of its own. 16
directions × 7 poses."""
import math

from kit import figure as F
from kit import lumen as L
from kit import materials as M
from kit import shapes as S

SET = 'steward'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
BODY_Z = 0.5
FLY = 1.175
R90 = math.radians(90)
RIBS = 5


def _sail(frame, mat):
    sail = F.joint('sail', frame, (0, -0.04, 0.2))
    L.crescent('canvas', 0.5, 0.36, 140, 0.02, (0, 0, 0), mat['hull'], sail, rot=(math.radians(32), 0, 0))
    L.crescent('rim', 0.505, 0.03, 140, 0.026, (0, 0.004, 0), mat['glow'], sail, rot=(math.radians(32), 0, 0))
    for k in range(RIBS):
        a = math.radians(-50 + k * 25)
        S.cyl(f'rib{k}', 0.006, 0.34, (math.sin(a) * 0.16, 0.02, math.cos(a) * 0.12 - 0.05), mat['glow'], sail,
              rot=(math.radians(-20), a, 0), verts=5)
    return sail


def build():
    root = S.root('sail')
    M.set_reference(root)
    mat = L.materials('sail')
    frame = F.joint('frame', root, (0, 0, BODY_Z))
    sail = _sail(frame, mat)
    S.cyl('mast', 0.04, 0.42, (0, 0.02, 0.0), mat['trim'], frame, verts=12, r2=0.025)
    S.sphere('gondola', 0.09, (0, 0.03, -0.18), mat['hull'], frame, scale=(1, 1.3, 0.8), seg=18)
    L.torus('gondola_band', 0.09, 0.01, (0, 0.03, -0.18), mat['trim'], frame, seg=24)
    S.cyl('emitter', 0.05, 0.08, (0, 0.03, -0.27), mat['trim'], frame, verts=12, r2=0.03)
    S.sphere('lens', 0.034, (0, 0.03, -0.31), mat['core'], frame, seg=12)
    flash = L.beam_flash('flash', (0, 0.03, -0.35), frame, mat, 0.08)
    halo = L.halo('halo', frame, 0.09, 0.5, mat, studs=3, tube=0.014)
    model = {'root': root, 'frame': frame, 'rings': [halo], 'flashes': [flash], 'sail': sail}
    pose(model, 'stand')
    return model


def pose(model, name):
    step = L.hover(model, name, BODY_Z, lean=2.0, bob=0.025)
    billow = 4 * math.sin(step * math.pi / 2) if name.startswith('walk') else (-6 if name.startswith('act') else 0)
    model['sail'].rotation_euler = (math.radians(billow), 0, 0)


SHEETS = [
    {'name': 'sail', 'dirs': 16, 'poses': POSES, 'ortho': 2.6, 'target': (0.0, 0.1, 0.5), 'catcher': False,
     'samples': 48, 'preview_angle': 35.0},
    {'name': 'sail_shadow', 'dirs': 16, 'poses': POSES, 'ortho': 3.4, 'target': (1.0, 0.5, 0.0), 'shadow_only': True,
     'lift': FLY, 'samples': 32},
]
