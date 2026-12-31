"""Sandbags that look like sandbags (doc 180): a filled sack is a pillow — flat where it rests, its top bulging, its
sides rounded and pinched toward the ends, one end gathered and tied — in burlap of four cloths, pressed into the
course below. Shared by the sandbag line, the trench's revetments and parapet and the bunkers' feet.

A sack's look comes from its seed: `rnd` picks its cloth, sag, lumps and which end is tied, so a piece rendered with
another seed is a variant of the same piece (the sacks stay where they are, so every variant joins every other)."""
import math

import bmesh
import bpy

from kit import materials as M
from kit import shapes as S

L, W, H = 0.21, 0.115, 0.07
PITCH = 0.2
COURSE = 0.06
CLOTHS = [(0.43, 0.32, 0.17), (0.36, 0.33, 0.21), (0.22, 0.23, 0.13), (0.55, 0.48, 0.34), (0.29, 0.21, 0.12)]
SAND = (0.5, 0.36, 0.22)


def burlap():
    """Jute: a cloth per sack from its `tone` (an object property, so variants differ), fibre noise and blotches,
    dark in the creases between sacks (ambient occlusion), its own low dust (the shared dust pass would bury a wall
    this low), a woven bump."""
    t = M.Tree('burlap')
    t.mat['nodust'] = True
    tone = t.node('ShaderNodeAttribute', attribute_type='OBJECT', attribute_name='tone')
    ramp = t.node('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation = 'CONSTANT'
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.0, (*CLOTHS[0], 1)
    el[1].position, el[1].color = 0.45, (*CLOTHS[1], 1)
    for pos, col in ((0.7, CLOTHS[2]), (0.85, CLOTHS[3]), (0.93, CLOTHS[4])):
        e = el.new(pos)
        e.color = (*col, 1)
    t.link(tone, 'Fac', ramp, 'Fac')
    fibre = t.noise(90.0, 4.0, 0.7)
    dark = t.node('ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY')
    dark.inputs[0].default_value = 0.35
    t.link(ramp, 'Color', dark, 6)
    t.link(fibre, 'Color', dark, 7)
    blotch = t.ramp(t.noise(14.0, 5.0, 0.65), 'Fac', [(0.35, (1, 1, 1, 1)), (0.75, (0.72, 0.68, 0.62, 1))])
    c = t.node('ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY')
    c.inputs[0].default_value = 1.0
    t.link(dark, 2, c, 6)
    t.link(blotch, 'Color', c, 7)
    dusty = _low_dust(t, _stripe(t, c))
    ao = t.node('ShaderNodeAmbientOcclusion', Distance=0.05, samples=8)
    t.link(dusty, 2, ao, 'Color')
    crease = t.ramp(ao, 'AO', [(0.0, (0.25, 0.25, 0.25, 1)), (1.0, (1, 1, 1, 1))])
    out = t.node('ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY')
    out.inputs[0].default_value = 1.0
    t.link(dusty, 2, out, 6)
    t.link(crease, 'Color', out, 7)
    t.link(out, 2, t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.97
    _weave(t)
    return t.mat


def _stripe(t, col):
    """A faded stencil band across some sacks (`stripe` = 1), on the sack's own box."""
    gen = t.node('ShaderNodeTexCoord')
    sep = t.node('ShaderNodeSeparateXYZ')
    t.link(gen, 'Generated', sep, 'Vector')
    band = t.ramp(sep, 'X', [(0.36, (0, 0, 0, 1)), (0.4, (1, 1, 1, 1)), (0.5, (1, 1, 1, 1)), (0.54, (0, 0, 0, 1))])
    flag = t.node('ShaderNodeAttribute', attribute_type='OBJECT', attribute_name='stripe')
    m = t.node('ShaderNodeMath', operation='MULTIPLY')
    t.link(band, 'Color', m, 0)
    t.link(flag, 'Fac', m, 1)
    fade = t.node('ShaderNodeMath', operation='MULTIPLY')
    t.link(m, 'Value', fade, 0)
    t.link(t.noise(30.0), 'Fac', fade, 1)
    out = t.node('ShaderNodeMix', data_type='RGBA', blend_type='MIX')
    t.link(fade, 'Value', out, 0)
    t.link(col, 2, out, 6)
    out.inputs[7].default_value = (0.1, 0.09, 0.06, 1.0)
    return out


def _low_dust(t, col):
    """Dust over the lowest course only, patchy."""
    sep = t.node('ShaderNodeSeparateXYZ')
    t.link(t.coords(), 'Object', sep, 'Vector')
    low = t.node('ShaderNodeMapRange')
    low.inputs['From Min'].default_value, low.inputs['From Max'].default_value = 0.0, 0.07
    low.inputs['To Min'].default_value, low.inputs['To Max'].default_value = 0.55, 0.0
    t.link(sep, 'Z', low, 'Value')
    patchy = t.node('ShaderNodeMath', operation='MULTIPLY', use_clamp=True)
    t.link(low, 'Result', patchy, 0)
    t.link(t.noise(10.0), 'Fac', patchy, 1)
    m = t.node('ShaderNodeMix', data_type='RGBA', blend_type='MIX')
    t.link(patchy, 'Value', m, 0)
    t.link(col, 2, m, 6)
    m.inputs[7].default_value = (*M.DUST, 1.0)
    return m


def _weave(t):
    """Two crossing band textures make the weave; a little fibre noise roughens it."""
    tc = t.coords()
    waves = []
    for axis in ('X', 'Y'):
        w = t.node('ShaderNodeTexWave', wave_type='BANDS', bands_direction=axis)
        w.inputs['Scale'].default_value = 130.0
        w.inputs['Distortion'].default_value = 1.5
        t.link(tc, 'Object', w, 'Vector')
        waves.append(w)
    m = t.node('ShaderNodeMath', operation='MULTIPLY')
    t.link(waves[0], 'Fac', m, 0)
    t.link(waves[1], 'Fac', m, 1)
    bump = t.node('ShaderNodeBump', Strength=0.45, Distance=0.006)
    t.link(m, 'Value', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')


def sand_mat():
    return M.plain('spilt_sand', SAND, rough=1.0, noise=0.25)


def _shape(x, y, z, tie, sag, bulge):
    """Maps a point of the unit cube (−1 … 1) to the sack's shape in its own units (also −1 … 1, scaled later): a
    filled, pressed sack — broad flat faces, rounded edges, a belly that sags, one end gathered."""
    ax, ay = abs(x), abs(y)
    k = (1.0 - 0.28 * ax ** 6) * (1.0 - 0.18 * ay ** 6)
    top = 0.8 * k + bulge * (1.0 - x * x) * (1.0 - 0.6 * y * y) - sag * (1.0 - x * x)
    bottom = -0.8 * (1.0 - 0.12 * ax ** 6) * (1.0 - 0.1 * ay ** 6)
    zn = bottom + (z + 1.0) / 2.0 * (top - bottom)
    belly = 1.0 + 0.1 * sag * (1.0 - z) * (1.0 - x * x)
    pinch = 1.0 - 0.14 * ax ** 6
    if x * tie > 0.78:
        f = (x * tie - 0.78) / 0.22
        pinch *= 1.0 - 0.45 * f * f
        zn = zn * (1.0 - 0.3 * f * f) + 0.06 * f
    yn = y * pinch * belly * (1.0 - 0.1 * z * z)
    xn = x * (1.0 - 0.05 * z * z)
    return xn, yn, zn


def sack(name, loc, rot_z, mat, parent, rnd, scale=1.0, squash=0.0):
    """One filled sack resting at `loc` (its middle), its long side along X turned by `rot_z`."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=7, use_grid_fill=True)
    tie = 1 if rnd.random() < 0.5 else -1
    sag = rnd.uniform(0.04, 0.14) + squash
    bulge = rnd.uniform(0.1, 0.2) - squash * 0.5
    s = rnd.uniform(0.94, 1.06) * scale
    for v in bm.verts:
        x, y, z = _shape(v.co.x, v.co.y, v.co.z, tie, sag, bulge)
        v.co = (x * L / 2 * s, y * W / 2 * s, z * H / 2 * s * (1.0 - squash))
    obj = S._mesh_object(name, bm, mat, parent)
    S._smooth(obj)
    sub = obj.modifiers.new('round', 'SUBSURF')
    sub.levels, sub.render_levels = 1, 1
    for key, scale, strength in (('lumps', 0.05, 0.006), ('folds', 0.018, 0.0035)):
        mod = obj.modifiers.new(key, 'DISPLACE')
        tex = bpy.data.textures.new(f'{name}_{key}', 'CLOUDS' if key == 'lumps' else 'STUCCI')
        tex.noise_scale = scale
        mod.texture = tex
        mod.strength = strength
        mod.texture_coords = 'GLOBAL'
    obj.location = loc
    obj.rotation_euler = (rnd.uniform(-0.04, 0.04), rnd.uniform(-0.05, 0.05), rot_z + rnd.uniform(-0.07, 0.07))
    obj['tone'] = rnd.random()
    obj['stripe'] = 1.0 if rnd.random() < 0.09 else 0.0
    _ear(name, obj, tie, s, mat, rnd)
    return obj


def _ear(name, sack_obj, tie, s, mat, rnd):
    """The gathered, tied end: a short neck and a folded flap beyond the sack."""
    ear = S.sphere(name + '_ear', 0.022 * s, (tie * L / 2 * s * 0.97, 0.0, -H * 0.12 * s), mat, sack_obj,
                   scale=(1.2, 1.1, 0.38), seg=10)
    ear.rotation_euler = (rnd.uniform(-0.3, 0.3), tie * 0.35, rnd.uniform(-0.6, 0.6))
    ear['tone'] = sack_obj['tone']
    ear['stripe'] = 0.0
    return ear


def course_z(c):
    """The middle of course `c` (0 at the bottom)."""
    return H * 0.4 + c * COURSE


def run(prefix, ys, c, mat, parent, rnd, x=0.0, along=True):
    """One course of sacks at the given Y middles: lying along Y (stretchers), or across it (headers)."""
    turn = math.radians(90) if along else 0.0
    return [sack(f'{prefix}{c}_{i}', (x + rnd.uniform(-0.008, 0.008), y + rnd.uniform(-0.01, 0.01), course_z(c)),
                 turn, mat, parent, rnd, squash=0.05 * (2 - c)) for i, y in enumerate(ys)]


def pier(prefix, mat, parent, rnd, courses=4):
    """A square pier of bonded sacks at the origin, a course taller than the wall: two side by side per course, each
    course turned a quarter."""
    out = []
    for c in range(courses):
        turn = (c % 2) * math.radians(90)
        for k, off in enumerate((-W / 2, W / 2)):
            dx, dy = (0.0, off) if c % 2 == 0 else (off, 0.0)
            out.append(sack(f'{prefix}{c}_{k}', (dx * 1.04, dy * 1.04, course_z(c)), turn, mat, parent, rnd,
                            squash=max(0.0, 0.05 * (2 - c))))
    return out


def spill(name, loc, parent, rnd, mat):
    """A low heap of spilt sand by a torn sack."""
    r = rnd.uniform(0.05, 0.08)
    heap = S.sphere(name, r, (loc[0], loc[1], -0.005), mat, parent, scale=(1.5, 1.0, 0.14), seg=12,
                    rot=(0.0, 0.0, rnd.uniform(0, 3.1)))
    mod = heap.modifiers.new('lumps', 'DISPLACE')
    tex = bpy.data.textures.new(name + '_tex', 'CLOUDS')
    tex.noise_scale = 0.04
    mod.texture, mod.strength, mod.texture_coords = tex, 0.012, 'GLOBAL'
    return heap


def wall(r, mat, rnd, points, courses, z=0.0):
    """Sacks along a bent line (x, y), each course half a sack along, none quite straight (doc 255)."""
    parts = []
    for c in range(courses):
        carry = PITCH / 2 * (1 + c % 2)
        for (ax, ay), (bx, by) in zip(points, points[1:]):
            length, turn, d = math.hypot(bx - ax, by - ay), math.atan2(by - ay, bx - ax), carry
            while d <= length:
                at = (ax + (bx - ax) * d / length + rnd.uniform(-0.01, 0.01), ay + (by - ay) * d / length + rnd.uniform(-0.01, 0.01), z + course_z(c))
                parts.append(sack('bag', at, turn + rnd.uniform(-0.1, 0.1), mat, r, rnd, squash=0.03))
                d += PITCH
            carry = d - length
    return parts
