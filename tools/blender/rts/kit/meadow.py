"""Parts for the steppe's grasses (doc 266): single blades and stalks as ribbons that pale from foot to tip, and the seed
heads that tell the grasses apart — plumes, ears, panicles, spikes, umbels, thistle heads. All go into one flora.Plant, so
a clump of a thousand blades is one object. The wind comes from the west: everything leans a little to the east.

A face's 'rnd' runs along the blade (0 the olive foot, 1 the bleached tip); materials are steppe_mats.blade()."""
import math

from mathutils import Vector

from kit import flora as F

BLADE, HEAD, HERB, DARK = 0, 1, 2, 3
WIND = 0.22  # how far a blade's lean is pushed east


def foot(p, reach, wild=0.3, flat=0.86):
    """A point in a clump's ragged round: (angle, how far out 0 .. 1, the point)."""
    a, u = p.r.uniform(0, 2 * math.pi), math.sqrt(p.r.random())
    edge = 1 + wild * math.sin(2 * a + p.phase) * 0.6 + wild * math.sin(5 * a - 2 * p.phase) * 0.5
    return a, u, Vector((math.cos(a) * u * reach * edge, math.sin(a) * u * reach * edge * flat, -0.004))


def ribbon(p, pts, half, mat, lo, hi, shape=None, side=None, power=1.0):
    """A flat strip along `pts`, `half` wide on each side where `shape`(t) is 1, its tone from `lo` to `hi`."""
    n = len(pts) - 1
    if side is None:
        side = (pts[-1] - pts[0]).cross(Vector((p.r.uniform(-1, 1), p.r.uniform(-1, 1), 0.3)))
    side = side.normalized() if side.length > 1e-5 else Vector((1.0, 0.0, 0.0))
    rows = []
    for i, q in enumerate(pts):
        w = half * (shape(i / n) if shape else (1 - (i / n) ** 2.2))
        rows.append([p.vert(q)] if w < 1e-4 else [p.vert(q - side * w), p.vert(q + side * w)])
    for i, (a, b) in enumerate(zip(rows, rows[1:])):
        rv = min(1.0, max(0.0, lo + (hi - lo) * ((i + 0.5) / n) ** power))
        ring = [*a, *reversed(b)]
        if len(ring) > 2:
            p.face(ring, mat, rv)


def path(base, way, length, bend, steps=5):
    """A blade's or stalk's way: off along `way`, bent toward the ground and downwind by `bend` toward its tip."""
    q, d, out = Vector(base), Vector(way).normalized(), []
    flat = Vector((d.x + WIND, d.y, 0.0))
    pull = (flat.normalized() if flat.length > 1e-4 else Vector((1, 0, 0))) * 0.75 + Vector((0, 0, -0.85))
    seg = length / steps
    for k in range(steps + 1):
        out.append(q.copy())
        t = (k + 0.5) / steps
        q = q + (d + pull * (bend * t * t * 1.6)).normalized() * seg
    for i, q in enumerate(out):
        q.z = max(q.z, 0.004 + 0.002 * (i % 3)) if i else q.z
    return out


def way(p, a, u, spread):
    """The way a blade leaves the ground: upright in the clump's middle, outward at its rim, east with the wind."""
    s = spread * (0.25 + 0.75 * u)
    return Vector((math.cos(a) * s + WIND + p.r.gauss(0, 0.16), math.sin(a) * s + p.r.gauss(0, 0.16), 1.0))


def blades(p, n, reach, length, half=0.0058, spread=0.55, bend=0.7, lo=0.1, hi=0.86, vary=0.12, mat=BLADE, low=0.5, steps=5):
    """A stand of `n` blades; those at the rim are shorter (`low` of the length less)."""
    for _ in range(n):
        a, u, at = foot(p, reach)
        ln = length * p.r.uniform(0.55, 1.12) * (1 - low * u ** 3)
        k = p.r.gauss(0, vary)
        ribbon(p, path(at, way(p, a, u, spread), ln, bend * p.r.uniform(0.4, 1.4), steps), half * p.r.uniform(0.75, 1.3), mat, lo + k * 0.4, hi + k, power=0.75)


def stalks(p, n, reach, length, spread=0.35, bend=0.3, half=0.0042, tone=(0.12, 0.72), steps=6, mat=BLADE):
    """Seed stalks: thin and straighter than the blades; returns their paths, for the heads."""
    out = []
    for _ in range(n):
        a, u, at = foot(p, reach)
        pts = path(at, way(p, a, u, spread), length * p.r.uniform(0.8, 1.1) * (1 - 0.2 * u ** 3), bend * p.r.uniform(0.5, 1.5), steps)
        k = p.r.gauss(0, 0.07)
        ribbon(p, pts, half, mat, tone[0] + k, tone[1] + k, shape=lambda t: 1.0 - 0.35 * t)
        out.append(pts)
    return out


def _east(d, fall):
    """The way `d` goes on when the wind and its own weight take a head."""
    return (d.normalized() + Vector((0.55, 0.3 * d.y, -fall))).normalized()


def plume(p, pts, length, half, rv, strands=7, fall=0.55):
    """Feather grass: long silky awns streaming off downwind, pale and fine."""
    top, d = pts[-1], pts[-1] - pts[-2]
    for k in range(strands):
        e = _east(d, fall * p.r.uniform(0.3, 1.2)) + Vector((p.r.gauss(0, 0.1), p.r.gauss(0, 0.16), p.r.gauss(0, 0.12)))
        ln = length * p.r.uniform(0.65, 1.1)
        start = top - d.normalized() * 0.05 * k / strands
        ribbon(p, F.curve(start, start + e.normalized() * ln, (0, 0, 0.22 * ln), n=5), half * p.r.uniform(0.7, 1.2), HEAD, rv - 0.15, rv + 0.15,
               shape=lambda t: 0.25 + 0.75 * math.sin(math.pi * min(1, t * 0.8 + 0.12)))


