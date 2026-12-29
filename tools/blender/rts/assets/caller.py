"""The caller (doc 166): taller than the lancers, in a skirt of hanging blades, with two rings — one over its head,
a great tilted one round its waist — and a forked staff that opens rifts. The detail pass (kit/lumen_wear, doc 219):
two glowing inlay bands round the torso's back, inset plates between them, glowing studs at the shoulder blades' roots
and beads on the staff, swept fins on the helm and four shards orbiting with the waist ring. 16 directions × 7 poses."""
import math

from kit import figure as F
from kit import lumen as L
from kit import lumen_wear as LW
from kit import materials as M
from kit import shapes as S

SET = 'steward'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
BODY_Z = 0.3


def _body(frame, mat):
    for k in range(7):
        a = 2 * math.pi * k / 7
        L.blade(f'skirt{k}', 0.26, 0.04, 0.015, (math.cos(a) * 0.08, math.sin(a) * 0.08, 0.12), mat['hull'], frame,
                rot=(math.pi + math.sin(a) * 0.25, -math.cos(a) * 0.25, 0))
    S.cyl('torso', 0.09, 0.32, (0, 0, 0.3), mat['hull'], frame, verts=14, r2=0.13)
    S.box('stole', (0.05, 0.025, 0.3), (0, 0.11, 0.3), mat['trim'], frame, bevel=0.008)
    S.cyl('vein', 0.007, 0.26, (0, 0.125, 0.3), mat['glow'], frame, verts=6)
    for side in (-1, 1):
        L.blade(f'shoulder{side}', 0.24, 0.05, 0.03, (side * 0.13, 0, 0.44), mat['trim'], frame,
                rot=(0, side * math.radians(-28), 0))
    head = F.joint('head', frame, (0, 0.01, 0.55))
    S.sphere('helm', 0.065, (0, 0, 0.03), mat['hull'], head, scale=(0.8, 1.0, 1.8), seg=16)
    S.box('slit', (0.06, 0.012, 0.014), (0, 0.058, 0.05), mat['glow'], head, bevel=0.003)
    return head


def _staff(frame, mat):
    arm = F.joint('staff_arm', frame, (0.16, 0.04, 0.4))
    S.cyl('staff', 0.014, 0.9, (0, 0, 0.05), mat['trim'], arm, verts=8)
    for side in (-1, 1):
        L.blade(f'fork{side}', 0.16, 0.025, 0.012, (0, 0, 0.48), mat['hull'], arm, rot=(0, side * math.radians(24), 0))
    S.sphere('orb', 0.035, (0, 0, 0.55), mat['core'], arm, seg=12)
    flash = L.beam_flash('flash', (0, 0, 0.55), arm, mat, 0.06)
    return arm, flash


def _torso_r(z):
    """The torso's radius at height z (a cone, 0.09 at z 0.14 to 0.13 at z 0.46)."""
    return 0.09 + (z - 0.14) / 0.32 * 0.04


def _detail(frame, head, arm, waist, mat):
    for k, z in enumerate((0.22, 0.4)):  # inlay bands round the back, open at the stole
        LW.inlay(f'inlay{k}', frame, mat, _torso_r(z), z, sweep=270.0, start=135.0, r=0.006)
    LW.panels('plate', frame, mat, [(math.cos(a) * (_torso_r(0.31) - 0.002), math.sin(a) * (_torso_r(0.31) - 0.002),
                                     0.31, a - math.pi / 2) for a in (math.radians(235), math.radians(305))],
              size=(0.05, 0.006, 0.08))
    LW.studs('shoulder_stud', frame, mat, [(s * 0.13, 0.0, 0.44) for s in (-1, 1)], r=0.03, glow=True)
    LW.studs('bead', arm, mat, [(0, 0, 0.18), (0, 0, 0.33)], r=0.02, glow=True)
    LW.fins('helm_fin', head, mat, [(s * 0.04, -0.03, 0.07, math.radians(-90 + s * 20), 45.0) for s in (-1, 1)],
            length=0.06)
    LW.shards('shard', waist, mat, 4, 0.27, 0.0, length=0.06, start=math.pi / 4)


def build():
    root = S.root('caller')
    M.set_reference(root)
    mat = L.materials('caller')
    frame = F.joint('frame', root, (0, 0, BODY_Z))
    head = _body(frame, mat)
    arm, flash = _staff(frame, mat)
    halo = L.halo('halo', frame, 0.09, 0.8, mat, studs=3, tilt=6)
    waist = L.halo('waist', frame, 0.22, 0.24, mat, studs=4, tilt=18, tube=0.016)
    _detail(frame, head, arm, waist, mat)
    model = {'root': root, 'frame': frame, 'rings': [halo, waist], 'flashes': [flash], 'arm': arm}
    pose(model, 'stand')
    return model


def pose(model, name):
    L.hover(model, name, BODY_Z, lean=4.0, bob=0.03)
    raise_ = {'act0': -30, 'act1': -42}.get(name, 0)
    model['arm'].rotation_euler = (math.radians(raise_), math.radians(-8), 0)


SHEETS = [{'name': 'caller', 'dirs': 16, 'poses': POSES, 'ortho': 2.2, 'target': (0.35, 0.12, 0.5),
           'samples': 48, 'preview_angle': 35.0, 'px': 96}]
