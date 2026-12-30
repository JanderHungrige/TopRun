"""The camp's clutter, part two (docs 237, 239): stocks (timber, pipes, slabs, scrap) and what people leave where they live:
shelters, washing, a bench, a table, a fire, ladders, lamps, a signpost, plants in tins, a football. Same rules as
kit/camp.py: fn(o, m, rnd) builds on z = 0 round the holder `o`."""
import math

import bpy

from kit import shapes as S
from kit.camp import R90, bucket, crate, holder


def timber(o, m, rnd, n=7, length=0.7):
    """Posts and beams in a pile, held by two stakes."""
    parts = []
    for i in range(n):
        row, k = (0, i) if i < 4 else (1, i - 4)
        parts.append(S.cyl('log', 0.032, length * rnd.uniform(0.85, 1.05), (rnd.uniform(-0.04, 0.04), (k - 1.5 + row * 0.5) * 0.066, 0.033 + row * 0.056),
                           m['wood' if i % 2 else 'plank'], o, rot=(0, R90, rnd.uniform(-0.03, 0.03)), verts=9))
    return parts


def pipes(o, m, rnd, n=5, length=0.8):
    return [S.cyl('pipe_loose', 0.025, length, (rnd.uniform(-0.05, 0.05), (i % 3 - 1) * 0.054 + (i // 3) * 0.027, 0.026 + (i // 3) * 0.045),
                  m['steel' if i % 3 else 'rust'], o, rot=(0, R90, rnd.uniform(-0.05, 0.05)), verts=10) for i in range(n)]


def slabs(o, m, rnd, n=4, reach=0.3):
    """A few broken concrete plates trodden into the ground."""
    parts = []
    for i in range(n):
        a = i * 2.4 + rnd.uniform(-0.3, 0.3)
        k = reach * math.sqrt((i + 0.5) / n)
        w = rnd.uniform(0.13, 0.24)
        parts.append(S.cyl('slab', w, 0.03, (math.cos(a) * k, math.sin(a) * k, 0.004), m['stone'], o, verts=rnd.choice((4, 5, 5, 6)), bevel=0.01,
                           rot=(rnd.uniform(-0.05, 0.05), rnd.uniform(-0.05, 0.05), rnd.uniform(0, 3))))
    return parts


def scrap(o, m, rnd, n=9):
    """Spare parts and offcuts nobody has thrown away."""
    parts = []
    for i in range(n):
        s = rnd.uniform(0.04, 0.1)
        at = (rnd.gauss(0, 0.13), rnd.gauss(0, 0.1), s * 0.35)
        rot = (rnd.uniform(-0.5, 0.5), rnd.uniform(-0.5, 0.5), rnd.uniform(0, 3))
        mat = m[rnd.choice(('rust', 'steel', 'olive', 'black', 'sand'))]
        parts.append(S.box('scrap', (s * 1.6, s, s * 0.5), at, mat, o, bevel=0.004, rot=rot) if i % 3 else
                     S.cyl('scrap_gear', s * 0.7, s * 0.4, at, mat, o, rot=rot, verts=10))
    return parts

# --- where people live -------------------------------------------------------------------------------------------------

def _cloth(name, corners, mat, o, sag=0.05, cuts=10):
    """A sheet of canvas between four corners ((x, y, z) going round), sagging in the middle, a little uneven."""
    import bmesh
    bm = bmesh.new()
    a, b, c, d = corners
    grid = []
    for i in range(cuts + 1):
        u = i / cuts
        row = []
        for j in range(cuts + 1):
            v = j / cuts
            p = [(1 - u) * ((1 - v) * a[k] + v * d[k]) + u * ((1 - v) * b[k] + v * c[k]) for k in range(3)]
            p[2] -= sag * 16 * u * (1 - u) * v * (1 - v) + 0.006 * math.sin(u * 17 + v * 5)
            row.append(bm.verts.new(p))
        grid.append(row)
    for i in range(cuts):
        for j in range(cuts):
            bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
    obj = S._mesh_object(name, bm, mat, o)
    S._smooth(obj)
    sol = obj.modifiers.new('thick', 'SOLIDIFY')
    sol.thickness = 0.008
    return obj


def awning(o, m, rnd, w=0.9, d=0.5, h=0.5, drop=0.12, mat='canvas'):
    """A sun sail: fixed high at the back (y = 0), two poles and guy ropes in front (+y)."""
    parts = [_cloth('awning', ((-w / 2, 0, h), (w / 2, 0, h), (w / 2 + 0.03, d, h - drop), (-w / 2 - 0.02, d, h - drop - 0.03)), m[mat], o, sag=0.05)]
    for sx, dz in ((1, 0), (-1, -0.03)):
        x = sx * (w / 2 + 0.02)
        parts.append(S.cyl('pole_awning', 0.012, h - drop + dz + 0.03, (x, d, (h - drop + dz + 0.03) / 2), m['wood'], o, verts=7, bevel=0.0))
        parts.append(S.pipe('guy_awning', [(x, d, h - drop + dz), (x + sx * 0.12, d + 0.16, 0.0)], 0.004, m['rope'], o))
    return parts


def tent(o, m, rnd, w=0.62, d=0.8, h=0.46, mat='canvas'):
    """A ridge tent, its flap thrown open to +y, pegged with ropes."""
    parts = []
    for sx in (-1, 1):
        parts.append(_cloth('tent', ((0, -d / 2, h), (0, d / 2, h), (sx * w / 2, d / 2, 0.01), (sx * w / 2, -d / 2, 0.01)), m[mat], o, sag=0.03))
        for y in (-d / 2, 0, d / 2):
            parts.append(S.pipe('guy_tent', [(sx * w * 0.3, y, h * 0.42), (sx * (w / 2 + 0.12), y * 1.12, 0.0)], 0.004, m['rope'], o))
    parts.append(S.prism('tent_back', [(-w / 2 + 0.02, 0.01), (w / 2 - 0.02, 0.01), (0, h - 0.02)], 0.008, (0, -d / 2 + 0.02, 0), m[mat], o, bevel=0.0, axis='Y'))
    parts.append(S.prism('tent_dark', [(-w / 2 + 0.03, 0.01), (w / 2 - 0.03, 0.01), (0, h - 0.04)], 0.008, (0, d / 2 - 0.05, 0), m['soot'], o, bevel=0.0, axis='Y'))
    parts.append(S.prism('tent_flap', [(-w / 2 + 0.02, 0.01), (-0.02, 0.01), (-0.01, h - 0.04)], 0.01, (0, d / 2 - 0.02, 0), m[mat], o, bevel=0.0, axis='Y'))
    parts.append(S.cyl('pole_tent', 0.012, h + 0.05, (0, d / 2, h / 2), m['wood'], o, verts=7, bevel=0.0))
    return parts


def washing(o, m, rnd, length=0.8):
    """A line of washing between two crooked poles: shirts, trousers, one striped sock too many."""
    h = 0.42
    parts = [S.cyl('pole_wash', 0.012, h, (sx * length / 2, 0, h / 2), m['wood'], o, verts=7, bevel=0.0, rot=(0, sx * 0.08, 0)) for sx in (-1, 1)]
    parts.append(S.pipe('wash_rope', [(-length / 2, 0, h), (0, 0, h - 0.05), (length / 2, 0, h)], 0.004, m['rope'], o))
    x = -length / 2 + 0.1
    while x < length / 2 - 0.08:
        w = rnd.uniform(0.06, 0.13)
        z = h - 0.05 * (1 - (2 * x / length) ** 2) - 0.005
        mat = m[rnd.choice(('cloth', 'tarp', 'canvas', 'tarp2', 'crimson', 'cloth'))]
        tall = rnd.uniform(0.1, 0.19)
        parts.append(S.box('wash', (w, 0.008, tall), (x, rnd.uniform(-0.01, 0.01), z - tall / 2), mat, o, bevel=0.002, rot=(rnd.uniform(-0.15, 0.15), 0, rnd.uniform(-0.12, 0.12))))
        x += w + rnd.uniform(0.02, 0.05)
    return parts


def bench(o, m, rnd):
    """A workbench with a vice, a tool roll and an oil can."""
    parts = [S.box('bench_top', (0.5, 0.2, 0.025), (0, 0, 0.2), m['plank'], o, bevel=0.004), S.box('bench_shelf', (0.44, 0.16, 0.015), (0, 0, 0.07), m['wood'], o, bevel=0.0)]
    for sx in (-1, 1):
        for sy in (-1, 1):
            parts.append(S.box('bench_leg', (0.03, 0.03, 0.19), (sx * 0.22, sy * 0.08, 0.095), m['wood'], o, bevel=0.003))
    parts += [S.box('vice', (0.06, 0.08, 0.05), (-0.17, 0.05, 0.235), m['blue'], o, bevel=0.005), S.cyl('vice_bar', 0.006, 0.09, (-0.17, 0.1, 0.23), m['steel'], o, rot=(0, R90, 0), verts=6, bevel=0.0),
              S.box('tool_box', (0.13, 0.08, 0.05), (0.14, 0.0, 0.24), m['crimson'], o, bevel=0.006), S.cyl('oil_can', 0.02, 0.05, (0.02, 0.05, 0.235), m['yellow'], o, verts=10),
              S.box('part', (0.12, 0.1, 0.09), (-0.05, 0, 0.12), m['steel'], o, bevel=0.01)]
    for i in range(3):
        parts.append(S.box('spanner', (0.012, 0.09, 0.006), (-0.07 + i * 0.03, -0.03, 0.216), m['steel'], o, bevel=0.0, rot=(0, 0, 0.2 * i)))
    return parts


def table(o, m, rnd):
    """A crate for a table with cards and mugs, two boxes and a folding chair round it."""
    parts = crate(o, m, rnd, size=(0.28, 0.22, 0.17), mat='wood', tag=False)
    for i in range(5):
        parts.append(S.box('card', (0.03, 0.045, 0.002), (rnd.uniform(-0.09, 0.09), rnd.uniform(-0.07, 0.07), 0.176), m['cloth'], o, bevel=0.0, rot=(0, 0, rnd.uniform(0, 3))))
    for x, y in ((0.1, 0.06), (-0.1, -0.05)):
        parts.append(S.cyl('mug', 0.016, 0.03, (x, y, 0.188), m['blue'], o, verts=10, bevel=0.0))
    for a in (0.4, 2.6, 4.4):
        c = holder(o, (math.cos(a) * 0.27, math.sin(a) * 0.24, 0), a)
        parts += crate(c, m, rnd, size=(0.12, 0.13, 0.1), mat='olive', tag=False)
    return parts


def fire(o, m, rnd):
    """A cooking fire: a ring of stones, burning wood, a pot on a tripod and two logs to sit on."""
    parts = []
    for i in range(9):
        a = i * 2 * math.pi / 9
        s = rnd.uniform(0.026, 0.042)
        parts.append(S.sphere('hearth', s, (math.cos(a) * 0.12, math.sin(a) * 0.12, s * 0.5), m['stone'], o, scale=(1.2, 1, 0.8), rot=(0, 0, a), seg=8))
    parts.append(S.cyl('ash', 0.1, 0.008, (0, 0, 0.004), m['soot'], o, verts=16, bevel=0.0))
    for i in range(4):
        parts.append(S.cyl('brand', 0.013, 0.15, (0, 0, 0.03), m['soot' if i % 2 else 'wood'], o, rot=(R90 - 0.2, 0, i * 0.8), verts=6, bevel=0.0))
    parts += [S.sphere('embers', 0.045, (0, 0, 0.02), m['fire'], o, scale=(1, 1, 0.6), seg=10), S.cyl('pot', 0.05, 0.06, (0, 0, 0.12), m['black'], o, verts=14, r2=0.056)]
    for i in range(3):
        a = i * 2 * math.pi / 3 + 0.4
        parts.append(S.pipe('tripod', [(math.cos(a) * 0.11, math.sin(a) * 0.11, 0), (0, 0, 0.27)], 0.006, m['steel'], o))
    for a in (0.3, 2.5):
        parts.append(S.cyl('log_seat', 0.035, 0.26, (math.cos(a) * 0.27, math.sin(a) * 0.25, 0.035), m['wood'], o, rot=(R90, 0, a), verts=10))
    return parts


def ladder(o, m, rnd, length=0.7, lean=0.35):
    """A ladder leaning back to -y; stands on z = 0 at the front."""
    c = holder(o, (0, 0, 0))
    c.rotation_euler = (lean, 0, 0)
    parts = [S.box('ladder_rail', (0.018, 0.022, length), (sx * 0.06, 0, length / 2), m['wood'], c, bevel=0.002) for sx in (-1, 1)]
    return parts + [S.cyl('ladder_rung', 0.007, 0.12, (0, 0, 0.06 + i * 0.09), m['plank'], c, rot=(0, R90, 0), verts=6, bevel=0.0) for i in range(int(length / 0.09))]


def lamp_post(o, m, rnd, h=0.7, lit=True):
    """A crooked timber post with a tin-shaded lamp and its cable."""
    return [S.cyl('pole_lamp', 0.016, h, (0, 0, h / 2), m['wood'], o, verts=8, bevel=0.0, rot=(0.03, 0.04, 0)),
            S.pipe('lamp_arm', [(0, 0, h - 0.05), (0, 0.08, h), (0, 0.13, h - 0.02)], 0.007, m['steel'], o),
            S.cyl('lamp_shade', 0.05, 0.035, (0, 0.13, h - 0.035), m['black'], o, verts=14, r2=0.015, bevel=0.0),
            S.sphere('lamp_bulb', 0.02, (0, 0.13, h - 0.055), m['lamp' if lit else 'cloth'], o, seg=8)]


def signpost(o, m, rnd):
    """Four boards pointing every way home; blank, since the paint has long gone."""
    parts = [S.cyl('pole_sign', 0.016, 0.5, (0, 0, 0.25), m['wood'], o, verts=8, bevel=0.0)]
    for i, a in enumerate((0.3, 2.3, -0.7, 3.4)):
        c = holder(o, (0, 0, 0.45 - i * 0.075), a)
        parts.append(S.prism('board', [(0.0, -0.025), (0.17, -0.025), (0.21, 0.0), (0.17, 0.025), (0.0, 0.025)], 0.012, (0, 0, 0), m[('cloth', 'plank', 'yellow', 'plank')[i]], c, bevel=0.002, axis='Y'))
    return parts


def plant(o, m, rnd):
    """Somebody's plant in an old tin, watered every day."""
    parts = [S.cyl('tin', 0.04, 0.08, (0, 0, 0.04), m['rust'], o, verts=12, r2=0.046, bevel=0.0)]
    for i in range(9):
        a = i * 2.4
        k = rnd.uniform(0.03, 0.07)
        parts.append(S.sphere('leaf', 0.03, (math.cos(a) * k, math.sin(a) * k, rnd.uniform(0.09, 0.17)), m['leaf'], o, scale=(1.1, 0.5, 0.25), rot=(rnd.uniform(-0.6, 0.6), 0.5, a), seg=8))
    return parts


def football(o, m, rnd):
    return [S.sphere('ball', 0.04, (0, 0, 0.04), m['cloth'], o, seg=14), S.sphere('ball_patch', 0.041, (0, 0, 0.04), m['black'], o, scale=(0.5, 0.5, 1.0), seg=10)]


def barrow(o, m, rnd):
    """A wheelbarrow full of earth."""
    parts = [S.frustum('barrow_tray', (0.14, 0.2), (0.22, 0.3), 0.08, 0.17, (0, 0, 0), m['rust'], o, bevel=0.006),
             S.sphere('barrow_load', 0.1, (0, 0, 0.16), m['stone'], o, scale=(0.95, 1.3, 0.45), seg=12), S.cyl('barrow_wheel', 0.055, 0.03, (0, 0.2, 0.055), m['rubber'], o, rot=(0, R90, 0), verts=14)]
    return parts + [S.pipe('barrow_shaft', [(sx * 0.03, 0.2, 0.055), (sx * 0.07, 0.0, 0.08), (sx * 0.1, -0.28, 0.13)], 0.01, m['wood'], o) for sx in (-1, 1)] + [
        S.box('barrow_leg', (0.015, 0.015, 0.08), (sx * 0.08, -0.1, 0.04), m['steel'], o, bevel=0.0) for sx in (-1, 1)]


def tools(o, m, rnd):
    """Spades and a pick stuck in a heap of earth."""
    parts = [S.sphere('heap', 0.13, (0, 0, 0.0), m['stone'], o, scale=(1.3, 1, 0.55), seg=12)]
    for i, (x, lean) in enumerate(((-0.06, 0.2), (0.05, -0.25))):
        c = holder(o, (x, 0, 0.03))
        c.rotation_euler = (0.15, lean, 0)
        parts += [S.cyl('spade_haft', 0.009, 0.3, (0, 0, 0.19), m['plank'], c, verts=7, bevel=0.0), S.box('spade_grip', (0.06, 0.012, 0.012), (0, 0, 0.34), m['wood'], c, bevel=0.002)]
    return parts + bucket(holder(o, (0.2, 0.05, 0)), m, rnd)
