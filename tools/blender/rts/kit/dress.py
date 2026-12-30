"""What makes a building look used (doc 237): bodies of several shapes (nissen huts, gabled roofs, corrugated boxes) and
what has been bolted, nailed and slung on them since — patches, ducts, fans, aerials, sandbags on the roof, cables.
Model space: the front faces +y, +x is the screen's left once the building has turned to the camera."""
import math

from kit import camp_life as L
from kit import materials as M
from kit import shapes as S
from kit import twin

R90 = math.radians(90)


def _arch(name, radius, depth, loc, mat, r, n=28):
    """Half a barrel lying along y, flat on the ground (what goes under it would show: nothing hides it)."""
    pts = [(radius * math.cos(i * math.pi / n), radius * math.sin(i * math.pi / n)) for i in range(n + 1)]
    obj = S.prism(name, pts, depth, loc, mat, r, bevel=0.0, axis='Y')
    S._smooth(obj)
    return obj


def hut(r, m, mat, x, y, radius, length, name='hut', ribs=0.15, end='plank'):
    """A half-round hut of corrugated steel along y, its front wall of upright boards."""
    parts = [_arch(name, radius, length, (x, y, 0), mat, r)]
    n = int(length / ribs)
    for i in range(n + 1):
        parts.append(_arch(f'{name}_rib', radius + 0.014, 0.035, (x, y - length / 2 + i * length / n, 0), mat, r))
    w = radius * 0.96
    parts.append(_arch(f'{name}_end', w, 0.03, (x, y + length / 2 + 0.012, 0), m[end], r))
    for i in range(-4, 5):
        h = math.sqrt(max(0.0, w * w - (i * w / 4.6) ** 2))
        parts.append(S.box(f'{name}_seam', (0.008, 0.012, h), (x + i * w / 4.6, y + length / 2 + 0.03, h / 2), m['wood'], r, bevel=0.0))
    return parts


def gable(r, m, wall, roof, x, y, w, d, h, rise, name='house', over=0.07, ribs=0.09):
    """A house with a pitched roof of corrugated sheet, its ridge along x: board walls, purlins, a ridge cap."""
    parts = [S.box(f'{name}_wall', (w, d, h), (x, y, h / 2), wall, r, bevel=0.01)]
    n = int(w / 0.11)
    for i in range(n + 1):
        parts.append(S.box(f'{name}_batten', (0.014, 0.014, h), (x - w / 2 + i * w / n, y + d / 2 + 0.004, h / 2), wall, r, bevel=0.0))
    parts.append(S.prism(f'{name}_gable', [(-d / 2, h - 0.01), (d / 2, h - 0.01), (0, h + rise)], w - 0.02, (x, y, 0), wall, r, bevel=0.0))
    slope = math.hypot(d / 2 + over, rise)
    tilt = math.atan2(rise, d / 2)
    for sy in (-1, 1):
        cy, cz = y + sy * (d / 4 + over / 2), h + rise / 2 - over * math.tan(tilt) / 2 + 0.02
        parts.append(S.box(f'{name}_roof', (w + 2 * over, slope, 0.018), (x, cy, cz), roof, r, bevel=0.0, rot=(-sy * tilt, 0, 0)))
        k = int((w + 2 * over) / ribs)
        for i in range(k + 1):
            parts.append(S.box(f'{name}_rib', (0.022, slope + 0.006, 0.016), (x - w / 2 - over + i * (w + 2 * over) / k, cy, cz + 0.013), roof, r, bevel=0.003, rot=(-sy * tilt, 0, 0)))
    parts.append(S.cyl(f'{name}_ridge', 0.03, w + 2 * over + 0.02, (x, y, h + rise + 0.012), roof, r, rot=(0, R90, 0), verts=10, bevel=0.0))
    return parts


