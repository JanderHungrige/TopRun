"""The skimmer (doc 166): the Stewards' flier. A crescent wing with an orb at its heart, two tail blades and a ring
standing over the orb. It flies: no baked shadow, and a shadow sheet lifted to the height the game draws fliers at
(as the kite, doc 159). 16 directions × 7 poses."""
import math

from kit import figure as F
from kit import lumen as L
from kit import materials as M
from kit import shapes as S

SET = 'steward'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
BODY_Z = 0.36
FLY = 1.175  # cells: the game draws fliers 1.4 rows up
BANK = [0, 7, 0, -7]


def build():
    root = S.root('skimmer')
    M.set_reference(root)
    mat = L.materials('skimmer')
    frame = F.joint('frame', root, (0, 0, BODY_Z))
    L.crescent('wing', 0.42, 0.24, 160, 0.035, (0, 0.12, 0), mat['hull'], frame)
    L.crescent('wing_edge', 0.425, 0.03, 160, 0.04, (0, 0.125, 0.002), mat['glow'], frame)
    for side in (-1, 1):
        S.box(f'strut{side}', (0.18, 0.025, 0.02), (side * 0.11, 0.06, 0.01), mat['trim'], frame,
              rot=(0, 0, side * math.radians(-20)), bevel=0.005)
    S.sphere('orb', 0.08, (0, 0.02, 0.02), mat['trim'], frame, scale=(1, 1.2, 0.8), seg=18)
    S.sphere('core', 0.04, (0, 0.09, 0.03), mat['core'], frame, seg=12)
    for side in (-1, 1):
        L.blade(f'tail{side}', 0.2, 0.025, 0.012, (side * 0.05, -0.06, 0), mat['hull'], frame,
                rot=(math.radians(-90), 0, side * math.radians(-14)))
    flash = L.beam_flash('flash', (0, 0.16, 0.0), frame, mat, 0.04)
    ring = L.halo('halo', frame, 0.07, 0.13, mat, studs=2, tilt=0, tube=0.012)
    model = {'root': root, 'frame': frame, 'rings': [ring], 'flashes': [flash]}
    pose(model, 'stand')
    return model


def pose(model, name):
    L.hover(model, name, BODY_Z, lean=0.0, bob=0.025)
    step = int(name[4]) if name.startswith('walk') else 0
    roll = BANK[step] if name.startswith('walk') else 0
    nose = {'act0': -6, 'act1': -8}.get(name, 0)
    model['frame'].rotation_euler = (math.radians(nose), math.radians(roll), 0)


SHEETS = [
    {'name': 'skimmer', 'dirs': 16, 'poses': POSES, 'ortho': 1.5, 'target': (0.0, 0.1, 0.3), 'catcher': False,
     'samples': 48, 'preview_angle': 35.0},
    {'name': 'skimmer_shadow', 'dirs': 16, 'poses': POSES, 'ortho': 2.4, 'target': (1.0, 0.5, 0.0), 'shadow_only': True,
     'lift': FLY, 'samples': 32},
]