def ear(p, pts, length, r0, rv, awns=9, awn=0.07, nod=0.8):
    """A cereal ear: a plump nodding spike with a brush of awns."""
    top, d = pts[-1], (pts[-1] - pts[-2]).normalized()
    line = [top]
    for k in range(5):
        d = (d + Vector((0.2, 0, -0.5)) * nod * 0.3).normalized()
        line.append(line[-1] + d * length / 5)
    F.tube(p, line, [r0 * w for w in (0.45, 1.0, 1.1, 1.0, 0.8, 0.25)], HEAD, rv, sides=5, wobble=0.22)
    for k in range(awns):
        q = line[1 + k % 5]
        side = Vector((p.r.uniform(-1, 1), p.r.uniform(-1, 1), p.r.uniform(-1, 1))) * 0.42
        ribbon(p, [q, q + (d + side).normalized() * awn * p.r.uniform(0.7, 1.2)], 0.0028, HEAD, rv + 0.1, rv + 0.25)


def panicle(p, pts, length, arms, rv, size=0.042, mat=HEAD, droop=0.5):
    """An open panicle: whorls of thin arms down the stalk's last `length`, a nodding spikelet on each."""
    full = sum((b - a).length for a, b in zip(pts, pts[1:]))
    for k in range(arms):
        t = 1 - length / full * (k / arms) ** 0.9
        q = F._along(pts, max(0.0, t))
        a, reach = p.r.uniform(0, 6.3), size * (0.7 + 1.9 * k / arms) * p.r.uniform(0.7, 1.2)
        e = q + Vector((math.cos(a) * reach + 0.3 * reach, math.sin(a) * reach, reach * p.r.uniform(0.0, 0.6)))
        ribbon(p, [q, e], 0.0022, mat, rv - 0.2, rv)
        F.leaf(p, e, (math.cos(a) * 0.5 + 0.3, math.sin(a) * 0.5, -droop), F.UP, size * p.r.uniform(0.8, 1.2), size * 0.23, mat, min(1, rv + p.r.gauss(0, 0.1)),
               droop=0.1, segs=2)


def spike(p, pts, length, r0, rv, mat=HEAD):
    """A dense round spike like a bottle brush (foxtail, sedge, plantain)."""
    top, d = pts[-1], (pts[-1] - pts[-2]).normalized()
    line = [top - d * length * 0.15 + d * length * k / 4 for k in range(5)]
    F.tube(p, line, [r0 * w for w in (0.6, 1.0, 1.05, 0.85, 0.3)], mat, rv, sides=6, wobble=0.25)


def tuft_head(p, pts, length, r0, n, rv, mat=HEAD):
    """A reed's plume: a heavy tuft of short hairs hanging over downwind."""
    top, d = pts[-1], (pts[-1] - pts[-2]).normalized()
    for _ in range(n):
        t = p.r.random()
        q = top - d * length * (1 - t) * 0.75 + Vector((0.35, 0, -0.1)) * length * t * t * 0.6
        a, w = p.r.uniform(0, 6.3), r0 * (1.1 - 0.7 * t)
        way_ = Vector((math.cos(a) * 0.7 + 0.65, math.sin(a) * 0.7, 0.35 - 0.75 * t))
        F.leaf(p, q + Vector((math.cos(a), math.sin(a), 0)) * w * 0.4, way_, F.UP, w * p.r.uniform(1.6, 3.0), w * 0.2, mat, min(1, max(0, rv + p.r.gauss(0, 0.16))),
               droop=0.5, segs=2, shape=F.lance)


def umbel(p, top, d, size, rays, rv, cup=0.4, mat=DARK):
    """A dry umbel: rays from one point, each with a knot of seeds, curled up like a bird's nest by `cup`."""
    for k in range(rays):
        a, w = k * 2.4, size * math.sqrt((k + 0.5) / rays)
        e = top + Vector((math.cos(a) * w, math.sin(a) * w, size * (0.45 + cup * (w / size) ** 2))) + d * 0.01
        ribbon(p, F.curve(top, e, (0, 0, -0.12 * size), n=2), 0.0035, mat, rv, rv)
        F.blob(p, e, (size * 0.17, size * 0.17, size * 0.11), mat, min(1, max(0, rv + p.r.gauss(0.05, 0.18))), subdiv=1, rough=0.3)


def thistle_head(p, top, d, r0, rv, down=False):
    """A dry thistle head: a bristling knob, some burst open into pale down."""
    d = d.normalized()
    F.blob(p, top + d * r0 * 0.6, (r0, r0, r0 * 0.95), DARK, rv, subdiv=2, rough=0.14)
    for k in range(26):
        a, z = k * 2.4, 1 - 1.5 * (k + 0.5) / 26
        n = Vector((math.cos(a) * math.sqrt(1 - z * z), math.sin(a) * math.sqrt(1 - z * z), z))
        F.leaf(p, top + d * r0 * 0.6 + n * r0 * 0.8, n + d * 0.3, F.UP, r0 * 0.95, r0 * 0.13, DARK, min(1, rv + 0.35), droop=0, segs=1, shape=lambda t: 1 - t)
    if down:
        for k in range(24):
            a = k * 2.4
            F.leaf(p, top + d * r0 * 1.2, d + Vector((math.cos(a), math.sin(a), 0.1)) * 0.55, F.UP, r0 * 1.7, r0 * 0.16, HEAD, p.r.uniform(0.8, 1.0), droop=0,
                   segs=1, shape=lambda t: 0.5 + 0.5 * t)
