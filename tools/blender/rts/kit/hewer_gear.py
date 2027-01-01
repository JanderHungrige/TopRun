"""What the Ice Hewers carry (doc 276): the saw and the hook pole, blocks and their back frame, the snuffer's sack and shovel,
the stalker's hood and picks, the caller's horn. Each hangs its piece on the figure's joints (kit/hewer_figure.py)."""
import math

from kit import figure as F
from kit import hewer_mats as H
from kit import shapes as S

R90 = math.radians(90)


def saw(j, mat):
    """A two-handed ice saw: a long iron blade with teeth, a wooden cross grip."""
    gun = j['gun'] = F.joint('gun', j['hand1'], (0.0, 0.03, -0.08))
    S.cyl('grip', 0.032, 0.34, (0, 0.0, 0), mat['wood'], gun, rot=(0, R90, 0), verts=8)
    S.box('saw', (0.025, 1.0, 0.13), (0, 0.55, 0), mat['iron'], gun, bevel=0.005)
    for k in range(8):
        S.cyl(f'tooth{k}', 0.03, 0.07, (0, 0.14 + k * 0.118, -0.09), mat['iron'], gun, rot=(math.pi, 0, 0), verts=4, r2=0.002)
    S.cyl('saw_cord', 0.04, 0.07, (0, 0.07, 0), mat['cord'], gun, rot=(R90, 0, 0), verts=8)


def hook_pole(chest, mat):
    """Slung across the back."""
    S.cyl('pole', 0.024, 1.35, (0.02, -0.33, 0.34), mat['wood'], chest, rot=(0.1, 0.62, 0), verts=8)
    S.cyl('hook', 0.03, 0.2, (0.45, -0.37, 0.86), mat['iron'], chest, rot=(0.3, 1.9, 0), verts=6, r2=0.005)


def block_frame(chest, mat):
    """A frame of bone on the back with two spare blocks lashed to it."""
    for side in (-1, 1):
        S.cyl(f'frame{side}', 0.028, 0.95, (side * 0.19, -0.36, 0.34), mat['bone'], chest, rot=(0.12, side * 0.06, 0), verts=8)
    for k, z in enumerate((0.0, 0.66)):
        S.cyl(f'rung{k}', 0.022, 0.48, (0, -0.36 - z * 0.1, 0.08 + z), mat['bone'], chest, rot=(0, R90, 0), verts=8)
    H.block('spare0', (0.4, 0.26, 0.3), (0.0, -0.5, 0.24), mat['ice'], chest, seed=3, rot=(0.1, 0.05, 0.1))
    H.block('spare1', (0.33, 0.24, 0.24), (-0.02, -0.5, 0.52), mat['ice'], chest, seed=7, rot=(0.05, -0.1, -0.15))
    for k, (a, b) in enumerate((((-0.19, 0.1), (0.17, 0.62)), ((0.19, 0.1), (-0.18, 0.62)))):  # two thin cords crossed over them
        S.pipe(f'lash{k}', [(a[0], -0.36, a[1]), (a[0] * 0.8, -0.645, a[1] + 0.1), (b[0] * 0.8, -0.635, b[1] - 0.12), (b[0], -0.36, b[1])], 0.013, mat['cord'], chest)


def snow_sack(chest, mat):
    """A great sack over the right shoulder, snow heaped in its mouth."""
    S.sphere('sack', 0.3, (0.1, -0.42, 0.36), mat['hide'], chest, scale=(1.0, 0.85, 1.25), seg=16)
    S.cyl('sack_lip', 0.21, 0.09, (0.12, -0.38, 0.72), mat['hide'], chest, rot=(0.12, 0.1, 0), verts=14)
    S.sphere('sack_snow', 0.2, (0.12, -0.38, 0.76), mat['snow'], chest, scale=(1.0, 1.0, 0.6), seg=12)
    S.cyl('sack_cord', 0.215, 0.035, (0.12, -0.385, 0.67), mat['cord'], chest, rot=(0.12, 0.1, 0), verts=14)


def shovel(j, mat):
    """A broad wooden shovel with an iron lip; returns its load of snow."""
    gun = j['gun'] = F.joint('gun', j['hand1'], (0.0, 0.03, -0.08))
    S.cyl('stick', 0.028, 1.05, (0, 0.22, 0), mat['wood'], gun, rot=(R90, 0, 0), verts=8)
    S.box('spade', (0.34, 0.36, 0.035), (0, 0.86, 0.0), mat['wood'], gun, bevel=0.015)
    S.box('spade_lip', (0.36, 0.06, 0.045), (0, 1.03, 0.0), mat['iron'], gun, bevel=0.01)
    return S.sphere('spade_snow', 0.16, (0, 0.86, 0.06), mat['snow'], gun, scale=(1.0, 1.1, 0.6), seg=10)


