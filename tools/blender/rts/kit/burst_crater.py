"""The crater a burst leaves (doc 277): a torn bowl with a rim, the earth thrown out of it in rays, the burst's clods where
they came down."""
import math

import bpy
import numpy as np
from mathutils import Vector, noise

from kit import burst as B
from kit import burst_mats as BM
from kit import materials as M
from kit import scene as SC

N = 260
ASPECT = 0.72
SPAN = {k: 4.6 * v + 1.5 * B.SIZE[k]['size'] for k, v in B.DEEP.items()}  # cells: how far the torn ground reaches


def noises(x, y, scale, seed, octaves=4):
    out, amp, tot = np.zeros(len(x)), 1.0, 0.0
    for o in range(octaves):
        f = scale * 2 ** o
        out += amp * np.array([noise.noise(Vector((a * f + seed, b * f - seed, seed * 0.37 + o))) for a, b in zip(x, y)])
        tot += amp
        amp *= 0.55
    return out / tot


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def torn(kind, size, seed, b):
    """The torn ground: heights, colours and how much of it covers what lies there."""
    R, span, g = B.DEEP[size], SPAN[size], BM.GROUND[kind]
    u = np.linspace(-span / 2, span / 2, N)
    X, Y = [a.ravel() for a in np.meshgrid(u, u)]
    r0, a = np.hypot(X, Y), np.arctan2(Y, X)
    wob = noises(np.cos(a) * 1.3, np.sin(a) * 1.3, 1.0, seed + 3, 4)
    n1, n2, n3 = noises(X, Y, 2.2 / R * 0.5, seed, 4), noises(X, Y, 7.0 / R * 0.5, seed + 9, 4), noises(X, Y, 20 / R * 0.5, seed + 20, 3)
    r = r0 / (R * (1 + 0.42 * wob + 0.10 * n1))
    bowl = -0.50 * R * (1 - np.clip(r, 0, 1) ** 2.0)
    rim = 0.20 * R * np.exp(-((r - 1.10) / 0.24) ** 2) * (1 + 1.1 * n1)
    z = bowl + rim + (0.07 * n2 + 0.035 * n3) * R * smooth(2.4, 0.9, r)
    jets = sum(w * np.exp(-((np.angle(np.exp(1j * (a - t))) / s) ** 2)) for t, s, w in rays(b, seed))
    blanket = smooth(1.55 + 1.25 * np.clip(jets, 0, 1.2), 1.0, r + 0.55 * n2 + 0.35 * n3)
    dots = smooth(0.20, 0.34, n3 + 0.34 * np.clip(jets, 0, 1)) * smooth(3.1, 1.5, r)
    cover = np.clip(blanket + dots * 0.9, 0, 1)
    cover = np.where(r0 > span / 2 * 0.94, 0, cover)
    col = BM.mix(g['earth'], 0.38 + 0.75 * n2 + 0.35 * n3 + 0.22 * np.clip(r - 0.6, 0, 1))
    soot = np.exp(-(r / 0.62) ** 2)[:, None]
    col = col * (1 - 0.62 * soot)
    skin = smooth(0.30, 0.52, n1 * 0.9 + n3 * 0.5 + 0.28 * smooth(1.15, 1.7, r))[:, None] * g['surface'] * 1.5
    col = col * (1 - np.clip(skin, 0, 1)) + np.array(g['skin']) * np.clip(skin, 0, 1)
    return u, X, Y, np.where(cover > 0.02, z, -0.05), col, cover


def rays(b, seed):
    r = np.random.default_rng(seed + 5)
    n = r.integers(7, 11)
    return [(t, r.uniform(0.07, 0.17), r.uniform(0.5, 1.2)) for t in np.sort(r.uniform(-np.pi, np.pi, n))]


def sheet(u, X, Y, z, col, cover):
    me = bpy.data.meshes.new('crater')
    i = np.arange(N * N).reshape(N, N)
    f = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
    me.from_pydata(np.stack([X, Y, z], 1).tolist(), [], f.tolist())
    c = me.attributes.new('col', 'FLOAT_COLOR', 'POINT')
    c.data.foreach_set('color', np.concatenate([col, cover[:, None]], 1).astype(np.float32).ravel())
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    ob = bpy.data.objects.new('crater', me)
    bpy.context.scene.collection.objects.link(ob)
    t = M.Tree('torn')
    at = t.node('ShaderNodeAttribute')
    at.attribute_name = 'col'
    t.link(at, 'Color', t.bsdf, 'Base Color')
    t.link(at, 'Alpha', t.bsdf, 'Alpha')
    t.bsdf.inputs['Roughness'].default_value = 0.95
    bump = t.node('ShaderNodeBump', Strength=0.55, Distance=0.03)
    t.link(t.noise(34.0, 5.0, 0.7), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    me.materials.append(t.mat)
    return ob


def ring(inner, outer, n=96):
    """The ground round the bowl: unseen, it only takes the clods' shadows."""
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    v = [(math.cos(t) * q, math.sin(t) * q, 0.0) for q in (inner, outer) for t in a]
    f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    me = bpy.data.meshes.new('ring')
    me.from_pydata(v, [], f)
    o = bpy.data.objects.new('ring', me)
    bpy.context.scene.collection.objects.link(o)
    o.is_shadow_catcher = True


def view(size):
    """How many cells a calibre's crater picture is wide: every look's clods lie in it."""
    return max(SPAN[size], 2 * B.reach(size) + 0.4)


def _clods(ground, size, look, b):
    for o, p, e, s in zip(BM.lumps(np.random.default_rng(look + 1), BM.clod_mats(BM.GROUND[ground], b)), *b.clods(99.0)):
        o.location, o.rotation_euler, o.scale = (p[0], p[1], s * 0.25), e, (s, s, s * 0.8)


def draw(ground, size, look, path, bare, px=64):
    """A look's crater: as it is when the clods have come down, and bare before."""
    b = B.variant(size, look, surface=BM.GROUND[ground]['surface'], **BM.GROUND[ground].get('more', {}))
    scene, span = SC.reset(), view(size)
    SC.setup_render(scene, int(span * px), int(span * ASPECT * px), 64)
    SC.sun(scene, 5.0)
    SC.camera(scene, (0, 0, 0), span)
    sheet(*torn(ground, size, B.VARIANTS[look][0] + 11 * list(B.SIZE).index(size), b))  # no two calibres' bowls alike
    ring(B.DEEP[size] * 1.45, 20)
    SC.render_to(scene, bare)
    _clods(ground, size, look, b)
    SC.render_to(scene, path)
