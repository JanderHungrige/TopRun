"""The Swarm's detail pass (doc 219): what wave 5's creatures lacked at 96 px a cell, in the family's own look —
oxblood chitin, bone, wine flesh and acid green-yellow glow. Each helper takes the creature's parent joint and its
materials (kit/organic.materials: shell, limb, flesh, glow, bone) and returns its parts. The asset places them."""
import math

from kit import creature as C
from kit import materials as M
from kit import shapes as S


def scutes(prefix, parent, mat, pts, size=0.05, flat=0.35):
    """Small overlapping chitin plates, each a squashed shell turned to lie along the body (`pts`: (x, y, z, yaw))."""
    return [C.shell(f'{prefix}{k}', size, (x, y, z), mat['shell'], parent, scale=(1.0, 1.3, flat), rot=(0.25, 0, yaw),
                    bumps=0.006, seg=10) for k, (x, y, z, yaw) in enumerate(pts)]


def veins(prefix, parent, mat, paths, r=0.009):
    """Thin glowing veins under the skin: each path a list of points."""
    return [S.pipe(f'{prefix}{k}', pts, r, mat['glow'], parent) for k, pts in enumerate(paths)]


def pores(prefix, parent, mat, pts, r=0.018):
    """Breathing pores: a dark rim with a glowing pit."""
    pit = M.plain('hive_pit', (0.03, 0.005, 0.008), rough=0.9)
    parts = []
    for k, p in enumerate(pts):
        parts.append(S.sphere(f'{prefix}{k}', r, p, pit, parent, scale=(1.0, 1.0, 0.4), seg=8))
        parts.append(S.sphere(f'{prefix}{k}_glow', r * 0.45, (p[0], p[1], p[2] + r * 0.2), mat['glow'], parent, seg=6))
    return parts


def barbs(prefix, parent, mat, start, step, n, length=0.05, lean=(0.0, -0.5, 1.0)):
    """A row of small bone barbs from `start`, `step` apart, leaning along `lean`."""
    parts = []
    for k in range(n):
        x, y, z = (s + d * k for s, d in zip(start, step))
        tip = (x + lean[0] * length, y + lean[1] * length, z + lean[2] * length)
        parts.append(C.cone(f'{prefix}{k}', (x, y, z), tip, 0.01, 0.0015, mat['bone'], parent, verts=5))
    return parts


def scars(prefix, parent, mat, pts, length=0.06):
    """Old pale scratches across the shell: (x, y, z, yaw)."""
    return [S.box(f'{prefix}{k}', (length, 0.006, 0.006), (x, y, z), mat['bone'], parent, rot=(0, 0, yaw), bevel=0.0)
            for k, (x, y, z, yaw) in enumerate(pts)]


def drool(prefix, parent, mat, loc, n=2, length=0.05):
    """Acid hanging from a mouth or a spout: thin glowing strands, each starting at `loc` (on the lip) so none floats,
    the later ones shorter and set to the side."""
    x, y, z = loc
    parts = []
    for k in range(n):
        dx = (k - (n - 1) / 2) * 0.02
        half = length * (1.0 - 0.35 * k) / 2
        parts.append(S.sphere(f'{prefix}{k}', 0.008, (x + dx, y, z - half), mat['glow'], parent,
                              scale=(1.0, 1.0, half / 0.008), seg=6))
    return parts


def ring_of(n, radius, z, start=0.0):
    """`n` points round a ring (for pores and barbs)."""
    return [(math.cos(start + k * 2 * math.pi / n) * radius, math.sin(start + k * 2 * math.pi / n) * radius, z)
            for k in range(n)]
