"""The scrap hurler (doc 200, art doc 202): a four-wheeled frame of girders carrying a throwing arm on an axle, a
sling at its tip holding a burning chunk, a counterweight box of scrap at its foot, a bed of chunks at the back, a
winch and a brute crewman on a seat at the front. No turret: the whole frame turns to throw (doc 171). act0 cocks the arm back, act1 throws it forward
(the chunk is in the air, drawn by the shot, doc 202). The wheels turn over the walk frames. 16 directions × 7 poses."""
import math

from kit import brute_figure as B
from kit import figure as F
from kit import materials as M
from kit import scrap_ride as R
from kit import shapes as S

SET = 'warpack'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
SCALE = 0.8
AXLE = (0, -0.05, 0.72)
R90 = math.radians(90)


def _frame(root, mat):
    for side in (-1, 1):
        x = side * 0.3
        R.girder(f'rail{side}', (x, -0.7, 0.3), (x, 0.7, 0.3), mat['iron'], root, 0.09)
        R.girder(f'post_f{side}', (x, 0.25, 0.3), (side * 0.2, AXLE[1], AXLE[2]), mat['iron'], root)
        R.girder(f'post_b{side}', (x, -0.4, 0.3), (side * 0.2, AXLE[1], AXLE[2]), mat['iron'], root)
    for k, y in enumerate((-0.6, 0.0, 0.6)):
        R.girder(f'cross{k}', (-0.3, y, 0.3), (0.3, y, 0.3), mat['rust'], root, 0.07)
    S.cyl('axle', 0.05, 0.46, AXLE, mat['metal'], root, rot=(0, R90, 0), verts=12)
    S.box('winch', (0.26, 0.16, 0.16), (0, 0.42, 0.42), mat['iron'], root, bevel=0.03)
    S.cyl('drum', 0.06, 0.3, (0, 0.42, 0.52), mat['rust'], root, rot=(0, R90, 0), verts=12)
    S.box('seat', (0.2, 0.16, 0.06), (0, 0.66, 0.44), mat['hide'], root, bevel=0.02)
    S.box('bed', (0.54, 0.44, 0.04), (0, -0.5, 0.34), mat['iron'], root, bevel=0.01)
    for k in range(3):
        S.sphere(f'chunk{k}', 0.07, (-0.14 + k * 0.14, -0.58, 0.42), mat['rust'], root, scale=(1, 1.2, 0.8), seg=8)
    S.box('mark', (0.02, 0.4, 0.05), (0.32, 0.0, 0.36), mat['bone'], root, bevel=0.0)


def _arm(root, mat):
    """The arm on its axle: behind it (-Y) the long end with the sling, in front of it the counterweight."""
    arm = F.joint('arm', root, AXLE)
    S.box('beam', (0.08, 1.3, 0.08), (0, -0.35, 0), mat['iron'], arm, bevel=0.01)
    S.box('beam_band', (0.1, 0.06, 0.1), (0, -0.6, 0), mat['rust'], arm, bevel=0.01)
    S.box('weight', (0.3, 0.26, 0.3), (0, 0.36, -0.12), mat['rust'], arm, bevel=0.03)
    S.box('weight_plate', (0.32, 0.02, 0.2), (0, 0.5, -0.1), mat['iron'], arm, bevel=0.005)
    S.pipe('sling', [(0, -1.0, 0), (0.06, -1.06, -0.14), (0, -1.0, -0.22), (-0.06, -1.06, -0.14), (0, -1.0, 0)], 0.012,
           mat['hide'], arm)
    chunk = S.sphere('load', 0.09, (0, -1.03, -0.16), mat['glow'], arm, scale=(1, 1, 0.9), seg=10)
    return arm, chunk


def build():
    root = S.root('hurler')
    root.scale = (SCALE, SCALE, SCALE)
    R.crew('hurler_crew', root, (0, 0.66, 0.48), 0.29 / SCALE, {'shoulder-1': (60, 20, 0), 'shoulder1': (60, -20, 0)})
    M.set_reference(root)
    mat = B.materials()
    _frame(root, mat)
    arm, chunk = _arm(root, mat)
    hubs = [R.wheel(f'w{s}{k}', (s * 0.4, y, 0.2), 0.2, 0.1, mat, root) for s in (-1, 1) for k, y in enumerate((-0.48, 0.48))]
    model = {'root': root, 'hubs': hubs, 'arm': arm, 'chunk': chunk}
    pose(model, 'stand')
    return model


# The arm's pitch (degrees, positive lowers the sling end behind): resting on the bed, cocked down, thrown up and over.
REST, COCKED, THROWN = 22, 34, -100


def pose(model, name):
    frame = int(name[4]) if name.startswith('walk') else 0
    R.spin(model['hubs'], frame)
    pitch = {'act0': COCKED, 'act1': THROWN}.get(name, REST)
    model['arm'].rotation_euler = (math.radians(pitch), 0, 0)
    model['chunk'].hide_render = name == 'act1'


SHEETS = [{'name': 'hurler', 'dirs': 16, 'poses': POSES, 'ortho': 2.9, 'target': (0.4, 0.1, 0.35),
           'samples': 48, 'preview_angle': 35.0, 'px': 96}]
