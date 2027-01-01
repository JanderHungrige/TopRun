"""The Swarm's frozen nests (docs 269, 273), 2 × 2: a clutch of tall ribbed sacs leaning on each other, sunk to the knee in a
lump of ice, something pale folded up in every one. Three looks; each asleep (rime and snow over them, icicles), sweating (the
ice gone but for a few floes, wet, a green light waking between the ribs) and broken (`damaged`: burst open like seed heads)."""
import math

import bpy

from assets import winter_snow as WS
from kit import creature as C
from kit import growth as G
from kit import materials as M
from kit import shapes as S
from kit import twin
from kit import winter_mats as W

SET = 'hive'
ROWS, COLS = 30, 60
# Sacs of each look: x, y, radius, height, lean (towards x, y). The camera looks from -y.
CLUTCH = [
    [(-0.27, 0.14, 0.3, 1.0, 0.1, 0.0), (0.27, 0.2, 0.28, 1.16, -0.08, -0.04), (0.02, -0.22, 0.27, 0.74, 0.0, 0.14), (-0.56, -0.24, 0.18, 0.48, 0.16, 0.1), (0.55, -0.2, 0.2, 0.56, -0.2, 0.06)],
    [(0.0, 0.12, 0.38, 1.2, 0.03, 0.0), (-0.52, 0.0, 0.23, 0.7, 0.2, 0.0), (0.5, -0.04, 0.24, 0.78, -0.18, 0.0), (-0.18, -0.42, 0.2, 0.46, 0.0, 0.16), (0.27, -0.44, 0.16, 0.36, -0.1, 0.14)],
    [(-0.36, 0.28, 0.25, 0.9, 0.06, -0.06), (0.1, 0.36, 0.27, 1.06, 0.0, -0.08), (0.47, 0.04, 0.25, 0.82, -0.1, 0.0), (-0.48, -0.2, 0.22, 0.62, 0.12, 0.04), (0.02, -0.14, 0.28, 0.7, 0.0, 0.04), (0.3, -0.46, 0.17, 0.4, -0.08, 0.12)],
]


