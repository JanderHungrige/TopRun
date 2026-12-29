"""The Stewards' detail pass (doc 219): what wave 6's figures lacked at 96 px a cell, in the family's own look —
violet-black hull, pale trim, magenta glow. Each helper takes a parent joint and the figure's materials
(kit/lumen.materials: hull, trim, plate, glow, core) and returns its parts. The asset places them."""
import math

from kit import lumen as L
from kit import shapes as S


def inlay(prefix, parent, mat, radius, z, sweep=360.0, start=0.0, seg=24, r=0.006, tilt=(0.0, 0.0)):
    """A thin glowing line etched round a body at height `z`: an arc of `sweep` degrees."""
    n = max(2, int(seg * sweep / 360.0) + 1)
    pts = []
    for k in range(n):
        a = math.radians(start + sweep * k / (n - 1))
        pts.append((math.cos(a) * radius, math.sin(a) * radius, z + math.sin(a) * tilt[0] + math.cos(a) * tilt[1]))
    return S.pipe(prefix, pts, r, mat['glow'], parent)


def studs(prefix, parent, mat, pts, r=0.012, glow=False):
    return [S.sphere(f'{prefix}{k}', r, p, mat['glow' if glow else 'trim'], parent, seg=8) for k, p in enumerate(pts)]


def panels(prefix, parent, mat, pts, size=(0.06, 0.006, 0.04)):
    """Thin plates set into the hull: (x, y, z, yaw)."""
    return [S.box(f'{prefix}{k}', size, (x, y, z), mat['plate'], parent, rot=(0, 0, yaw), bevel=0.002)
            for k, (x, y, z, yaw) in enumerate(pts)]


def shards(prefix, parent, mat, n, radius, z, length=0.07, start=0.0):
    """Small blades hanging in the air round a figure, points out: the family's floating ornament."""
    parts = []
    for k in range(n):
        a = start + k * 2 * math.pi / n
        loc = (math.cos(a) * radius, math.sin(a) * radius, z)
        parts.append(L.blade(f'{prefix}{k}', length, 0.014, 0.007, loc, mat['trim'], parent,
                             rot=(0, math.radians(90), a)))
    return parts


def fins(prefix, parent, mat, pts, length=0.08):
    """Short trim fins standing off the hull: (x, y, z, yaw, lean degrees)."""
    return [L.blade(f'{prefix}{k}', length, 0.02, 0.008, (x, y, z), mat['trim'], parent,
                    rot=(0, math.radians(lean), yaw), base=0.7) for k, (x, y, z, yaw, lean) in enumerate(pts)]


def ring_of(n, radius, z, start=0.0):
    return [(math.cos(start + k * 2 * math.pi / n) * radius, math.sin(start + k * 2 * math.pi / n) * radius, z)
            for k in range(n)]