def door(r, m, x, y, w=0.2, h=0.36, mat='steel', tilt=0.0, lamp=True, open_=False):
    """A door in its frame with a step, a handle and a lamp over it."""
    parts = [S.box('door_frame', (w + 0.05, 0.03, h + 0.04), (x, y, h / 2 + 0.01), m['wood'], r, bevel=0.004, rot=(-tilt, 0, 0)),
             S.box('door_leaf', (w, 0.03, h), (x, y + 0.012, h / 2), m['soot' if open_ else mat], r, bevel=0.004, rot=(-tilt, 0, 0)),
             S.box('door_step', (w + 0.1, 0.12, 0.035), (x, y + 0.08, 0.018), m['stone'], r, bevel=0.006)]
    if open_:
        parts.append(S.box('door_open', (0.02, w, h), (x + w / 2 + 0.02, y + w / 2, h / 2), m[mat], r, bevel=0.004, rot=(0, 0, -0.35)))
    if lamp:
        parts += [S.box('lamp_hood', (0.08, 0.06, 0.015), (x, y + 0.03, h + 0.075), m['black'], r, bevel=0.002), S.sphere('lamp_door', 0.018, (x, y + 0.035, h + 0.055), m['lamp'], r, seg=8)]
    return parts


def window(r, m, x, y, z, w=0.16, h=0.1, lit=True, tilt=0.0, shutter=False):
    lit, shutter = lit != twin.flip(x, y, z), shutter != twin.flip(x, y, z + 1.0, 0.25)
    parts = [S.box('win_frame', (w + 0.03, 0.02, h + 0.03), (x, y, z), m['wood'], r, bevel=0.0, rot=(-tilt, 0, 0)),
             S.box('win_pane', (w, 0.02, h), (x, y + 0.008, z), m['lamp' if lit else 'black'], r, bevel=0.0, rot=(-tilt, 0, 0)),
             S.box('win_bar', (0.01, 0.024, h), (x, y + 0.01, z), m['wood'], r, bevel=0.0, rot=(-tilt, 0, 0))]
    if shutter:
        parts.append(S.box('win_shutter', (w + 0.02, 0.012, h + 0.02), (x, y + 0.06, z + h * 0.72), m['plank'], r, bevel=0.002, rot=(math.radians(55), 0, 0)))
    return parts


def patches(r, m, rnd, spots, tilt=0.0, face='wall'):
    """Plates bolted over holes: `spots` are (x, y, z) on a front wall tilted by `tilt`, or on a flat roof."""
    parts = []
    for x, y, z in spots:
        w, h = rnd.uniform(0.12, 0.24), rnd.uniform(0.09, 0.18)
        mat = m[rnd.choice(('rust', 'steel', 'sand', 'olive', 'blue'))]
        turn = rnd.uniform(-0.12, 0.12)
        if face == 'wall':
            parts.append(S.box('patch', (w, 0.012, h), (x, y, z), mat, r, bevel=0.002, rot=(-tilt, turn, 0)))
            c, s = math.cos(tilt), math.sin(tilt)
            for sx in (-1, 1):
                for sz in (-1, 1):
                    dz = sz * h * 0.38
                    parts.append(S.cyl('patch_bolt', 0.007, 0.012, (x + sx * w * 0.42, y + 0.008 - s * dz, z + c * dz), m['black'], r, rot=(R90 - tilt, 0, 0), verts=6, bevel=0.0))
        else:
            parts.append(S.box('patch', (w, h, 0.012), (x, y, z), mat, r, bevel=0.002, rot=(0, 0, turn)))
    return parts


def fan(r, m, x, y, z, s=0.15):
    """A roof fan in its box."""
    parts = [S.box('fan_box', (s * 1.5, s * 1.5, s * 0.8), (x, y, z + s * 0.4), m['steel'], r, bevel=0.012),
             S.cyl('fan_ring', s * 0.62, 0.02, (x, y, z + s * 0.82), m['black'], r, verts=18, bevel=0.0)]
    for i in range(3):
        parts.append(S.box('fan_blade', (s * 1.05, s * 0.2, 0.008), (x, y, z + s * 0.86), m['steel'], r, bevel=0.0, rot=(0.12, 0, i * math.pi / 3)))
    return parts


