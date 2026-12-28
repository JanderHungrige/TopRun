"""The trench's fittings (doc 181): revetments for its walls (planks behind posts, corrugated iron on stakes, stacked
sacks), duckboards, puddles, the parapet and spoil on its rim, and a few props. A wall run is (a, b, n): its two ends
on the earth face, in cell units, and the unit normal pointing into the channel. A piece beyond the cell's edge (the
channel running on under the ground, for the look into the neighbour) keeps below the ground: no post or stake on it
pokes out where the neighbour's frame draws its own."""
import math

import bmesh

from kit import materials as M
from kit import sacks as K
from kit import shapes as S


def _frame(a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    length = math.hypot(dx, dy)
    return length, (dx / length, dy / length), math.atan2(dy, dx)


def _at(a, d, n, t, off):
    return a[0] + d[0] * t + n[0] * off, a[1] + d[1] * t + n[1] * off


def _lean_sign(d, n):
    """The sign of a turn about the run's own X axis that tips a part's top into the channel."""
    return -1.0 if (-d[1], d[0]) == (round(n[0]), round(n[1])) else 1.0


def _outside(a, b):
    return max(abs((a[0] + b[0]) / 2), abs((a[1] + b[1]) / 2)) > 0.5


def planks(name, run, depth, r, mat, rnd, damaged):
    a, b, n = run
    length, d, rz = _frame(a, b)
    out = _outside(a, b)
    parts, t, i = [], 0.0, 0
    lean = _lean_sign(d, n)
    while t < length - 0.005:
        w = min(rnd.uniform(0.035, 0.06), length - t)
        h = depth * rnd.uniform(0.9, 1.0) + rnd.uniform(-0.01, 0.025)
        h = min(h, depth - 0.01) if out else h
        x, y = _at(a, d, n, t + w / 2, 0.007)
        tilt = lean * rnd.uniform(0.05, 0.3) if damaged and rnd.random() < 0.5 else 0.0
        if not (damaged and rnd.random() < 0.15):
            p = S.box(f'{name}_{i}', (w * 0.94, 0.012, h), (x, y, -depth + h / 2), mat['plank'], r, bevel=0.002,
                      rot=(tilt, 0.0, rz))
            p['tone'] = rnd.random()
            parts.append(p)
        t, i = t + w, i + 1
    for k in range(0 if out else int(length / 0.26) + 1):
        x, y = _at(a, d, n, min(length, 0.04 + k * 0.26), 0.018)
        parts.append(S.cyl(f'{name}_post{k}', 0.012, depth + 0.05, (x, y, -depth / 2 + 0.025), mat['post'], r,
                           verts=8, bevel=0.0))
    return parts


def _sheet(name, w, h, mat, r):
    bm = bmesh.new()
    k = max(4, int(w / 0.007))
    cols = []
    for i in range(k + 1):
        u = w * i / k
        off = 0.005 * math.sin(2 * math.pi * u / 0.028)
        cols.append((bm.verts.new((u, off, -h)), bm.verts.new((u, off, 0.0))))
    for (b0, t0), (b1, t1) in zip(cols, cols[1:]):
        bm.faces.new((b0, b1, t1, t0))
    return S._mesh_object(name, bm, mat, r)


def iron(name, run, depth, r, mat, rnd, damaged):
    a, b, n = run
    length, d, rz = _frame(a, b)
    out = _outside(a, b)
    parts, t, i = [], 0.0, 0
    lean = _lean_sign(d, n)
    while t < length - 0.01:
        w = min(rnd.uniform(0.17, 0.23), length - t + 0.01)
        h = depth - 0.01 if out else depth + rnd.uniform(-0.03, 0.02)
        x, y = _at(a, d, n, t, 0.011)
        if not (damaged and rnd.random() < 0.2):
            s = _sheet(f'{name}_{i}', w + 0.01, h, mat['iron'], r)
            s.location = (x, y, h - depth + rnd.uniform(-0.01, 0.0))
            loose = lean * rnd.uniform(0.2, 0.6) if damaged and rnd.random() < 0.4 else 0.0
            s.rotation_euler = (loose, rnd.uniform(-0.03, 0.03), rz)
            s['tone'] = rnd.random()
            parts.append(s)
        sx, sy = _at(a, d, n, t, 0.02)
        if not out:
            parts.append(S.box(f'{name}_stake{i}', (0.012, 0.012, depth + 0.06), (sx, sy, -depth / 2 + 0.03),
                               mat['stake'], r, bevel=0.0, rot=(0.0, 0.0, rz + 0.785)))
        t, i = t + w, i + 1
    return parts


def bags(name, run, depth, r, mat, rnd, damaged):
    a, b, n = run
    length, d, rz = _frame(a, b)
    parts, scale = [], 0.8
    pitch, course = K.PITCH * scale, K.COURSE * scale
    for c in range(int(depth / course)):
        t = pitch / 2 + (pitch / 2 if c % 2 else 0.0)
        while t < length - 0.02:
            x, y = _at(a, d, n, t, K.W * scale / 2 - 0.025)
            z = -depth + K.H * scale * 0.4 + c * course
            if damaged and c >= 3 and rnd.random() < 0.35:
                x, y = x + n[0] * 0.08, y + n[1] * 0.08
                z = -depth + K.H * scale * 0.3 + rnd.uniform(0.0, 0.04)
            parts.append(K.sack(f'{name}_{c}_{len(parts)}', (x, y, z), rz, mat['burlap'], r, rnd, scale=scale))
            t += pitch
    return parts


REVETMENTS = {'planks': planks, 'iron': iron, 'bags': bags}


def duckboard(name, start, end, depth, r, mat, rnd, damaged):
    """Slats across two rails from `start` to `end` on the floor, a slat missing now and then."""
    length, d, rz = _frame(start, end)
    parts = []
    for side in (-1, 1):
        x, y = start[0] + d[0] * length / 2 - d[1] * side * 0.06, start[1] + d[1] * length / 2 + d[0] * side * 0.06
        parts.append(S.box(f'{name}_rail{side}', (length, 0.016, 0.016), (x, y, -depth + 0.008), mat['duck'], r,
                           bevel=0.0, rot=(0.0, 0.0, rz)))
    t, k = 0.02, 0
    while t < length:
        if rnd.random() > (0.3 if damaged else 0.08):
            x, y = start[0] + d[0] * t, start[1] + d[1] * t
            skew = rnd.uniform(-0.4, 0.4) if damaged and rnd.random() < 0.3 else rnd.uniform(-0.04, 0.04)
            s = S.box(f'{name}_slat{k}', (0.034, 0.17, 0.01), (x, y, -depth + 0.021), mat['duck'], r, bevel=0.0,
                      rot=(0.0, 0.0, rz + skew))
            s['tone'] = rnd.random()
            parts.append(s)
        t, k = t + 0.05, k + 1
    return parts


def puddle(name, x, y, depth, r, mat, rnd):
    p = S.sphere(name, rnd.uniform(0.04, 0.08), (x, y, -depth + 0.002), mat['water'], r,
                 scale=(rnd.uniform(1.0, 1.8), 1.0, 0.02), rot=(0.0, 0.0, rnd.uniform(0, 3.1)), seg=14)
    return p


def clod(name, x, y, r, mat, rnd, size=1.0):
    c = S.sphere(name, rnd.uniform(0.012, 0.03) * size, (x, y, 0.0), mat['spoil'], r,
                 scale=(1.3, 1.0, 0.55), rot=(0.0, 0.0, rnd.uniform(0, 3.1)), seg=8)
    return c


def materials():
    return {
        'plank': _toned('trench_plank', [(0.2, 0.14, 0.08), (0.33, 0.24, 0.14), (0.42, 0.33, 0.21), (0.27, 0.24, 0.2)],
                        grain=(1.0, 1.0, 9.0)),
        'duck': _toned('duckboard', [(0.3, 0.26, 0.2), (0.38, 0.32, 0.24), (0.24, 0.2, 0.15)], grain=(9.0, 1.0, 1.0)),
        'iron': _iron(),
        'post': M.plain('trench_post', (0.22, 0.16, 0.1), rough=0.9, noise=0.3),
        'stake': M.plain('angle_iron', (0.2, 0.12, 0.07), rough=0.7, metal=0.6, noise=0.4),
        'earth': M.plain('trench_earth', (0.34, 0.23, 0.13), rough=0.95, noise=0.35),
        'mud': M.plain('trench_mud', (0.16, 0.11, 0.07), rough=0.6, noise=0.3),
        'water': M.plain('puddle', (0.04, 0.045, 0.045), rough=0.05, noise=0.1),
        'spoil': M.plain('spoil', (0.42, 0.29, 0.17), rough=1.0, noise=0.3),
        'burlap': K.burlap(), 'sand': K.sand_mat(),
        'crate': M.plain('ammo_crate', (0.22, 0.24, 0.13), rough=0.8, noise=0.25),
        'can': M.plain('jerrycan', (0.2, 0.23, 0.12), rough=0.5, metal=0.3, noise=0.2),
        'metal': M.gun_metal(), 'handle': M.plain('handle', (0.36, 0.25, 0.13), rough=0.8, noise=0.2),
    }


def _toned(name, cols, grain):
    """Wood whose shade per board comes from its `tone`, with stretched grain."""
    t = M.Tree(name)
    tone = t.node('ShaderNodeAttribute', attribute_type='OBJECT', attribute_name='tone')
    stops = [(i / (len(cols) - 1), (*c, 1)) for i, c in enumerate(cols)]
    ramp = t.ramp(tone, 'Fac', stops)
    g = t.ramp(t.noise(30.0, 6.0, 0.6, stretch=grain), 'Fac', [(0.3, (0.7, 0.7, 0.7, 1)), (0.7, (1, 1, 1, 1))])
    c = t.mix(ramp, 'Color', g, 'Color', blend='MULTIPLY')
    t.link(c, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.9
    return t.mat


def _iron():
    """Galvanised sheet gone to rust: more of it per sheet's `tone` and toward the foot."""
    t = M.Tree('corrugated')
    rust = t.ramp(t.noise(12.0, 6.0, 0.7), 'Fac', [(0.35, (0.36, 0.34, 0.31, 1)), (0.55, (0.36, 0.17, 0.07, 1)),
                                                     (0.8, (0.2, 0.09, 0.04, 1))])
    tone = t.node('ShaderNodeAttribute', attribute_type='OBJECT', attribute_name='tone')
    c = t.mix(t.rgb((0.4, 0.39, 0.36)), 'Color', rust, 'Color', tone, 'Fac')
    t.link(c, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.65
    t.bsdf.inputs['Metallic'].default_value = 0.45
    return t.mat
