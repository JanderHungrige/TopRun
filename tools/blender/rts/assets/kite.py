"""The scrap glider (doc 159): a patched wing of mismatched plates over a tube engine, a brute rider lying along the
tube with a scrap gun under the nose, an orange exhaust glow. It flies: no baked shadow, and a shadow sheet lifted to
the height the game draws fliers at (as the Swarm's glider, doc 150). The detail pass (kit/pack_wear, doc 219): the
pack's wear on the rider, rivet rows along the wing plates and the tube, rust runs, a stitched seam on the cloth plate,
the three slash marks on the right wing, soot at the nozzle and the fins, rag streamers off the wing tips.
16 directions × 7 poses."""
import math

from mathutils import Euler, Vector

from kit import brute_figure as B
from kit import figure as F
from kit import materials as M
from kit import pack_wear as W
from kit import shapes as S

SET = 'warpack'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
SCALE = 0.36
BODY_Z = 1.0
FLY = 1.175  # cells: the game draws fliers 1.4 rows up
R90 = math.radians(90)
BANK = [0, 6, 0, -6]
BOB = [0.0, 0.03, 0.0, -0.03]


PLATES = [(-0.75, 0.0, 'iron'), (-0.32, 0.03, 'rust'), (0.1, 0.0, 'iron'), (0.52, 0.02, 'rag'), (0.88, -0.02, 'iron')]


def _wing(frame, mat):
    for k, (x, dy, m) in enumerate(PLATES):
        S.box(f'wing{k}', (0.46, 0.5 - abs(x) * 0.18, 0.03), (x * 1.05, 0.2 + dy, 0.04 + abs(x) * 0.08), mat[m], frame,
              rot=(0, -math.copysign(0.08, x), 0), bevel=0.01)
    S.cyl('spar', 0.03, 2.1, (0, 0.26, 0.07), mat['metal'], frame, rot=(0, R90, 0), verts=8)
    for side in (-1, 1):
        S.box(f'tip{side}', (0.05, 0.3, 0.12), (side * 1.08, 0.18, 0.14), mat['bone'], frame, bevel=0.01)
        S.box(f'fin{side}', (0.03, 0.22, 0.2), (side * 0.12, -0.6, 0.14), mat['iron'], frame, bevel=0.01)
    S.cyl('bars', 0.02, 0.5, (0, 0.12, 0.34), mat['metal'], frame, rot=(0, R90, 0), verts=6)


def _engine(frame, mat):
    S.cyl('tube', 0.13, 1.2, (0, -0.1, 0), mat['iron'], frame, rot=(R90, 0, 0), verts=16)
    S.cyl('nozzle', 0.15, 0.2, (0, -0.74, 0), mat['rust'], frame, rot=(R90, 0, 0), verts=16, r2=0.11)
    S.sphere('exhaust', 0.1, (0, -0.86, 0), mat['glow'], frame, scale=(1, 1.6, 1), seg=10)
    S.cyl('gun', 0.035, 0.5, (0, 0.62, -0.1), mat['metal'], frame, rot=(R90, 0, 0), verts=8)
    flash = S.sphere('flash', 0.09, (0, 0.92, -0.1), M.light('w_flash', (1.0, 0.7, 0.3), 16.0), frame, seg=8)
    flash.hide_render = True
    for k in range(3):
        S.cyl(f'band{k}', 0.14, 0.04, (0, 0.3 - k * 0.35, 0), mat['rust'], frame, rot=(R90, 0, 0), verts=16)
    return flash


def _rider(frame):
    """The brute sits astride the tube behind the wing, gripping the bars: the figure's joints posed once."""
    j, mat = B.build('kite_rider', 0.72)
    W.add(j, mat)
    j['root'].parent = frame
    j['root'].location = (0, -0.28, 0.12)
    F.apply(j, {'chest': (-24, 0, 0), 'head': (18, 0, 0), 'hip-1': (80, 14, 0), 'hip1': (80, -14, 0),
                'knee-1': (-90, 0, 0), 'knee1': (-90, 0, 0), 'shoulder-1': (70, 16, 0), 'shoulder1': (70, -16, 0),
                'elbow-1': (20, 0, 0), 'elbow1': (20, 0, 0), 'drop': F.HIP_Z})
    return mat


