"""The vehicles' detail kit (doc 217): stowage, tools, rails, bolts and wear pieces shared by the commander's vehicles.
Every function hangs its parts on `parent` in the model's own units, scaled by `s`, and returns them (a sheet renders
the parts it is given). Plain materials keep their own colour; the camo tint leaves them alone."""
import math

from kit import materials as M
from kit import shapes as S

R90 = math.radians(90)


def materials(accent=(0.85, 0.62, 0.05)):
    """The kit's own paints: olive stowage, bare steel, wood, rubber, canvas, webbing, soot, mud, oil, hazard bands."""
    return {
        'olive': M.plain('kit_olive', (0.2, 0.22, 0.12), rough=0.8, noise=0.25),
        'steel': M.plain('kit_steel', (0.32, 0.31, 0.29), rough=0.45, metal=0.8, noise=0.2),
        'wood': M.plain('kit_wood', (0.3, 0.19, 0.09), rough=0.8, noise=0.35),
        'rubber': M.rubber(),
        'canvas': M.canvas((0.38, 0.33, 0.2)),
        'web': M.plain('kit_web', (0.09, 0.1, 0.065), rough=0.9, noise=0.25),
        'soot': M.plain('kit_soot', (0.025, 0.022, 0.02), rough=0.95, noise=0.3),
        'mud': M.plain('kit_mud', (0.27, 0.2, 0.12), rough=0.95, noise=0.45),
        'oil': M.plain('kit_oil', (0.035, 0.03, 0.025), rough=0.2, noise=0.2),
        'yellow': M.plain('kit_hazard', (0.8, 0.58, 0.05), rough=0.6, noise=0.2),
        'black': M.plain('kit_black', (0.04, 0.04, 0.04), rough=0.6),
        'glass': M.glass(),
        'lamp': M.light('kit_lamp', (1.0, 0.86, 0.6), 3.0),
        'accent': M.plain('kit_pennant', accent, rough=0.7, noise=0.15),
    }


def bolts(prefix, parent, start, step, n, mat, s=1.0, rot=(0.0, 0.0, 0.0)):
    """A row of `n` bolt heads from `start` by `step`, their faces along the local +Z turned by `rot`."""
    x, y, z = start
    dx, dy, dz = step
    return [S.cyl(f'{prefix}{i}', 0.009 * s, 0.006 * s, (x + dx * i, y + dy * i, z + dz * i), mat, parent, rot=rot,
                  verts=6, bevel=0.0) for i in range(n)]


def rail(name, points, mat, parent, s=1.0):
    """A grab rail: a thin bent bar through `points`."""
    return [S.pipe(name, points, 0.009 * s, mat, parent)]


def shovel(prefix, parent, loc, mats, s=1.0, rot_z=0.0):
    """A shovel lying along local +Y in two clamps."""
    x, y, z = loc
    rot = (R90, 0.0, rot_z)
    c, sn = math.cos(rot_z), math.sin(rot_z)
    at = (lambda d: (x - sn * d * s, y + c * d * s, z))
    return [
        S.cyl(f'{prefix}_haft', 0.012 * s, 0.3 * s, at(0.0), mats['wood'], parent, rot=rot, verts=8),
        S.box(f'{prefix}_blade', (0.075 * s, 0.1 * s, 0.012 * s), at(0.19), mats['steel'], parent, bevel=0.004 * s,
              rot=(0.0, 0.0, rot_z)),
        S.box(f'{prefix}_grip', (0.05 * s, 0.015 * s, 0.015 * s), at(-0.16), mats['wood'], parent, bevel=0.003 * s, rot=(0.0, 0.0, rot_z)),
    ] + [S.box(f'{prefix}_clamp{i}', (0.035 * s, 0.014 * s, 0.03 * s), at(d), mats['black'], parent,
               bevel=0.003 * s, rot=(0.0, 0.0, rot_z)) for i, d in enumerate((-0.08, 0.08))]


def pick(prefix, parent, loc, mats, s=1.0, rot_z=0.0):
    """A pick-axe lying along local +Y in two clamps."""
    x, y, z = loc
    c, sn = math.cos(rot_z), math.sin(rot_z)
    at = (lambda d: (x - sn * d * s, y + c * d * s, z))
    return [
        S.cyl(f'{prefix}_haft', 0.013 * s, 0.34 * s, at(0.0), mats['wood'], parent, rot=(R90, 0.0, rot_z), verts=8),
        S.box(f'{prefix}_head', (0.2 * s, 0.025 * s, 0.022 * s), at(0.16), mats['steel'], parent, bevel=0.005 * s,
              rot=(0.0, 0.0, rot_z)),
    ] + [S.box(f'{prefix}_clamp{i}', (0.035 * s, 0.014 * s, 0.03 * s), at(d), mats['black'], parent,
               bevel=0.003 * s, rot=(0.0, 0.0, rot_z)) for i, d in enumerate((-0.09, 0.06))]