def chimney(r, m, x, y, z, h=0.4, rad=0.035, mat='rust'):
    """A stove pipe with a cap, held by wires."""
    return [S.cyl('mast_chimney', rad, h, (x, y, z + h / 2), m[mat], r, verts=12, bevel=0.0), S.cyl('chimney_foot', rad * 1.7, 0.03, (x, y, z + 0.015), m['black'], r, verts=12, bevel=0.0),
            S.cyl('chimney_cap', rad * 1.8, 0.03, (x, y, z + h + 0.035), m['black'], r, verts=12, r2=0.01, bevel=0.0), S.cyl('chimney_soot', rad * 1.03, 0.06, (x, y, z + h - 0.02), m['soot'], r, verts=12, bevel=0.0)]


def aerials(r, m, x, y, z, rnd, n=3):
    """A bunch of whips of uneven height, one with a wire loop."""
    parts = [S.box('aerial_foot', (0.1, 0.07, 0.03), (x, y, z + 0.015), m['black'], r, bevel=0.004)]
    for i in range(n):
        h = rnd.uniform(0.3, 0.75)
        parts.append(S.cyl('antenna', 0.006, h, (x + (i - n / 2) * 0.035, y, z + h / 2), m['steel'], r, verts=6, bevel=0.0, rot=(rnd.uniform(-0.08, 0.08), rnd.uniform(-0.08, 0.08), 0)))
    return parts


def dish(r, m, x, y, z, size=0.2, turn=0.4, mat='white'):
    return [S.cyl('mast_dish', 0.018, 0.16, (x, y, z + 0.08), m['steel'], r, verts=8, bevel=0.0),
            S.sphere('dish', size, (x, y + 0.05, z + 0.2), m[mat], r, scale=(1, 0.26, 1), rot=(math.radians(-50), 0, turn), seg=20),
            S.pipe('dish_feed', [(x, y + 0.05, z + 0.2), (x - math.sin(turn) * size * 0.8, y + 0.05 + math.cos(turn) * size * 0.7, z + 0.2 + size * 0.8)], 0.007, m['steel'], r)]


def duct(r, m, points, rad=0.035, mat='steel'):
    """A pipe along the wall with a flange at each bend."""
    parts = [S.pipe('duct', points, rad, m[mat], r)]
    return parts + [S.sphere('duct_joint', rad * 1.25, p, m[mat], r, seg=10) for p in points[1:-1]]


def cable(r, m, a, b, sag=0.12, rad=0.008):
    """A slack cable between two points."""
    pts = [tuple(a[k] + (b[k] - a[k]) * t / 8 - (sag * 4 * (t / 8) * (1 - t / 8) if k == 2 else 0.0) for k in range(3)) for t in range(9)]
    return [S.pipe('rail_cable', pts, rad, m['black'], r)]


def bulbs(r, m, a, b, n=6, sag=0.1):
    """A string of lamps, half of them working."""
    parts = cable(r, m, a, b, sag, 0.005)
    for i in range(1, n):
        t = i / n
        p = [a[k] + (b[k] - a[k]) * t for k in range(3)]
        p[2] -= sag * 4 * t * (1 - t) + 0.02
        parts.append(S.sphere('lamp_string', 0.017, p, m['lamp' if i % 3 else 'cloth'], r, seg=8))
    return parts


def bags(r, m, rnd, points, rows=2, size=0.085, z=0.0):
    """Sandbags along a bent line, each course shifted, none straight."""
    parts = []
    for row in range(rows):
        step = size * 1.62
        carry = step * 0.5 * (row % 2)
        for (ax, ay), (bx, by) in zip(points, points[1:]):
            length = math.hypot(bx - ax, by - ay)
            a = math.atan2(by - ay, bx - ax)
            d = carry
            while d <= length:
                parts.append(S.sandbag('bag', (ax + (bx - ax) * d / length + rnd.uniform(-0.012, 0.012), ay + (by - ay) * d / length + rnd.uniform(-0.012, 0.012),
                                               z + size * (0.42 + row * 0.7)), m['cloth' if rnd.random() < 0.12 else 'canvas'], r, rot_z=a + rnd.uniform(-0.18, 0.18), size=size))
                d += step
            carry = d - length
    return parts