def _on(k, off, turn=0.0):
    """A point on wing plate k's top (its own axes, from its centre) and the rotation that lays a part flat on it."""
    x, dy, _ = PLATES[k]
    rot = Euler((0, -math.copysign(0.08, x), 0)).to_matrix()
    centre = Vector((x * 1.05, 0.2 + dy, 0.04 + abs(x) * 0.08))
    return tuple(centre + rot @ Vector((off[0], off[1], 0.015 + off[2]))), tuple((rot @ Euler((0, 0, turn)).to_matrix())
                                                                                .to_euler())


def _plates(frame, mat):
    for k, (x, _, m) in enumerate(PLATES):
        depth = 0.5 - abs(x) * 0.18
        for i, u in enumerate((-0.17, 0.0, 0.17)):  # a rivet row along each plate's leading edge
            S.sphere(f'wing_rivet{k}{i}', 0.022, _on(k, (u, depth / 2 - 0.04, 0.0))[0], mat['metal'], frame, seg=6)
        if m == 'iron':
            loc, rot = _on(k, (0.08 if k < 4 else -0.17, -depth / 2 + 0.09, 0.004))
            W.streak(f'wing_rust{k}', frame, loc, (0.04, 0.18, 0.008), mat, rot=rot)
    loc, rot = _on(3, (0.0, 0.0, 0.005), turn=math.radians(90))
    S.box('seam', (0.3, 0.012, 0.01), loc, mat['dark'], frame, rot=rot, bevel=0.0)
    for i in range(4):  # the cloth plate's cross-stitches, laid flat across the seam
        loc, rot = _on(3, (0.0, -0.11 + i * 0.075, 0.006))
        S.box(f'seam_x{i}', (0.06, 0.012, 0.008), loc, mat['bone'], frame, rot=rot, bevel=0.0)
    for i in range(3):  # the family's slash marks, painted across the right wing
        loc, rot = _on(4, (-0.1 + i * 0.08, 0.0, 0.004), turn=-0.4)
        S.box(f'wing_slash{i}', (0.035, 0.22, 0.008), loc, mat['bone'], frame, rot=rot, bevel=0.0)


def _streamer(name, frame, mat, tip, length):
    """A rag strip tied at `tip`, blown back and a little down by the flight."""
    a = math.radians(-80)
    loc = (tip[0], tip[1] + length / 2 * math.sin(a), tip[2] - length / 2 * math.cos(a) + length / 2)
    W.rag(name, frame, loc, mat, length=length, rot=(a, 0.0, 0.0))


def _detail(frame, mat):
    _plates(frame, mat)
    W.rivets('tube_rivet', frame, (0.133, -0.12, 0.0), (0.0, -0.085, 0.0), 3, mat, r=0.02)
    W.rivets('tube_rivet_l', frame, (-0.133, -0.12, 0.0), (0.0, -0.085, 0.0), 3, mat, r=0.02)
    W.soot('nozzle_soot', frame, (0.0, -0.79, 0.124), (0.07, 0.09, 0.006), rot=(0.197, 0.0, 0.0))
    for side in (-1, 1):
        W.soot(f'fin_soot{side}', frame, (side * 0.137, -0.66, 0.11), (0.004, 0.1, 0.09))
        _streamer(f'streamer{side}', frame, mat, (side * 1.08, 0.05, 0.12), 0.26)


def build():
    root = S.root('kite')
    root.scale = (SCALE, SCALE, SCALE)
    M.set_reference(root)
    frame = F.joint('frame', root, (0, 0, BODY_Z))
    mat = _rider(frame)
    M.set_reference(root)
    _wing(frame, mat)
    flash = _engine(frame, mat)
    _detail(frame, mat)
    model = {'root': root, 'frame': frame, 'flash': flash}
    pose(model, 'stand')
    return model


def pose(model, name):
    frame = model['frame']
    f = int(name[4]) if name.startswith('walk') else 0
    roll, nose, z = BANK[f], 0, BOB[f]
    if name == 'act0':
        nose = -6
    elif name == 'act1':
        nose, z = -8, -0.02
    frame.rotation_euler = (math.radians(nose), math.radians(roll), 0)
    frame.location.z = BODY_Z + z
    model['flash'].hide_render = name != 'act1'


SHEETS = [
    {'name': 'kite', 'dirs': 16, 'poses': POSES, 'ortho': 1.5, 'target': (0.0, 0.1, 0.3), 'catcher': False,
     'samples': 48, 'preview_angle': 35.0, 'px': 96},
    {'name': 'kite_shadow', 'dirs': 16, 'poses': POSES, 'ortho': 2.4, 'target': (1.0, 0.5, 0.0), 'shadow_only': True,
     'lift': FLY, 'samples': 32, 'px': 96},
]
