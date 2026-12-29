"""The figures' gear-and-wear kit (doc 217), hung on every figure by `figure.build`: a Y-harness over the plate
carrier, a canteen and a dump pouch on the belt, grenades and a knife on the carrier, a radio handset with its cord,
elbow pads, rubber soles and gaiters, knuckle plates, a helmet band with goggles and a counterweight pouch, a pale name
tape and a unit patch in the figure's accent. In metres, on the figure's joints (+Y forward, +X right)."""
import math

from kit import materials as M
from kit import shapes as S

R90 = math.radians(90)


def _harness(j, mat):
    chest = j['chest']
    for side in (-1, 1):
        x = side * 0.12
        S.box(f'strap_f{side}', (0.045, 0.012, 0.24), (x, 0.142, 0.39), mat['web'], chest, bevel=0.004,
              rot=(math.radians(-6), 0.0, 0.0))
        S.box(f'strap_b{side}', (0.045, 0.012, 0.3), (x, -0.137, 0.36), mat['web'], chest, bevel=0.004,
              rot=(math.radians(6), 0.0, 0.0))
        S.box(f'strap_top{side}', (0.05, 0.27, 0.014), (x, 0.0, 0.515), mat['web'], chest, bevel=0.004)


def _belt(j, mat):
    pelvis = j['pelvis']
    S.cyl('canteen', 0.048, 0.13, (-0.17, -0.11, 0.02), mat['kit_olive'], pelvis, verts=12)
    S.cyl('canteen_cap', 0.018, 0.025, (-0.17, -0.11, 0.095), mat['metal'], pelvis, verts=8)
    S.box('dump_pouch', (0.1, 0.06, 0.11), (0.15, -0.14, 0.02), mat['web'], pelvis, bevel=0.02)
    S.box('buckle', (0.05, 0.012, 0.035), (0.0, 0.185, 0.07), mat['metal'], pelvis, bevel=0.004)


def _carrier(j, mat):
    chest = j['chest']
    for i, z in enumerate((0.34, 0.27)):
        S.sphere(f'grenade{i}', 0.028, (0.17, 0.155, z), mat['kit_olive'], chest, scale=(1.0, 1.0, 1.25), seg=10)
        S.box(f'grenade_lever{i}', (0.008, 0.012, 0.04), (0.19, 0.17, z + 0.01), mat['metal'], chest, bevel=0.0)
    S.box('knife', (0.026, 0.018, 0.13), (-0.17, 0.152, 0.3), mat['boot'], chest, bevel=0.005,
          rot=(0.0, math.radians(-14), 0.0))
    S.box('knife_grip', (0.02, 0.02, 0.045), (-0.185, 0.152, 0.385), mat['metal'], chest, bevel=0.004,
          rot=(0.0, math.radians(-14), 0.0))
    S.box('handset', (0.035, 0.03, 0.085), (-0.12, 0.16, 0.45), mat['boot'], chest, bevel=0.008)
    cord = [(-0.12, 0.16, 0.4), (-0.16, 0.12, 0.36), (-0.2, 0.0, 0.38), (-0.17, -0.12, 0.42)]
    S.pipe('handset_cord', cord, 0.006, mat['boot'], chest)
    S.box('name_tape', (0.1, 0.006, 0.025), (0.11, 0.158, 0.43), mat['kit_tape'], chest, bevel=0.0)


def _limbs(j, mat):
    for side in (-1, 1):
        S.box(f'elbow_pad{side}', (0.08, 0.05, 0.075), (0.0, -0.052, -0.01), mat['armour'], j[f'elbow{side}'],
              bevel=0.02)
        S.box(f'knuckles{side}', (0.075, 0.025, 0.04), (0.0, 0.06, -0.055), mat['metal'], j[f'hand{side}'], bevel=0.006)
        S.box(f'sole{side}', (0.15, 0.3, 0.028), (0.0, 0.05, -0.095), mat['kit_sole'], j[f'ankle{side}'], bevel=0.008)
        S.cyl(f'gaiter{side}', 0.086, 0.07, (0.0, 0.0, 0.03), mat['web'], j[f'ankle{side}'], verts=12)
    S.box('patch', (0.006, 0.055, 0.06), (-0.135, 0.0, -0.035), mat['accent'], j['shoulder-1'], bevel=0.0)


def _helmet(j, mat):
    head = j['head']
    S.cyl('helmet_band', 0.168, 0.022, (0.0, -0.01, 0.155), mat['web'], head, verts=20)
    for side in (-1, 1):
        S.cyl(f'goggle{side}', 0.03, 0.018, (side * 0.045, 0.16, 0.185), mat['kit_lens'], head,
              rot=(math.radians(62), 0.0, 0.0), verts=12)
    S.box('goggle_bridge', (0.03, 0.012, 0.015), (0.0, 0.163, 0.185), mat['boot'], head, bevel=0.0)
    S.box('counterweight', (0.1, 0.035, 0.065), (0.0, -0.185, 0.13), mat['web'], head, bevel=0.012)


def materials():
    """The kit's own paints: olive gear, a pale name tape, rubber soles, tinted goggle lenses."""
    return {
        'kit_olive': M.plain('gear_olive', (0.2, 0.22, 0.12), rough=0.8, noise=0.25),
        'kit_tape': M.plain('name_tape', (0.62, 0.58, 0.46), rough=0.85, noise=0.1),
        'kit_sole': M.plain('soles', (0.3, 0.27, 0.22), rough=0.9, noise=0.3),
        'kit_lens': M.plain('goggle_lens', (0.35, 0.22, 0.06), rough=0.15, metal=0.2, noise=0.05),
    }


def add(j, mat):
    """Hang the whole kit on a built figure; `mat` is the figure's materials (with the kit's own added)."""
    _harness(j, mat)
    _belt(j, mat)
    _carrier(j, mat)
    _limbs(j, mat)
    _helmet(j, mat)
