"""The gleaner (doc 166): the Stewards' worker. A small hovering orb with a magenta seam, three blades hanging under
it that open to cut minerals, and a little ring over it. 16 directions × 7 poses (work: blades open, a thin beam down)."""
import math

from kit import figure as F
from kit import lumen as L
from kit import materials as M
from kit import shapes as S

SET = 'steward'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
BODY_Z = 0.3


def build():
    root = S.root('gleaner')
    M.set_reference(root)
    mat = L.materials('gleaner')
    frame = F.joint('frame', root, (0, 0, BODY_Z))
    S.sphere('orb', 0.12, (0, 0, 0), mat['hull'], frame, scale=(1, 1.1, 0.9), seg=20)
    L.torus('seam', 0.121, 0.009, (0, 0, 0), mat['glow'], frame, seg=32, ring_seg=6)
    S.sphere('eye', 0.03, (0, 0.11, 0.02), mat['core'], frame, seg=10)
    S.cyl('cap', 0.06, 0.03, (0, 0, 0.1), mat['trim'], frame, verts=12, r2=0.03)
    blades = []
    for k in range(3):
        a = 2 * math.pi * k / 3 + math.pi / 2
        j = F.joint(f'arm{k}', frame, (math.cos(a) * 0.07, math.sin(a) * 0.07, -0.06))
        j.rotation_euler.z = a - math.pi / 2
        L.blade(f'blade{k}', 0.16, 0.025, 0.012, (0, 0, 0), mat['trim'], j, rot=(math.pi, 0, 0))
        blades.append(j)
    beam = S.cyl('work_beam', 0.012, 0.2, (0, 0.02, -0.2), mat['core'], frame, verts=8)
    ring = L.halo('halo', frame, 0.07, 0.2, mat, studs=2, tube=0.012)
    model = {'root': root, 'frame': frame, 'rings': [ring], 'flashes': [beam], 'blades': blades}
    pose(model, 'stand')
    return model


def pose(model, name):
    L.hover(model, name, BODY_Z, lean=8.0, bob=0.03)
    spread = {'act0': 34, 'act1': 44}.get(name, 12)
    for j in model['blades']:
        j.rotation_euler.x = math.radians(spread)


SHEETS = [{'name': 'gleaner', 'dirs': 16, 'poses': POSES, 'ortho': 1.2, 'target': (0.22, 0.12, 0.2),
           'samples': 48, 'preview_angle': 35.0}]
