"""The camp's clutter (docs 237, 239): what stands about where people live and work — crates, drums, jerrycans, sacks,
pallets, small containers, cable drums, tyres, tents, washing, benches, ladders, fires. Buildings are dressed with it and
the camp's own sheet shows it alone.

Every piece is a function (o, m, rnd) that builds round the origin of its holder `o`, standing on z = 0, and returns its
parts. `put` hangs one on a model at a place, turned and scaled; nothing should stand quite straight."""
import math
import random

import bpy

from kit import materials as M
from kit import paint as P
from kit import shapes as S
from kit import twin

R90 = math.radians(90)


def materials():
    """The clutter's paints; shared by a whole model, so made once."""
    paint = (lambda name, col, wear=0.7, rust=0.5: P.worn_paint(name, col, wear=wear, rust=rust, dust=0.5, panels=False))
    return {
        'olive': paint('c_olive', (0.23, 0.25, 0.13)), 'sand': paint('c_sand', (0.45, 0.35, 0.2)),
        'blue': paint('c_blue', (0.13, 0.22, 0.27)), 'rust': paint('c_rust', (0.33, 0.15, 0.07), rust=0.9),
        'crimson': paint('c_red', (0.42, 0.08, 0.05)), 'white': paint('c_white', (0.6, 0.6, 0.55)),
        'yellow': paint('c_yellow', (0.66, 0.45, 0.07)),
        'wood': M.plain('c_wood', (0.36, 0.23, 0.12), rough=0.85, noise=0.45),
        'plank': M.plain('c_plank', (0.45, 0.34, 0.21), rough=0.9, noise=0.4),
        'steel': M.plain('c_steel', (0.34, 0.33, 0.31), rough=0.45, metal=0.8, noise=0.25),
        'black': M.plain('c_black', (0.045, 0.043, 0.04), rough=0.7), 'rubber': M.rubber(),
        'canvas': M.plain('c_canvas', (0.42, 0.36, 0.22), rough=0.95, noise=0.3),
        'tarp': M.plain('c_tarp', (0.17, 0.2, 0.12), rough=0.9, noise=0.35),
        'tarp2': M.plain('c_tarp2', (0.16, 0.25, 0.3), rough=0.85, noise=0.35),
        'cloth': M.plain('c_cloth', (0.6, 0.57, 0.48), rough=0.95, noise=0.2),
        'rope': M.plain('c_rope', (0.4, 0.31, 0.18), rough=0.95), 'soot': M.plain('c_soot', (0.03, 0.026, 0.024), rough=0.95),
        'stone': M.plain('c_stone', (0.32, 0.29, 0.25), rough=0.95, noise=0.4),
        'paper': M.plain('c_paper', (0.52, 0.4, 0.25), rough=0.95, noise=0.2),
        'fire': M.light('c_fire', (1.0, 0.42, 0.08), 9.0), 'lamp': M.light('c_lamp', (1.0, 0.6, 0.24), 1.6),
        'leaf': M.plain('c_leaf', (0.12, 0.26, 0.07), rough=0.9, noise=0.4),
    }


def holder(parent, loc, rot=0.0, s=1.0):
    o = bpy.data.objects.new('holder', None)
    bpy.context.scene.collection.objects.link(o)
    o.parent = parent
    o.location = loc
    o.rotation_euler = (0.0, 0.0, rot)
    o.scale = (s, s, s)
    return o


def put(r, m, fn, x, y, rot=0.0, s=1.0, z=0.0, seed=None, **kw):
    """`fn` on the model `r` at (x, y), standing at height `z`."""
    if twin.clears(fn, x, y, z):
        return []
    seed = seed if seed is not None else round(x * 731 + y * 397 + z * 53)
    fn = twin.swap(fn, kw, seed, ALIKE)
    x, y, rot, seed = twin.place(x, y, z, rot, seed)
    return fn(holder(r, (x, y, z), rot, s), m, random.Random(seed), **kw)


# --- boxes ---------------------------------------------------------------------------------------------------------

