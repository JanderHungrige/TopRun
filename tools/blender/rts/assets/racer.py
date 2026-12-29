"""The dust racer (doc 200, art doc 202): a three-wheeled trike of pipe and plate, a driver hunched over the bars, twin
slug pipes welded to the fork, a scrap tub of junk and a spare wheel over the rear axle, a rag flag on a whip pole and
an exhaust glowing orange. No turret: the whole trike turns to shoot (doc 171). The wheels turn over the walk frames. Its wreck is drawn
from the wreck sheet (doc 157). 16 directions × 7 poses."""
import math

from kit import brute_figure as B
from kit import gear_pack as G
from kit import materials as M
from kit import scrap_ride as R
from kit import shapes as S

SET = 'warpack'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
SCALE = 0.8
R90 = math.radians(90)
CREW = 0.29 / SCALE


def _frame(root, mat):
    S.pipe('spine', [(0, 0.5, 0.5), (0, 0.3, 0.38), (0, -0.1, 0.34), (0, -0.4, 0.3)], 0.035, mat['metal'], root)
    for side in (-1, 1):
        S.pipe(f'fork{side}', [(side * 0.06, 0.5, 0.52), (side * 0.06, 0.56, 0.2)], 0.025, mat['metal'], root)
        S.pipe(f'stay{side}', [(0, -0.1, 0.32), (side * 0.3, -0.36, 0.2)], 0.025, mat['metal'], root)
    S.box('engine', (0.2, 0.3, 0.2), (0, 0.06, 0.3), mat['iron'], root, bevel=0.03)
    S.box('tank', (0.18, 0.26, 0.12), (0, 0.26, 0.44), mat['rust'], root, bevel=0.04)
    S.box('tank_mark', (0.012, 0.2, 0.04), (0.091, 0.26, 0.45), mat['bone'], root, bevel=0.0)
    S.pipe('bars', [(-0.22, 0.46, 0.62), (0, 0.5, 0.56), (0.22, 0.46, 0.62)], 0.02, mat['metal'], root)
    S.box('nose_plate', (0.26, 0.04, 0.2), (0, 0.66, 0.34), mat['iron'], root, rot=(-0.4, 0, 0), bevel=0.01)
    for side in (-1, 1):
        S.cyl(f'pipe{side}', 0.03, 0.3, (side * 0.13, -0.3, 0.26), mat['metal'], root, rot=(R90 - 0.2, 0, 0), verts=8)
    S.sphere('exhaust', 0.04, (0.13, -0.46, 0.24), M.light('w_ember', (1.0, 0.35, 0.05), 5.0), root, seg=8)


def _tub(root, mat):
    S.box('tub', (0.5, 0.36, 0.2), (0, -0.36, 0.38), mat['iron'], root, bevel=0.04)
    S.box('tub_rim', (0.52, 0.38, 0.03), (0, -0.36, 0.49), mat['rust'], root, bevel=0.01)
    S.cyl('spare', 0.15, 0.08, (0.08, -0.4, 0.54), M.rubber(), root, rot=(0.3, 0.2, 0), verts=16)
    S.cyl('can', 0.08, 0.2, (-0.14, -0.3, 0.56), mat['rust'], root, verts=12)
    for side in (-1, 1):
        S.box(f'fender{side}', (0.14, 0.4, 0.03), (side * 0.3, -0.36, 0.43), mat['iron'], root, rot=(0, side * 0.3, 0),
              bevel=0.01)
    S.cyl('pole', 0.012, 0.9, (-0.2, -0.52, 0.85), mat['metal'], root, verts=6)
    S.box('flag', (0.02, 0.24, 0.16), (-0.2, -0.64, 1.18), mat['rag'], root, rot=(0, 0, 0.1), bevel=0.0)
    S.box('flag_mark', (0.022, 0.14, 0.03), (-0.2, -0.64, 1.18), mat['bone'], root, bevel=0.0)


def _guns(root, mat):
    """Twin slug pipes on the fork, a box breech between them; returns the flash."""
    S.box('gun_breech', (0.16, 0.14, 0.1), (0, 0.5, 0.62), mat['iron'], root, bevel=0.02)
    for side in (-1, 1):
        S.cyl(f'slug_pipe{side}', 0.028, 0.46, (side * 0.05, 0.76, 0.63), mat['metal'], root, rot=(R90, 0, 0), verts=10)
    return G.flash('flash', (0, 1.02, 0.63), root, 0.09)


def build():
    root = S.root('racer')
    root.scale = (SCALE, SCALE, SCALE)
    R.crew('racer_driver', root, (0, -0.1, 0.46), CREW, {'chest': (-36, 0, 0), 'head': (26, 0, 0),
                                                        'shoulder-1': (70, 24, 0), 'shoulder1': (70, -24, 0),
                                                        'elbow-1': (20, 0, 0), 'elbow1': (20, 0, 0)})
    M.set_reference(root)
    mat = B.materials()
    _frame(root, mat)
    _tub(root, mat)
    hubs = [R.wheel('front', (0, 0.56, 0.17), 0.17, 0.08, mat, root)]
    hubs += [R.wheel(f'rear{s}', (s * 0.34, -0.36, 0.19), 0.19, 0.1, mat, root) for s in (-1, 1)]
    model = {'root': root, 'hubs': hubs, 'flash': _guns(root, mat)}
    pose(model, 'stand')
    return model


def pose(model, name):
    frame = int(name[4]) if name.startswith('walk') else 0
    R.spin(model['hubs'], frame)
    model['root'].location.z = 0.006 * (frame % 2) / SCALE
    model['flash'].hide_render = name != 'act1'


SHEETS = [{'name': 'racer', 'dirs': 16, 'poses': POSES, 'ortho': 2.9, 'target': (0.4, 0.1, 0.25),
           'samples': 48, 'preview_angle': 35.0, 'px': 96}]
