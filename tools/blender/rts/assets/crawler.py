"""The mining crawler (docs 171, 247): a squat tracked hauler, a grinder drum on an arm in front, a big empty hopper
behind a small cab, hazard stripes on the arm and an amber beacon. No gun. What it carries is a sheet of its own.
Rendered once (no wear levels, doc 171: the download budget), camo-tinted. Forward is +Y; modelled about 1.2 cells long
and scaled by SCALE."""
import math
import random

from kit import detail as D
from kit import materials as M
from kit import paint as P
from kit import shapes as S

SET = 'army'
SCALE = 0.85
WEAR = 1  # medium, as the figures: a sheet with less weathering packs smaller (doc 171)
R90 = math.radians(90)
BIN = (-0.25, 0.24, 0.22)  # the hopper: its middle, floor and height


def _tracks(root, paint, rubber, metal):
    parts = []
    for side in (-1, 1):
        x = side * 0.32
        parts.append(S.box(f'track{side}', (0.2, 1.08, 0.22), (x, -0.02, 0.12), rubber, root, bevel=0.07))
        parts.append(S.box(f'fender{side}', (0.24, 1.12, 0.025), (x, -0.02, 0.245), paint, root, bevel=0.006))
        for i in range(4):
            parts.append(S.cyl(f'wheel{side}{i}', 0.07, 0.03, (side * 0.425, -0.4 + i * 0.25, 0.09), metal, root,
                               rot=(0.0, R90, 0.0), verts=14))
    return parts


def _body(root, paint, metal, glass, stripe, beacon):
    parts = [
        S.prism('chassis', [(-0.56, 0.1), (0.46, 0.1), (0.52, 0.2), (-0.56, 0.22)], 0.5, (0, 0, 0), paint, root),
        S.box('cab', (0.26, 0.26, 0.24), (-0.16, 0.26, 0.36), paint, root, bevel=0.03),
        S.box('window', (0.22, 0.02, 0.1), (-0.16, 0.395, 0.4), glass, root, bevel=0.005),
        S.box('side_window', (0.02, 0.16, 0.09), (-0.295, 0.26, 0.4), glass, root, bevel=0.004),
        S.cyl('beacon', 0.035, 0.05, (-0.16, 0.24, 0.51), beacon, root, verts=12),
        S.box('engine', (0.24, 0.24, 0.16), (0.16, 0.24, 0.3), metal, root, bevel=0.02),
        S.cyl('stack', 0.03, 0.22, (0.24, 0.16, 0.45), metal, root, verts=10),
    ]
    for i in range(4):
        parts.append(S.box(f'vent{i}', (0.2, 0.015, 0.012), (0.16, 0.16 + i * 0.05, 0.385), paint, root, bevel=0.0))
    for k in range(3):
        parts.append(S.box(f'warn{k}', (0.06, 0.02, 0.05), (-0.18 + k * 0.18, 0.525, 0.17), stripe, root, bevel=0.0,
                           rot=(0, math.radians(40), 0)))
    return parts


def _hopper(root, paint, metal):
    """An open, empty bin; its walls lean out so the camera from the south sees into it."""
    y0, z0, h = BIN
    parts = [S.box('hopper_floor', (0.5, 0.5, 0.03), (0, y0, z0), metal, root, bevel=0.005)]
    for side in (-1, 1):
        parts.append(S.box(f'hopper_side{side}', (0.03, 0.54, h), (side * 0.27, y0, z0 + h / 2), paint, root,
                           bevel=0.008, rot=(0, math.radians(side * 12), 0)))
        parts.append(S.box(f'hopper_end{side}', (0.56, 0.03, h), (0, y0 + side * 0.27, z0 + h / 2), paint, root,
                           bevel=0.008, rot=(math.radians(-side * 12), 0, 0)))
        parts.append(S.box(f'rib{side}', (0.035, 0.035, h), (side * 0.29, y0 + 0.1, z0 + h / 2), metal, root,
                           bevel=0.004, rot=(0, math.radians(side * 12), 0)))
    return parts