def jerrycan(prefix, parent, loc, mats, s=1.0, rot_z=0.0, mat=None):
    """A jerrycan standing upright: pressed ribs, a three-bar handle and the spout's cap."""
    x, y, z = loc
    body = mat or mats['olive']
    rot = (0.0, 0.0, rot_z)
    parts = [S.box(f'{prefix}', (0.05 * s, 0.11 * s, 0.15 * s), (x, y, z), body, parent, bevel=0.008 * s, rot=rot)]
    for i, a in enumerate((35, -35)):
        parts.append(S.box(f'{prefix}_rib{i}', (0.054 * s, 0.012 * s, 0.13 * s), (x, y, z), body, parent,
                           bevel=0.002 * s, rot=(math.radians(a), 0.0, rot_z)))
    parts.append(S.box(f'{prefix}_handle', (0.02 * s, 0.08 * s, 0.02 * s), (x, y, z + 0.085 * s), mats['steel'], parent,
                       bevel=0.003 * s, rot=rot))
    parts.append(S.cyl(f'{prefix}_cap', 0.012 * s, 0.02 * s, (x, y + 0.04 * s, z + 0.085 * s), mats['black'], parent,
                       verts=8))
    return parts


def ammo_box(prefix, parent, loc, mats, s=1.0, rot_z=0.0):
    """A steel ammo box: lid ridge, latch and handle."""
    x, y, z = loc
    rot = (0.0, 0.0, rot_z)
    return [
        S.box(f'{prefix}', (0.06 * s, 0.13 * s, 0.08 * s), (x, y, z), mats['olive'], parent, bevel=0.005 * s, rot=rot),
        S.box(f'{prefix}_lid', (0.064 * s, 0.134 * s, 0.012 * s), (x, y, z + 0.04 * s), mats['olive'], parent,
              bevel=0.003 * s, rot=rot),
        S.box(f'{prefix}_latch', (0.066 * s, 0.02 * s, 0.025 * s), (x, y, z + 0.03 * s), mats['steel'], parent, bevel=0.002 * s, rot=rot),
    ]


def tow_cable(prefix, parent, points, mats, s=1.0):
    """A steel cable through `points` with a shackle eye at each end."""
    parts = [S.pipe(prefix, points, 0.011 * s, mats['steel'], parent)]
    for i, p in enumerate((points[0], points[-1])):
        parts.append(S.cyl(f'{prefix}_eye{i}', 0.022 * s, 0.012 * s, p, mats['steel'], parent, rot=(0.0, R90, 0.0),
                           verts=10, bevel=0.0))
    return parts


def track_links(prefix, parent, loc, n, mats, s=1.0, rot=(0.0, 0.0, 0.0), step=0.05):
    """Spare track links in a row along local X, each with its guide horn."""
    x, y, z = loc
    parts = []
    for i in range(n):
        p = (x + (i - (n - 1) / 2) * step * s, y, z)
        parts.append(S.box(f'{prefix}{i}', (0.042 * s, 0.09 * s, 0.014 * s), p, mats['steel'], parent, bevel=0.003 * s,
                           rot=rot))
        parts.append(S.box(f'{prefix}{i}_horn', (0.012 * s, 0.03 * s, 0.02 * s), p, mats['steel'], parent, bevel=0.002 * s, rot=rot))
    return parts


def tarp_roll(prefix, parent, loc, length, mats, s=1.0, rot_z=0.0, r=0.045):
    """A rolled tarp lying along local X with two webbing straps."""
    x, y, z = loc
    rot = (0.0, R90, rot_z)
    c, sn = math.cos(rot_z), math.sin(rot_z)
    parts = [S.cyl(prefix, r * s, length * s, loc, mats['canvas'], parent, rot=rot, verts=14)]
    for i, d in enumerate((-0.3, 0.3)):
        off = d * length * s
        parts.append(S.cyl(f'{prefix}_strap{i}', r * 1.08 * s, 0.018 * s, (x + c * off, y + sn * off, z), mats['web'],
                           parent, rot=rot, verts=14))
    return parts


def headlight(prefix, parent, loc, mats, s=1.0, rot=(math.radians(-80), 0.0, 0.0)):
    """A round headlight with its lens and a brush guard of three bars."""
    x, y, z = loc
    parts = [S.cyl(f'{prefix}', 0.032 * s, 0.035 * s, loc, mats['black'], parent, rot=rot, verts=12),
             S.cyl(f'{prefix}_lens', 0.026 * s, 0.006 * s, (x, y + 0.019 * s, z), mats['lamp'], parent, rot=rot, verts=12)]
    for i, dx in enumerate((-0.02, 0.0, 0.02)):
        parts.append(S.box(f'{prefix}_guard{i}', (0.004 * s, 0.03 * s, 0.07 * s), (x + dx * s, y + 0.035 * s, z),
                           mats['steel'], parent, bevel=0.0))
    return parts