def flag(r, m, x, y, h=1.3, rag=False):
    """A flag pole with the army's plain green flag and its gold star, or what is left of it."""
    cloth = M.plain('flag_cloth', (0.18, 0.24, 0.12), rough=0.9, noise=0.3)
    parts = [S.cyl('pole_flag', 0.014, h, (x, y, h / 2), m['steel'], r, verts=8, bevel=0.0)]
    f = L._cloth('flag', ((x - 0.01, y, h - 0.03), (x - 0.4, y + 0.06, h - 0.07), (x - (0.28 if rag else 0.41), y + 0.04, h - 0.3), (x - 0.01, y, h - 0.27)), cloth, r, sag=0.02)
    parts.append(f)
    if not rag:
        parts.append(S.cyl('flag_star', 0.05, 0.012, (x - 0.2, y + 0.045, h - 0.165), m['yellow'], r, rot=(R90, 0, 0.15), verts=5, bevel=0.0))
    return parts


def posts(r, m, spots, mat='wood', rad=0.022):
    """Upright posts: (x, y, height)."""
    return [S.cyl('post', rad, h, (x, y, h / 2), m[mat], r, verts=8, bevel=0.0) for x, y, h in spots]


def tin_roof(r, m, rnd, x, y, z, w, d, tilt=0.16, odd='blue', step=0.17):
    """A sloping roof of loose sheets, one or two from somewhere else; `z` is its middle."""
    n = max(2, round(w / step))
    parts = []
    for i in range(n):
        at = x - w / 2 + (i + 0.5) * w / n
        mat = m[odd if i % 5 == 2 else 'tin']
        parts.append(S.box('tin', (w / n - 0.006, d * rnd.uniform(0.96, 1.04), 0.012), (at, y, z + (i % 2) * 0.008), mat, r, bevel=0.0, rot=(tilt, 0, rnd.uniform(-0.03, 0.03))))
        parts.append(S.box('tin_rib', (0.02, d, 0.02), (at - w / n / 2, y, z + 0.012), m['tin'], r, bevel=0.004, rot=(tilt, 0, 0)))
    return parts


def lattice(r, m, x, y, base, top, height, mat='steel', bays=4, rad=0.016, z0=0.0):
    """A four-legged lattice mast that narrows from `base` to `top` (half widths)."""
    def at(k, z):
        t = (z - z0) / height
        w = base + (top - base) * t
        sx, sy = ((-1, -1), (1, -1), (1, 1), (-1, 1))[k % 4]
        return (x + sx * w, y + sy * w, z)
    parts = [S.pipe('post_mast', [at(k, z0), at(k, z0 + height)], rad, m[mat], r) for k in range(4)]
    for b in range(bays):
        lo, hi = z0 + b * height / bays, z0 + (b + 1) * height / bays
        for k in range(4):
            parts.append(S.pipe('brace', [at(k, lo), at(k + 1, hi)], rad * 0.55, m[mat], r))
            parts.append(S.pipe('ring', [at(k, hi), at(k + 1, hi)], rad * 0.7, m[mat], r))
    return parts


def cradle_tank(r, m, x, y, rad, length, mat='sand', along='y', name='tank'):
    """A lying tank on two cradles with straps, a filler cap and a gauge."""
    rot = (R90, 0, 0) if along == 'y' else (0, R90, 0)
    parts = [S.cyl(name, rad, length, (x, y, rad + 0.07), m[mat], r, rot=rot, verts=24, bevel=0.03)]
    for s in (-0.3, 0.3):
        dx, dy = (0, s * length) if along == 'y' else (s * length, 0)
        size = (rad * 1.7, 0.05, rad) if along == 'y' else (0.05, rad * 1.7, rad)
        parts.append(S.box(f'{name}_cradle', size, (x + dx, y + dy, rad / 2), m['wood'], r, bevel=0.004))
        parts.append(S.cyl(f'{name}_strap', rad + 0.008, 0.03, (x + dx, y + dy, rad + 0.07), m['black'], r, rot=rot, verts=24, bevel=0.0))
    parts.append(S.cyl(f'{name}_cap', 0.04, 0.04, (x, y, rad * 2 + 0.08), m['steel'], r, verts=12, bevel=0.0))
    return parts