def _crystal_mat():
    """The crystal of the field (assets/resources.py), without its glassy depth: broken pieces in the shade of a bin."""
    t = M.Tree('ore')
    c = t.ramp(t.noise(3.0, 4.0, 0.5), 'Fac', [(0.3, (0.06, 0.5, 0.44, 1)), (0.7, (0.24, 0.9, 0.75, 1))])
    t.link(c, 'Color', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.2
    t.bsdf.inputs['Coat Weight'].default_value = 0.6
    t.bsdf.inputs['Emission Color'].default_value = (0.1, 0.9, 0.7, 1)
    t.bsdf.inputs['Emission Strength'].default_value = 0.3
    return t.mat


def _crystal(name, x, y, z, r, rnd, mat, root):
    """A broken crystal: a six-sided shard lying or leaning in the heap."""
    return S.cyl(name, r * 0.55, r * 2.1, (x, y, z), mat, root, verts=6, bevel=0.004, r2=r * 0.2,
                 rot=(rnd.uniform(-1.3, 1.3), rnd.uniform(-1.3, 1.3), rnd.uniform(0, 6.2)))


def _ore_heap(level, root, mat):
    """Crystals up to a height (1 to 4): a few on the floor, then a heap above the rim."""
    rnd = random.Random(31)
    y0, z0, _ = BIN
    parts = []
    for k in range(level):
        reach, n = (0.19, 0.21, 0.19, 0.13)[k], (10, 13, 12, 9)[k]
        for i in range(n):
            a, d = i * 2.4 + k, reach * math.sqrt((i + 0.5) / n)
            at = (math.cos(a) * d * 1.12, y0 + math.sin(a) * d * 1.12, z0 + 0.05 + k * 0.085 - d * 0.15)
            parts.append(_crystal(f'ore{level}{k}{i}', *at, rnd.uniform(0.055, 0.085), rnd, mat, root))
    return parts


def _drums(rows, root, mat, band):
    """Fuel drums standing in the hopper, three to a row."""
    y0, z0, _ = BIN
    parts = []
    for row in range(rows):
        for i in range(3):
            at = ((i - 1) * 0.155, y0 - 0.11 + row * 0.2, z0 + 0.14)
            parts.append(S.cyl(f'drum{rows}{row}{i}', 0.07, 0.24, at, mat, root, verts=16))
            parts.append(S.cyl(f'band{rows}{row}{i}', 0.073, 0.05, (at[0], at[1], at[2] + 0.03), band, root, verts=16, bevel=0.0))
            parts.append(S.cyl(f'cap{rows}{row}{i}', 0.016, 0.014, (at[0] + 0.03, at[1], at[2] + 0.125), band, root, verts=8, bevel=0.0))
    return parts


def _loads(root):
    """What the hopper can hold, by pose (doc 247)."""
    ore = _crystal_mat()
    drum, band = M.plain('drum', (0.2, 0.23, 0.13), rough=0.5, noise=0.3), M.plain('drum_band', (0.5, 0.72, 0.12), rough=0.5)
    out = {f'ore{k}': _ore_heap(k, root, ore) for k in (1, 2, 3, 4)}
    return {**out, 'fuel1': _drums(1, root, drum, band), 'fuel2': _drums(2, root, drum, band)}


def pose(model, name):
    """Only this load lies in the hopper."""
    for load, parts in model['loads'].items():
        for obj in parts:
            obj.hide_render = load != name


def _arm(root, paint, metal, stripe):
    parts = []
    for side in (-1, 1):
        parts.append(S.box(f'boom{side}', (0.05, 0.4, 0.07), (side * 0.2, 0.62, 0.22), paint, root, bevel=0.01,
                           rot=(math.radians(-14), 0, 0)))
        for k in range(3):
            parts.append(S.box(f'boomstripe{side}{k}', (0.052, 0.04, 0.072), (side * 0.2, 0.52 + k * 0.1, 0.25 - k * 0.025),
                               stripe, root, bevel=0.0, rot=(math.radians(-14), 0, 0)))
    parts.append(S.cyl('drum', 0.12, 0.42, (0, 0.84, 0.15), metal, root, rot=(0, R90, 0), verts=18))
    for k in range(8):
        a = k * math.pi / 4
        for r in range(3):
            x = -0.14 + r * 0.14 + (0.05 if k % 2 else 0.0)
            parts.append(S.box(f'tooth{k}{r}', (0.05, 0.04, 0.05),
                               (x, 0.84 + 0.13 * math.cos(a), 0.15 + 0.13 * math.sin(a)), stripe if r == 1 and k % 4 == 0
                               else metal, root, bevel=0.006, rot=(a, 0, 0)))
    parts.append(S.box('hood', (0.48, 0.12, 0.05), (0, 0.78, 0.29), paint, root, bevel=0.01,
                       rot=(math.radians(20), 0, 0)))
    return parts


def _detail(root):
    """Doc 217's kit: a cage round the beacon, a ladder up the cab, a soot-capped stack, hydraulic rams and hoses on
    the boom, wear plates on the hopper, guarded headlights, a pennant, hazard bands, mud on the tracks and flaps."""
    k = D.materials((0.28, 0.55, 0.9))
    parts = D.antenna('antenna', root, (-0.26, 0.17, 0.48), 0.4, k)
    parts += D.hazard('rear_band', root, (0.0, -0.575, 0.16), (0.48, 0.02, 0.05), 8, k)
    parts += [S.cyl('stack_soot', 0.034, 0.04, (0.24, 0.16, 0.55), k['soot'], root, verts=10, bevel=0.0),
              S.cyl('stack_cap', 0.045, 0.012, (0.24, 0.16, 0.6), k['steel'], root, verts=10, bevel=0.0)]
    for i, (dx, dy) in enumerate(((-0.04, -0.04), (0.04, -0.04), (-0.04, 0.04), (0.04, 0.04))):
        parts.append(S.box(f'beacon_bar{i}', (0.006, 0.006, 0.07), (-0.16 + dx, 0.24 + dy, 0.52), k['steel'], root,
                           bevel=0.0))
    for i in range(4):
        parts.append(S.box(f'rung{i}', (0.012, 0.07, 0.012), (-0.305, 0.06, 0.27 + i * 0.06), k['steel'], root,
                           bevel=0.0))
    for y in (0.025, 0.095):
        parts.append(S.box(f'ladder_rail{y}', (0.012, 0.012, 0.26), (-0.305, y, 0.36), k['steel'], root, bevel=0.0))
    for side in (-1, 1):
        parts += D.headlight(f'lamp{side}', root, (side * 0.2, 0.5, 0.2), k)
        parts += D.mud_flap(f'flap{side}', root, (side * 0.32, -0.58, 0.245), 0.18, 0.1, k)
        parts.append(S.box(f'track_mud{side}', (0.206, 1.04, 0.07), (side * 0.32, -0.02, 0.05), k['mud'], root,
                           bevel=0.01))
        parts.append(S.cyl(f'ram{side}', 0.022, 0.26, (side * 0.27, 0.5, 0.32), k['steel'], root,
                           rot=(math.radians(-62), 0, 0), verts=10))
        parts.append(S.cyl(f'ram_rod{side}', 0.012, 0.2, (side * 0.27, 0.62, 0.26), k['steel'], root,
                           rot=(math.radians(-62), 0, 0), verts=8))
        parts += [S.pipe(f'hose{side}', [(side * 0.23, 0.36, 0.3), (side * 0.25, 0.46, 0.34), (side * 0.22, 0.6, 0.3)],
                         0.01, k['rubber'], root)]
        parts.append(S.box(f'wear_plate{side}', (0.01, 0.4, 0.12), (side * 0.305, -0.25, 0.33), k['steel'], root,
                           bevel=0.003, rot=(0, math.radians(side * 12), 0)))
        parts += D.bolts(f'plate_bolt{side}', root, (side * 0.315, -0.42, 0.38), (0.0, 0.085, 0.0), 5, k['steel'],
                         rot=(0, R90 + math.radians(side * 12), 0))
    return parts


def build():
    root = S.root('crawler')
    root.scale = (SCALE, SCALE, SCALE)
    M.set_reference(root)
    paint = P.unit_paint('crawler_paint', WEAR)
    metal, rubber = M.gun_metal(), M.rubber()
    stripe = M.plain('hazard', (0.85, 0.62, 0.06), rough=0.6)
    beacon = M.light('crawler_beacon', (1.0, 0.55, 0.08), 6.0)
    hull = (_tracks(root, paint, rubber, metal) + _body(root, paint, metal, M.glass(), stripe, beacon)
            + _hopper(root, paint, metal) + _arm(root, paint, metal, stripe) + _detail(root))
    model = {'root': root, 'hull': hull, 'loads': _loads(root)}
    model['turret'] = [obj for parts in model['loads'].values() for obj in parts]  # its own sheet, the crawler left out
    pose(model, 'ore4')  # the portrait shows a full one
    return model


FRAME = {'dirs': 16, 'ortho': 2.9, 'target': (0.4, 0.1, 0.25), 'preview_angle': 35.0, 'px': 96}
SHEETS = [{'name': 'crawler', 'part': 'hull', 'mask': True, **FRAME},
          {'name': 'crawler_load', 'part': 'turret', 'poses': ['ore1', 'ore2', 'ore3', 'ore4', 'fuel1', 'fuel2'],
           'shadow': False, **FRAME}]