def beast_hood(j, mat, seed=40):
    """A white beast's pelt worn whole: its flat head over the wearer's, its skin down the back to the ground."""
    head, chest = j['head'], j['chest']
    S.sphere('hood', 0.2, (0, 0.05, 0.17), mat['pelt'], head, scale=(0.95, 1.35, 0.55), seg=14)
    S.box('muzzle', (0.17, 0.2, 0.09), (0, 0.33, 0.15), mat['pelt'], head, bevel=0.035)
    S.sphere('muzzle_tip', 0.03, (0, 0.43, 0.17), mat['dark'], head, seg=8)
    for side in (-1, 1):
        S.sphere(f'hood_eye{side}', 0.02, (side * 0.08, 0.25, 0.23), mat['dark'], head, seg=6)
        H.shard(f'hood_ear{side}', 0.12, 0.045, (side * 0.13, 0.0, 0.25), (side * 0.5, -0.3, 1), mat['grey'], head, seed=3, sides=4)
        S.cyl(f'fang{side}', 0.016, 0.08, (side * 0.06, 0.39, 0.08), mat['bone'], head, rot=(math.pi, 0, 0), verts=6, r2=0.002)
    H.fur('hood_fur', (0.21, 0.24, 0.12), (0, 0.0, 0.17), mat['pelt'], head, n=90, length=0.15, r=0.03, seed=seed, keep=lambda x, y, z: z > -0.3 and y < 0.7)
    H.fur('back_skin', (0.44, 0.2, 0.55), (0, -0.2, 0.18), mat['pelt'], chest, n=230, length=0.22, r=0.04, seed=seed + 1, droop=1.6, keep=lambda x, y, z: y < 0.25)


def picks(j, mat):
    """An ice pick in each fist."""
    for side in (-1, 1):
        hand = j[f'hand{side}']
        S.cyl(f'pick{side}', 0.024, 0.5, (0, 0.14, -0.08), mat['wood'], hand, rot=(R90, 0, 0), verts=8)
        H.shard(f'pick_tip{side}', 0.3, 0.045, (0, 0.36, -0.02), (0, 0.12, -1), mat['ice'], hand, seed=side + 3)
        S.cyl(f'pick_cord{side}', 0.034, 0.06, (0, 0.34, -0.08), mat['cord'], hand, rot=(R90, 0, 0), verts=8)


def horn(j, mat):
    """A curled horn as long as an arm, banded with iron, held by its narrow end; its mouth looks forward and up."""
    gun = j['gun'] = F.joint('gun', j['hand1'], (0.0, 0.02, -0.08))
    way = [(0, -0.16, 0.0), (0, 0.06, -0.05), (0, 0.3, -0.03), (0, 0.5, 0.09), (0, 0.62, 0.28), (0, 0.62, 0.5)]
    for k, (a, b) in enumerate(zip(way, way[1:])):
        r0, r1 = 0.03 + 0.024 * k, 0.03 + 0.024 * (k + 1)
        dy, dz = b[1] - a[1], b[2] - a[2]
        S.cyl(f'horn{k}', r0, math.hypot(dy, dz) * 1.08, (0, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), mat['bone'], gun,
              rot=(math.atan2(-dy, dz), 0, 0), verts=14, r2=r1)
        if k % 2:
            S.cyl(f'horn_band{k}', r0 * 1.15, 0.05, a, mat['iron'], gun, rot=(math.atan2(-dy, dz), 0, 0), verts=14)
    S.cyl('horn_mouth', 0.15, 0.05, (0, 0.62, 0.52), mat['iron'], gun, verts=16, r2=0.185)
    S.cyl('horn_dark', 0.15, 0.02, (0, 0.62, 0.545), mat['dark'], gun, verts=16)
    H.fringe('horn_cords', [(0, 0.1, -0.07), (0, 0.3, -0.07)], mat['cord'], gun, length=0.18, r=0.014, each=4, seed=9)


def long_mantle(j, mat, seed=60):
    """The storm caller's mantle: pelts to the ground, a collar of splinters, ice grown in the beard."""
    chest, head = j['chest'], j['head']
    H.fur('mantle_long', (0.52, 0.34, 0.75), (0, -0.12, 0.05), mat['pelt'], chest, n=330, length=0.28, r=0.05, seed=seed, droop=1.8,
          keep=lambda x, y, z: y < 0.3 or abs(x) > 0.75)
    H.fringe('mantle_hem', H.ring(0.46, -0.45, 12, centre=(0, -0.1), squash=0.75, start=math.pi * 0.95, sweep=math.pi * 1.1), mat['grey'], chest, length=0.45, r=0.05, each=4, seed=seed + 1)
    for k in range(7):
        a = math.pi * (1.08 + 0.84 * k / 6)
        H.shard(f'collar{k}', 0.3 + 0.1 * (k % 2), 0.05, (math.cos(a) * 0.33, math.sin(a) * 0.24, 0.66), (math.cos(a) * 0.8, math.sin(a) * 0.8, 1.0), mat['ice'], chest, seed=k)
    for k, x in enumerate((-0.07, 0.0, 0.07)):
        H.shard(f'beard_ice{k}', 0.26 - abs(x), 0.028, (x, 0.22, -0.1), (x, 0.15, -1), mat['ice'], head, seed=k + 20)
