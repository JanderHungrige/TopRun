"""The dart (doc 207): the Stewards' hunter of fliers. A narrow blade-shaped body like a thrown knife, swept vanes,
a magenta spine and a twin emitter at the nose. It flies: a shadow sheet of its own. 16 directions × 7 poses."""
import math

from kit import figure as F
from kit import lumen as L
from kit import materials as M
from kit import shapes as S

SET = 'steward'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
BODY_Z = 0.34
FLY = 1.175
BANK = [0, 10, 0, -10]
R90 = math.radians(90)


def build():
    root = S.root('dart')
    M.set_reference(root)
    mat = L.materials('dart')
    frame = F.joint('frame', root, (0, 0, BODY_Z))
    L.blade('body', 0.62, 0.06, 0.035, (0, -0.28, 0), mat['hull'], frame, rot=(-R90, 0, 0), base=0.6)
    S.cyl('spine', 0.007, 0.44, (0, -0.02, 0.03), mat['glow'], frame, rot=(R90, 0, 0), verts=6)
    for side in (-1, 1):
        L.blade(f'vane{side}', 0.3, 0.05, 0.012, (side * 0.03, -0.1, 0), mat['hull'], frame,
                rot=(math.radians(-90), 0, side * math.radians(-58)))
        L.blade(f'vane_edge{side}', 0.28, 0.008, 0.014, (side * 0.032, -0.1, 0.004), mat['glow'], frame,
                rot=(math.radians(-90), 0, side * math.radians(-58)))
        L.blade(f'tailfin{side}', 0.14, 0.03, 0.01, (side * 0.015, -0.26, 0.01), mat['trim'], frame,
                rot=(math.radians(-130), side * math.radians(20), 0))
        S.sphere(f'emitter{side}', 0.016, (side * 0.025, 0.2, -0.01), mat['core'], frame, seg=8)
    flashes = [L.beam_flash(f'flash{side}', (side * 0.025, 0.25, -0.01), frame, mat, 0.035) for side in (-1, 1)]
    halo = L.halo('halo', frame, 0.05, 0.09, mat, studs=2, tube=0.009)
    model = {'root': root, 'frame': frame, 'rings': [halo], 'flashes': flashes}
    pose(model, 'stand')
    return model


def pose(model, name):
    L.hover(model, name, BODY_Z, lean=0.0, bob=0.02)
    step = int(name[4]) if name.startswith('walk') else 0
    roll = BANK[step] if name.startswith('walk') else 0
    nose = {'act0': 8, 'act1': 10}.get(name, 0)
    model['frame'].rotation_euler = (math.radians(nose), math.radians(roll), 0)


SHEETS = [
    {'name': 'dart', 'dirs': 16, 'poses': POSES, 'ortho': 1.5, 'target': (0.0, 0.1, 0.3), 'catcher': False,
     'samples': 48, 'preview_angle': 35.0},
    {'name': 'dart_shadow', 'dirs': 16, 'poses': POSES, 'ortho': 2.4, 'target': (1.0, 0.5, 0.0), 'shadow_only': True,
     'lift': FLY, 'samples': 32},
]
