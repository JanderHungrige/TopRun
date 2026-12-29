"""The bulwark (doc 166): the Stewards' heavy. A floating lens-shaped hull girded with a pale band, a great shield
disc held before it with a magenta rim, a ring orbiting the whole at a tilt, two dorsal blades and a heavy beam
emitter under the front. The detail pass (kit/lumen_wear, doc 219): a glowing inlay ring etched round the hull's
dome, trim studs either side of the spine, four inset plates quartering the shield's face, two small fins at the
hull's tail and four shards riding the orbit ring. 16 directions × 7 poses."""
import math

from mathutils import Euler, Vector

from kit import figure as F
from kit import lumen as L
from kit import lumen_wear as LW
from kit import materials as M
from kit import shapes as S

SET = 'steward'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
BODY_Z = 0.46
R90 = math.radians(90)


HULL = (0.315, 0.39, 0.135)  # the hull's radii
DISC = Euler((R90 - math.radians(16), 0, 0))  # the shield disc's turn


def _hull_z(x, y):
    return HULL[2] * math.sqrt(max(0.0, 1 - (x / HULL[0]) ** 2 - (y / HULL[1]) ** 2))


def _detail(frame, shield, ring, mat):
    dome = F.joint('dome', frame, (0, 0, 0))
    dome.scale = (HULL[0] / 0.3, HULL[1] / 0.3, HULL[2] / 0.3)  # the hull's own squash, so a circle follows it
    LW.inlay('inlay', dome, mat, 0.3 * math.sqrt(1 - (0.09 / HULL[2]) ** 2), 0.09 / HULL[2] * 0.3, seg=40, r=0.006)
    LW.studs('spine_stud', frame, mat, [(s * 0.055, y, _hull_z(0.055, y)) for s in (-1, 1) for y in (-0.18, 0.0, 0.12)],
             r=0.012)
    for k, (x, y) in enumerate(((-0.1, 0.09), (0.1, 0.09), (-0.1, -0.09), (0.1, -0.09))):  # on the disc's front face
        loc = DISC.to_matrix() @ Vector((x, y, -0.02))
        S.box(f'shield_plate{k}', (0.1, 0.085, 0.005), tuple(loc), mat['plate'], shield, rot=tuple(DISC), bevel=0.002)
    LW.fins('tail_fin', frame, mat, [(s * 0.08, -0.3, _hull_z(0.08, -0.3) - 0.006, math.radians(-90), 50.0)
                                     for s in (-1, 1)], length=0.08)
    LW.shards('shard', ring, mat, 4, 0.54, 0.0, length=0.07, start=math.pi / 4)


def build():
    root = S.root('bulwark')
    M.set_reference(root)
    mat = L.materials('bulwark')
    frame = F.joint('frame', root, (0, 0, BODY_Z))
    S.sphere('hull', 0.3, (0, 0, 0), mat['hull'], frame, scale=(1.05, 1.3, 0.45), seg=28)
    L.torus('band', 0.31, 0.02, (0, 0, 0), mat['trim'], frame, rot=(0, 0, 0))
    L.torus('band_vein', 0.315, 0.008, (0, 0, 0.018), mat['glow'], frame)
    S.box('spine', (0.07, 0.4, 0.05), (0, -0.04, 0.12), mat['trim'], frame, bevel=0.015)
    S.cyl('spine_vein', 0.007, 0.34, (0, -0.04, 0.15), mat['glow'], frame, rot=(R90, 0, 0), verts=6)
    for side in (-1, 1):
        L.blade(f'fin{side}', 0.36, 0.06, 0.022, (side * 0.13, -0.12, 0.08), mat['hull'], frame,
                rot=(math.radians(-40), side * math.radians(-30), 0))
    shield = F.joint('shield', frame, (0, 0.42, 0.02))
    S.cyl('disc', 0.27, 0.035, (0, 0, 0), mat['hull'], shield, rot=(R90 - math.radians(16), 0, 0), verts=32)
    L.torus('disc_rim', 0.27, 0.014, (0, 0, 0), mat['glow'], shield, rot=(R90 - math.radians(16), 0, 0))
    S.sphere('boss', 0.06, (0, 0.03, 0), mat['trim'], shield, seg=12)
    S.cyl('emitter', 0.05, 0.22, (0, 0.24, -0.12), mat['trim'], frame, rot=(-R90, 0, 0), verts=12, r2=0.035)
    S.sphere('muzzle', 0.03, (0, 0.36, -0.12), mat['core'], frame, seg=10)
    flash = L.beam_flash('flash', (0, 0.4, -0.12), frame, mat, 0.06)
    ring = L.halo('orbit', frame, 0.48, 0.0, mat, studs=4, tilt=24, tube=0.018)
    _detail(frame, shield, ring, mat)
    model = {'root': root, 'frame': frame, 'rings': [ring], 'flashes': [flash], 'shield': shield}
    pose(model, 'stand')
    return model


def pose(model, name):
    L.hover(model, name, BODY_Z, lean=3.0, bob=0.03)
    model['shield'].location.y = 0.36 if name.startswith('act') else 0.42


SHEETS = [{'name': 'bulwark', 'dirs': 16, 'poses': POSES, 'ortho': 2.8, 'target': (0.4, 0.15, 0.5),
           'samples': 48, 'preview_angle': 35.0, 'px': 96}]