def _skin(name, stage):
    """The sac's skin by its `deep` attribute: pale and thin between the ribs, dark on them; light comes through once it wakes."""
    t = M.Tree(name)
    deep = t.node('ShaderNodeAttribute')
    deep.attribute_name = 'deep'
    mottle = t.node('ShaderNodeMath')
    mottle.operation = 'MULTIPLY_ADD'
    t.link(t.noise(9.0, 6.0, 0.7), 'Fac', mottle, 0)
    mottle.inputs[1].default_value = 0.34
    t.link(deep, 'Fac', mottle, 2)
    if stage:  # wet through: dark amber, hardly paler between the ribs
        tones = [(0.05, (0.34, 0.15, 0.07, 1)), (0.3, (0.19, 0.055, 0.035, 1)), (0.55, (0.1, 0.022, 0.024, 1)), (0.85, (0.045, 0.01, 0.015, 1))]
    else:
        tones = [(0.0, (0.5, 0.38, 0.29, 1)), (0.22, (0.34, 0.15, 0.11, 1)), (0.5, (0.16, 0.035, 0.035, 1)), (0.85, (0.055, 0.012, 0.018, 1))]
    col = t.ramp(mottle, 'Value', tones)
    t.link(col, 'Color', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.2 if stage else 0.5
    bump = t.node('ShaderNodeBump', Strength=0.5, Distance=0.02)
    t.link(t.noise(30.0, 5.0, 0.7), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    if stage:
        lit = t.ramp(mottle, 'Value', [(0.02, (0.42, 0.72, 0.1, 1)), (0.12, (0.1, 0.2, 0.015, 1)), (0.24, (0, 0, 0, 1))])
        t.link(lit, 'Color', t.bsdf, 'Emission Color')
        t.bsdf.inputs['Emission Strength'].default_value = 0.9
    return t.mat if stage else W.snowed(t.mat, 0.3, 0.62)


def _materials(stage):
    m = G.materials()
    m['skin'], m['hollow'] = _skin(f'cocoon_skin{stage}', stage), M.plain('cocoon_hollow', (0.2, 0.05, 0.05), rough=0.2, noise=0.5)
    m['ice'], m['clear'] = W.snowed(W.ice('cocoon_ice'), 0.55, 0.85, 0.8), W.ice('cocoon_clear', 0.3)
    m['wake'] = M.light('cocoon_wake', (0.36, 0.9, 0.12), 2.0)
    return m


def _profile(k):
    """A sac's width at the share k of its height: a narrow foot, a belly low down, a pursed mouth."""
    return (0.72 + 0.28 * math.sin(min(1.0, k / 0.42) * math.pi / 2)) * max(0.0, 1 - max(0.0, (k - 0.42) / 0.58) ** 2.3) ** 0.62 + 0.13 * max(0.0, (k - 0.93) / 0.07)


def _sac(r, mat, rnd, spec, burst=0.0):
    """One ribbed sac as a mesh; `burst`: how far its mouth has split and folded back."""
    x, y, rad, h, lx, ly = spec
    ribs, twist, phase = rnd.choice((7, 8, 9)), rnd.uniform(-0.9, 0.9), rnd.uniform(0, 6)
    verts, faces, deep = [], [], []
    for j in range(ROWS + 1):
        k = j / ROWS * (1 - 0.45 * burst)
        for i in range(COLS):
            a = i / COLS * 2 * math.pi
            rib = 0.5 + 0.5 * math.cos(ribs * a + twist * k * 3 + phase)
            wide = rad * _profile(k) * (0.86 + 0.2 * rib + 0.03 * math.sin(3 * a + phase + 5 * k))
            fold = burst * max(0.0, k - 0.3) * (1.5 if rib > 0.5 else 0.7)
            z = k * h * (1 - 0.5 * fold)
            wide += rad * fold * 1.5
            verts.append((x + math.cos(a) * wide + lx * k * h, y + math.sin(a) * wide * 0.95 + ly * k * h, z))
            seen = math.exp(-((math.cos(a + 1.571 + 0.25) - 1) ** 2) * 16 - ((k - 0.42) / 0.22) ** 2)  # the sleeper, before the camera
            curl = 0.5 + 0.5 * math.sin(26 * k + 5 * math.sin(a * 2))
            deep.append(max(0.0, rib ** 1.6 * 0.9 - 0.75 * seen * (0.45 + 0.55 * curl) + 0.12 * abs(k - 0.5)))
    for j in range(ROWS):
        for i in range(COLS):
            a, b = j * COLS + i, j * COLS + (i + 1) % COLS
            faces.append((a, b, b + COLS, a + COLS))
    me = bpy.data.meshes.new('sac')
    me.from_pydata(verts, [], faces)
    me.attributes.new('deep', 'FLOAT', 'POINT').data.foreach_set('value', deep)
    me.materials.append(mat)
    me.polygons.foreach_set('use_smooth', [True] * len(faces))
    obj = bpy.data.objects.new('sac', me)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = r
    return [obj]


def _encased(r, m, rnd, clutch):
    """The ice they stand in: lumps grown into each other up to their knees, icicles from their shoulders, snow round all."""
    parts = []
    for x, y, rad, h, lx, ly in clutch:
        parts.append(C.shell('lump', rad * 1.3, (x, y * 0.94, 0.02), m['ice'], r, scale=(1, 0.92, rnd.uniform(0.9, 1.25) * h * 0.42 / rad), bumps=0.09, seg=20))
        for i in range(7):
            a = -math.pi * (0.08 + 0.84 * (i + rnd.uniform(0.1, 0.9)) / 7)
            k = rnd.uniform(0.55, 0.74)
            out = rad * _profile(k) * 1.03
            top = (x + lx * k * h + math.cos(a) * out, y + ly * k * h + math.sin(a) * out * 0.95, k * h)
            parts.append(C.cone('icicle', top, (top[0], top[1] - 0.01, top[2] - rnd.uniform(0.1, 0.32) * h), 0.016, 0.002, m['clear'], r, verts=6))
    for i in range(5):  # slabs pushed up round them
        a = -0.5 - i * 0.55 + rnd.uniform(-0.15, 0.15)
        foot = (math.cos(a) * 0.72, math.sin(a) * 0.66, 0.0)
        parts.append(S.box('slab', (0.3, 0.05, 0.22), (foot[0], foot[1], 0.07), m['ice'], r, bevel=0.015, rot=(rnd.uniform(0.3, 0.8), rnd.uniform(-0.3, 0.3), a + math.pi / 2)))
    WS.drift(r, 1.75, 1.6, 11, high=0.13, lee=0.4)
    return parts


def _wet(r, mat, rnd, n, size):
    """Wet patches run together round the foot, no edge of them a circle."""
    return [S.sphere('wet', rnd.uniform(0.7, 1.0) * size, (math.cos(i * 6.28 / n) * 0.42, math.sin(i * 6.28 / n) * 0.4 - 0.04, 0.0), mat, r, scale=(1.2, 0.9, 0.03), seg=20) for i in range(n)]


def _thawing(r, m, rnd):
    """Floes and meltwater round nests that have begun to sweat."""
    parts = _wet(r, W.wet_earth('cocoon_mud'), rnd, 7, 0.42)
    for i in range(9):
        a = i * 0.7 + rnd.uniform(-0.2, 0.2)
        parts.append(S.cyl('floe', rnd.uniform(0.06, 0.15), 0.05, (math.cos(a) * 0.78, math.sin(a) * 0.72, 0.02), m['clear'], r, verts=rnd.choice((5, 6, 7)), rot=(rnd.uniform(-0.15, 0.15), rnd.uniform(-0.15, 0.15), a), bevel=0.01))
    return parts


def _spill(r, m, rnd):
    """What ran out of the burst ones, with shards of their ice in it."""
    parts = _wet(r, m['hollow'], rnd, 6, 0.38) + [S.sphere('pool', 0.24, (0.12, -0.52, 0.0), m['wake'], r, scale=(1.3, 0.7, 0.05), seg=18)]
    for i in range(18):
        a, d = rnd.uniform(0, 6.3), rnd.uniform(0.5, 0.98)
        x, y = math.cos(a) * d, math.sin(a) * d * 0.9
        parts.append(C.cone('shard', (x, y, 0.0), (x + rnd.uniform(-0.08, 0.08), y + rnd.uniform(-0.08, 0.08), rnd.uniform(0.05, 0.16)), 0.05, 0.006, m['clear'], r, verts=5))
    return parts


def _setup(look, stage):
    def run():
        twin.begin(0)
        r = S.root('cocoon')
        M.set_reference(r)
        rnd, m = twin.rng(7 + look * 9), _materials(stage)
        for spec in CLUTCH[look]:
            _sac(r, m['skin'], rnd, spec, 0.0 if stage < 2 else rnd.uniform(0.7, 1.0))
            if stage == 2:
                S.sphere('hollow', spec[2] * 0.8, (spec[0], spec[1], spec[3] * 0.1), m['hollow'], r, scale=(1, 1, 0.5), seg=16)
        G.roots(r, m, 7, 0.55, 0.94, seed=5 + look)
        (_encased(r, m, rnd, CLUTCH[look]) if stage == 0 else _thawing(r, m, rnd) if stage == 1 else _spill(r, m, rnd))
        return (0.0, 0.0, 0.42), 3.2
    return run


NAMES = ('done', 'sweat', 'damaged')
SHEETS = [{'name': 'cocoon', 'items': [(name if not look else f'{name}_v{look}', _setup(look, stage)) for look in range(3) for stage, name in enumerate(NAMES)], 'samples': 48}]