def periscope(prefix, parent, loc, mats, s=1.0, rot_z=0.0):
    """A periscope head with its glass facing local +Y."""
    x, y, z = loc
    c, sn = math.cos(rot_z), math.sin(rot_z)
    return [S.box(prefix, (0.05 * s, 0.035 * s, 0.035 * s), loc, mats['steel'], parent, bevel=0.004 * s,
                  rot=(0.0, 0.0, rot_z)),
            S.box(f'{prefix}_glass', (0.04 * s, 0.006 * s, 0.018 * s), (x - sn * 0.018 * s, y + c * 0.018 * s, z),
                  mats['glass'], parent, bevel=0.0, rot=(0.0, 0.0, rot_z))]


def hatch(prefix, parent, loc, r, paint, mats, s=1.0):
    """A round hatch: lid, hinge and a grab handle."""
    x, y, z = loc
    return [S.cyl(prefix, r * s, 0.025 * s, loc, paint, parent, verts=18),
            S.cyl(f'{prefix}_hinge', 0.014 * s, r * 0.9 * s, (x, y - r * 0.95 * s, z + 0.01 * s), mats['steel'], parent,
                  rot=(0.0, R90, 0.0), verts=8),
            S.box(f'{prefix}_handle', (r * 0.7 * s, 0.012 * s, 0.014 * s), (x, y + r * 0.35 * s, z + 0.018 * s),
                  mats['steel'], parent, bevel=0.0)]


def antenna(prefix, parent, loc, height, mats, s=1.0, tilt=(0.0, 0.0, 0.0)):
    """A whip antenna on a base with a small pennant at the top."""
    x, y, z = loc
    h = height * s
    tx, ty = math.sin(tilt[1]) * h, -math.sin(tilt[0]) * h
    return [S.cyl(f'{prefix}_base', 0.018 * s, 0.04 * s, loc, mats['black'], parent, verts=8),
            S.cyl(prefix, 0.005 * s, h, (x + tx / 2, y + ty / 2, z + h / 2), mats['steel'], parent, rot=tilt, verts=6,
                  bevel=0.0),
            S.box(f'{prefix}_pennant', (0.004 * s, 0.07 * s, 0.035 * s), (x + tx, y + ty - 0.04 * s, z + h - 0.03 * s),
                  mats['accent'], parent, bevel=0.0)]


def exhaust(prefix, parent, loc, mats, s=1.0, rot=(R90, 0.0, 0.0), length=0.1):
    """An exhaust stub with a soot ring at its mouth and a slotted heat shield over it."""
    x, y, z = loc
    return [S.cyl(prefix, 0.03 * s, length * s, loc, mats['steel'], parent, rot=rot, verts=10),
            S.cyl(f'{prefix}_soot', 0.034 * s, 0.03 * s, (x, y - length * 0.45 * s, z), mats['soot'], parent, rot=rot,
                  verts=10, bevel=0.0),
            S.box(f'{prefix}_shield', (0.075 * s, length * 0.8 * s, 0.01 * s), (x, y, z + 0.038 * s), mats['steel'],
                  parent, bevel=0.002 * s)]


def grille(prefix, parent, loc, size, n, mats, s=1.0):
    """`n` slats across a vent `size` (w, d) wide, lying flat."""
    x, y, z = loc
    w, d = size
    return [S.box(f'{prefix}{i}', (w * s, 0.012 * s, 0.01 * s), (x, y - d * s / 2 + (i + 0.5) * d * s / n, z),
                  mats['black'], parent, bevel=0.0) for i in range(n)]


def hazard(prefix, parent, loc, size, n, mats, rot=(0.0, 0.0, 0.0)):
    """Hazard stripes: `n` alternating yellow and black bars across a band `size` (w, d, h), slanted."""
    x, y, z = loc
    w, d, h = size
    step = w / n
    return [S.box(f'{prefix}{i}', (step * 0.98, d, h), (x - w / 2 + (i + 0.5) * step, y, z),
                  mats['yellow'] if i % 2 == 0 else mats['black'], parent, bevel=0.0, rot=rot) for i in range(n)]


def streak(prefix, parent, loc, size, mat, rot=(0.0, 0.0, 0.0)):
    """A thin stain (oil, soot or mud) lying on a surface: `size` (w, l), almost no thickness."""
    w, l = size
    return [S.box(prefix, (w, l, 0.002), loc, mat, parent, bevel=0.0, rot=rot)]


def mud_flap(prefix, parent, loc, w, h, mats):
    """A rubber mud flap hanging from `loc`, caked with mud at its foot."""
    x, y, z = loc
    return [S.box(prefix, (w, 0.008, h), (x, y, z - h / 2), mats['rubber'], parent, bevel=0.0),
            S.box(f'{prefix}_mud', (w * 1.02, 0.01, h * 0.35), (x, y, z - h * 0.82), mats['mud'], parent, bevel=0.0)]