def crate(o, m, rnd, size=(0.26, 0.2, 0.16), mat='olive', tag=True):
    """A slatted box with corner battens, rope handles and a pale stencil block."""
    w, d, h = size
    parts = [S.box('crate', size, (0, 0, h / 2), m[mat], o, bevel=0.008)]
    for sx in (-1, 1):
        parts.append(S.box('crate_post', (0.022, d + 0.016, h + 0.008), (sx * (w / 2 - 0.02), 0, h / 2), m[mat], o, bevel=0.003))
        parts.append(S.pipe('crate_rope', [(sx * (w / 2 + 0.004), -0.03, h * 0.7), (sx * (w / 2 + 0.018), 0, h * 0.58),
                                           (sx * (w / 2 + 0.004), 0.03, h * 0.7)], 0.005, m['rope'], o))
    for k in (0.33, 0.66):
        parts.append(S.box('crate_slat', (w + 0.006, d + 0.006, 0.007), (0, 0, h * k), m['black'], o, bevel=0.0))
    if tag:
        parts.append(S.box('crate_tag', (w * 0.3, 0.004, h * 0.2), (0, d / 2 + 0.004, h * 0.5), m['cloth'], o, bevel=0.0))
    return parts


def crates(o, m, rnd, n=4):
    """A stack, none of it square."""
    parts = []
    for i in range(n):
        low = i < (n + 1) // 2
        x = (i - (n + 1) // 4) * 0.27 if low else (i - (n + 1) // 2) * 0.27 - 0.12
        c = holder(o, (x + rnd.uniform(-0.02, 0.02), rnd.uniform(-0.03, 0.03), 0.0 if low else 0.17), rnd.uniform(-0.22, 0.22))
        parts += crate(c, m, rnd, mat=rnd.choice(('olive', 'wood', 'olive', 'sand')))
    return parts


def crate_open(o, m, rnd):
    """An open box of shells, its lid leaning on it."""
    parts = [S.box('open_floor', (0.32, 0.2, 0.02), (0, 0, 0.02), m['wood'], o, bevel=0.0)]
    for sy in (-1, 1):
        parts.append(S.box('open_side', (0.32, 0.018, 0.13), (0, sy * 0.1, 0.075), m['wood'], o, bevel=0.004))
    for sx in (-1, 1):
        parts.append(S.box('open_end', (0.018, 0.2, 0.13), (sx * 0.16, 0, 0.075), m['wood'], o, bevel=0.004))
    for i in range(5):
        parts.append(S.cyl('shell', 0.022, 0.15, (-0.11 + i * 0.055, 0, 0.1), m['yellow' if i % 2 else 'steel'], o, rot=(R90, 0, 0), verts=10))
    parts.append(S.box('open_lid', (0.32, 0.02, 0.2), (0.02, 0.17, 0.09), m['wood'], o, bevel=0.004, rot=(math.radians(-32), 0, 0.05)))
    return parts


def parcels(o, m, rnd):
    """Post from home: parcels in paper and string, one squashed."""
    parts = []
    for i, (x, y, z, w, d, h) in enumerate(((-0.1, 0, 0, 0.18, 0.14, 0.1), (0.09, 0.02, 0, 0.14, 0.12, 0.12),
                                            (-0.03, 0.0, 0.1, 0.16, 0.11, 0.07), (0.05, -0.15, 0, 0.1, 0.1, 0.06))):
        c = holder(o, (x, y, z), rnd.uniform(-0.5, 0.5))
        parts.append(S.box('parcel', (w, d, h), (0, 0, h / 2), m['paper' if i != 2 else 'cloth'], c, bevel=0.01))
        parts.append(S.box('string', (w + 0.006, 0.008, h + 0.006), (0, 0, h / 2), m['rope'], c, bevel=0.0))
        parts.append(S.box('string', (0.008, d + 0.006, h + 0.006), (0, 0, h / 2), m['rope'], c, bevel=0.0))
    return parts


def container(o, m, rnd, size=(0.95, 0.4, 0.42), mat='blue', open_door=False):
    """A small freight container: ribs all round, door bars, corner castings, patches; its doors at +X."""
    w, d, h = size
    parts = [S.box('cont', size, (0, 0, h / 2 + 0.03), m[mat], o, bevel=0.01)]
    n = int(w / 0.075)
    for i in range(n):
        x = -w / 2 + (i + 0.5) * w / n
        for sy in (-1, 1):
            parts.append(S.box('cont_rib', (0.02, 0.012, h * 0.86), (x, sy * (d / 2 + 0.004), h / 2 + 0.03), m[mat], o, bevel=0.003))
        parts.append(S.box('cont_top', (0.02, d * 0.92, 0.01), (x, 0, h + 0.034), m[mat], o, bevel=0.002))
    for sx in (-1, 1):
        for sy in (-1, 1):
            parts.append(S.box('cont_post', (0.035, 0.035, h + 0.03), (sx * (w / 2 - 0.012), sy * (d / 2 - 0.012), h / 2 + 0.03), m['steel'], o, bevel=0.004))
    for sy in (-0.3, -0.1, 0.1, 0.3):
        parts.append(S.cyl('cont_bar', 0.007, h * 0.84, (w / 2 + 0.012, sy * d, h / 2 + 0.03), m['steel'], o, verts=6, bevel=0.0))
    if open_door:
        parts.append(S.box('cont_door', (0.02, d * 0.48, h * 0.9), (w / 2 + 0.08, d / 2 + 0.05, h / 2 + 0.03), m[mat], o, bevel=0.005, rot=(0, 0, -0.9)))
    for _ in range(2):
        parts.append(S.box('cont_patch', (rnd.uniform(0.09, 0.16), 0.006, rnd.uniform(0.07, 0.12)),
                           (rnd.uniform(-0.3, 0.3) * w, d / 2 + 0.012, h * rnd.uniform(0.35, 0.7)), m['rust'], o, bevel=0.002, rot=(0, rnd.uniform(-0.15, 0.15), 0)))
    return parts


# --- round things ----------------------------------------------------------------------------------------------------

def drum(o, m, rnd, mat='blue', lying=False):
    """An oil drum: two rolling hoops, a rim, two bungs."""
    c = holder(o, (0, 0, 0.09 if lying else 0.0), 0.0)
    if lying:
        c.rotation_euler = (0.0, R90, rnd.uniform(-0.4, 0.4))
    z0 = -0.13 if lying else 0.0
    parts = [S.cyl('drum', 0.088, 0.26, (0, 0, z0 + 0.13), m[mat], c, verts=20, bevel=0.004)]
    for z in (0.004, 0.09, 0.175, 0.258):
        parts.append(S.cyl('drum_hoop', 0.094, 0.01, (0, 0, z0 + z), m[mat], c, verts=20, bevel=0.0))
    parts.append(S.cyl('drum_lid', 0.078, 0.008, (0, 0, z0 + 0.258), m['black'], c, verts=20, bevel=0.0))
    parts.append(S.cyl('drum_bung', 0.014, 0.014, (0.045, 0, z0 + 0.262), m['steel'], c, verts=8, bevel=0.0))
    return parts


def drums(o, m, rnd, n=4):
    """A huddle of drums, one of them rolled over."""
    spots = ((-0.11, 0.0), (0.1, 0.03), (0.0, -0.18), (0.21, -0.15), (-0.2, -0.19))
    parts = []
    for i in range(min(n, len(spots))):
        x, y = spots[i]
        parts += drum(holder(o, (x + rnd.uniform(-0.01, 0.01), y, 0), rnd.uniform(0, 6)), m, rnd, mat=rnd.choice(('blue', 'rust', 'olive', 'crimson', 'sand')))
    if n > 3:
        parts += drum(holder(o, (0.02, 0.24, 0), 0.3), m, rnd, mat='rust', lying=True)
    return parts


def jerrycans(o, m, rnd, n=4):
    parts = []
    for i in range(n):
        c = holder(o, ((i - (n - 1) / 2) * 0.075, rnd.uniform(-0.01, 0.01), 0), rnd.uniform(-0.15, 0.15))
        mat = m[rnd.choice(('olive', 'olive', 'sand', 'crimson'))]
        parts.append(S.box('jerry', (0.05, 0.12, 0.16), (0, 0, 0.08), mat, c, bevel=0.012))
        parts.append(S.box('jerry_grip', (0.012, 0.07, 0.012), (0, -0.01, 0.178), mat, c, bevel=0.003))
        parts.append(S.cyl('jerry_cap', 0.013, 0.025, (0, 0.045, 0.172), m['black'], c, verts=8, bevel=0.0))
    return parts


def cable_drum(o, m, rnd, lying=True):
    """A big wooden cable reel, on its side as a table more often than not."""
    c = holder(o, (0, 0, 0.0 if lying else 0.2), rnd.uniform(0, 3))
    if not lying:
        c.rotation_euler = (R90, 0, rnd.uniform(-0.5, 0.5))
    z0 = 0.0 if lying else -0.09
    parts = [S.cyl('reel_core', 0.1, 0.16, (0, 0, z0 + 0.09), m['black'], c, verts=18)]
    for z in (0.012, 0.17):
        parts.append(S.cyl('reel_disc', 0.2, 0.022, (0, 0, z0 + z), m['plank'], c, verts=24, bevel=0.004))
        for k in range(3):
            parts.append(S.box('reel_board', (0.38, 0.05, 0.006), (0, (k - 1) * 0.1, z0 + z + 0.012), m['wood'], c, bevel=0.0))
    for i in range(4):
        parts.append(S.cyl('reel_wire', 0.112, 0.022, (0, 0, z0 + 0.045 + i * 0.03), m['rubber'], c, verts=18, bevel=0.006))
    return parts


def tyres(o, m, rnd, n=3):
    parts = []
    for i in range(n):
        c = holder(o, (rnd.uniform(-0.02, 0.02), rnd.uniform(-0.02, 0.02), i * 0.075), 0)
        parts.append(S.cyl('tyre', 0.13, 0.07, (0, 0, 0.037), m['rubber'], c, verts=20, bevel=0.015))
        parts.append(S.cyl('tyre_hub', 0.062, 0.074, (0, 0, 0.037), m['soot'], c, verts=14, bevel=0.0))
    lean = holder(o, (0.2, 0.03, 0.12), 0.4)
    lean.rotation_euler = (0.0, math.radians(68), 0.3)
    parts.append(S.cyl('tyre_lean', 0.13, 0.07, (0, 0, 0), m['rubber'], lean, verts=20, bevel=0.015))
    parts.append(S.cyl('tyre_lean_hub', 0.062, 0.074, (0, 0, 0), m['steel'], lean, verts=14, bevel=0.0))
    return parts


def bottles(o, m, rnd, n=4):
    """Gas bottles chained in a rack."""
    parts = [S.box('gas_base', (0.1 * n + 0.04, 0.13, 0.02), (0, 0, 0.01), m['steel'], o, bevel=0.0)]
    for i in range(n):
        x = (i - (n - 1) / 2) * 0.1
        mat = m[('crimson', 'blue', 'yellow', 'white')[i % 4]]
        parts += [S.cyl('gas', 0.04, 0.3, (x, 0, 0.17), mat, o, verts=14), S.sphere('gas_top', 0.04, (x, 0, 0.32), mat, o, scale=(1, 1, 0.7)),
                  S.cyl('gas_valve', 0.012, 0.04, (x, 0, 0.36), m['steel'], o, verts=8, bevel=0.0)]
    parts.append(S.pipe('gas_chain', [(-0.05 * n, 0.05, 0.22), (0, 0.055, 0.2), (0.05 * n, 0.05, 0.22)], 0.006, m['steel'], o))
    return parts


def water_butt(o, m, rnd, mat='white'):
    """A water tank on a timber stand with a tap and a bucket under it."""
    parts = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            parts.append(S.box('stand_leg', (0.03, 0.03, 0.24), (sx * 0.12, sy * 0.12, 0.12), m['wood'], o, bevel=0.003))
    parts += [S.box('stand_top', (0.32, 0.32, 0.025), (0, 0, 0.25), m['plank'], o, bevel=0.004),
              S.cyl('butt', 0.14, 0.28, (0, 0, 0.4), m[mat], o, verts=20), S.cyl('butt_lid', 0.09, 0.02, (0, 0, 0.55), m['black'], o, verts=16),
              S.pipe('tap', [(0, 0.14, 0.3), (0, 0.19, 0.3), (0, 0.19, 0.25)], 0.01, m['steel'], o)]
    return parts + bucket(holder(o, (0.0, 0.2, 0)), m, rnd)


def bucket(o, m, rnd):
    return [S.cyl('bucket', 0.045, 0.08, (0, 0, 0.04), m['steel'], o, verts=12, r2=0.055, bevel=0.0),
            S.cyl('bucket_water', 0.047, 0.004, (0, 0, 0.074), m['black'], o, verts=12, bevel=0.0),
            S.pipe('bucket_bail', [(-0.05, 0, 0.08), (0, 0.045, 0.1), (0.05, 0, 0.08)], 0.004, m['steel'], o)]


# --- loads and materials ---------------------------------------------------------------------------------------------

def sacks(o, m, rnd, n=7):
    """Sacks on a pallet."""
    parts = pallet(o, m, rnd)
    for i in range(n):
        layer, k = (0, i) if i < 4 else (1, i - 4)
        x, y = ((-0.1, -0.08), (0.1, -0.07), (-0.1, 0.08), (0.1, 0.09), (0.0, 0.0), (0.02, 0.1), (-0.03, -0.1))[i]
        parts.append(S.sandbag('sack', (x, y, 0.085 + layer * 0.07), m['cloth' if (i + k) % 3 else 'canvas'], o, rot_z=rnd.uniform(-0.4, 0.4), size=0.11))
    return parts


def pallet(o, m, rnd):
    parts = [S.box('pal_beam', (0.44, 0.035, 0.03), (0, y, 0.015), m['wood'], o, bevel=0.002) for y in (-0.15, 0, 0.15)]
    return parts + [S.box('pal_board', (0.05, 0.36, 0.012), (-0.19 + i * 0.095, 0, 0.036), m['plank'], o, bevel=0.002,
                          rot=(0, 0, rnd.uniform(-0.02, 0.02))) for i in range(5)]


def tarp_load(o, m, rnd, mat='tarp'):
    """A load under a tarpaulin, tied down: lumps show through, the edge drapes."""
    parts = pallet(o, m, rnd)
    t = S.box('load', (0.44, 0.36, 0.26), (0, 0, 0.16), m[mat], o, bevel=0.0)
    t.modifiers.new('sub', 'SUBSURF').levels = 3
    t.modifiers['sub'].render_levels = 4
    tex = bpy.data.textures.new('tarp_tex', 'CLOUDS')
    tex.noise_scale = 0.14
    d = t.modifiers.new('lumps', 'DISPLACE')
    d.texture, d.strength = tex, 0.07
    parts.append(t)
    for x in (-0.1, 0.1):
        parts.append(S.pipe('tarp_rope', [(x, -0.2, 0.05), (x, -0.15, 0.25), (x, 0, 0.31), (x, 0.15, 0.25), (x, 0.2, 0.05)], 0.007, m['rope'], o))
    return parts


def planks(o, m, rnd, n=6, length=0.5):
    """A duckboard: loose boards on two bearers."""
    parts = [S.box('duck_beam', (0.02 + n * 0.075, 0.03, 0.02), (0, sy * length * 0.36, 0.01), m['wood'], o, bevel=0.0) for sy in (-1, 1)]
    for i in range(n):
        parts.append(S.box('duck', (0.062, length * rnd.uniform(0.88, 1.06), 0.014), ((i - (n - 1) / 2) * 0.075, rnd.uniform(-0.02, 0.02), 0.027),
                           m['plank' if rnd.random() < 0.7 else 'wood'], o, bevel=0.003, rot=(0, 0, rnd.uniform(-0.04, 0.04))))
    return parts


# Pieces of about one size: a building's sister may show another one of the row (doc 250).
ALIKE = [(crates, crate_open, parcels, sacks), (drum, tyres, water_butt, cable_drum), (bucket, bottles, jerrycans)]
