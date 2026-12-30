"""The desert under and behind the camp (doc 220): trodden sand with the vehicles' ruts and the crew's footprints, open
dunes with sharp crests behind it, all one mesh that grows coarser with distance. Metres; +Y leads into the picture."""
import bpy
import numpy as np

import mats
import noise2 as N

# Where the wheels went: (points, half the axle width, rut width, rut depth, bar spacing of the tread)
TRACKS = [
    ([(0.9, 2.0), (-0.3, 6.0), (-1.7, 10.0), (-3.4, 15.0), (-5.2, 21.0), (-4.6, 30.0), (-1.5, 42.0), (-3.0, 62.0), (-14.0, 95.0)], 0.78, 0.34, 0.075, 0.24),
    ([(-0.2, 2.0), (-1.1, 6.5), (-2.3, 11.0), (-3.0, 16.5), (-4.6, 22.0), (-5.8, 30.0), (-3.6, 44.0), (-5.5, 62.0), (-17.0, 95.0)], 0.78, 0.32, 0.05, 0.22),
    ([(-2.4, 9.6), (-0.6, 12.6), (3.0, 14.0), (6.6, 14.8), (10.5, 16.8)], 1.12, 0.52, 0.09, 0.2),
]
# Who walks where all day: (points, step length)
WALKS = [
    ([(-4.4, 8.6), (-1.6, 7.6), (0.8, 8.4), (1.8, 8.2)], 0.62),
    ([(-2.4, 6.4), (-3.6, 9.6), (-4.2, 12.6), (-5.4, 16.0)], 0.66),
    ([(1.6, 9.6), (1.0, 13.0), (0.4, 15.6)], 0.64),
    ([(-1.6, 8.6), (-0.4, 12.0), (-0.6, 16.0)], 0.68),
]


def curve(points, step=0.1):
    """A smooth line through the points (Catmull-Rom), sampled every `step` metres: (xy, along)."""
    p = np.array([points[0], *points, points[-1]], dtype=float)
    out = []
    for i in range(1, len(p) - 2):
        n = max(2, int(np.hypot(*(p[i + 1] - p[i])) / step))
        t = np.linspace(0, 1, n, endpoint=False)[:, None]
        a, b, c, d = p[i - 1], p[i], p[i + 1], p[i + 2]
        out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    xy = np.concatenate(out)
    return xy, np.concatenate([[0], np.cumsum(np.hypot(*np.diff(xy, axis=0).T))])


def _beside(x, y, points):
    """For each point: how far it lies to the side of the line (signed) and how far along it."""
    xy, along = curve(points)
    side, run = np.full(x.shape, 1e3), np.zeros(x.shape)
    near = (x > xy[:, 0].min() - 3) & (x < xy[:, 0].max() + 3) & (y > xy[:, 1].min() - 1) & (y < xy[:, 1].max() + 1)
    idx = np.flatnonzero(near)
    tan = np.gradient(xy, axis=0)
    tan /= np.hypot(*tan.T)[:, None]
    for k in range(0, len(idx), 20000):
        i = idx[k:k + 20000]
        dx, dy = x[i][:, None] - xy[:, 0], y[i][:, None] - xy[:, 1]
        j = np.argmin(dx * dx + dy * dy, axis=1)
        r = np.arange(len(i))
        side[i] = tan[j, 0] * dy[r, j] - tan[j, 1] * dx[r, j]
        run[i] = along[j]
    return side, run


def _ruts(x, y):
    """Depth and wear of the wheel tracks: a flat-bottomed rut with a low bank on both sides and the tread's bars."""
    z, worn = np.zeros(x.shape), np.zeros(x.shape)
    for points, half, width, depth, bar in TRACKS:
        side, run = _beside(x, y, points)
        off = np.abs(np.abs(side + 0.05 * N.fbm(run * 0.4, run * 0, 2, 5)) - half)
        inside = 1 - N.smooth(width * 0.36, width * 0.56, off)
        bank = np.exp(-((off - width * 0.72) / (width * 0.2)) ** 2)
        fade = 0.55 + 0.45 * N.value(run * 0.35, side * 0, 3)
        tread = 0.5 + 0.5 * np.sign(np.sin(run / bar * 2 * np.pi + np.sign(side) * off * 9))
        z += fade * (-depth * inside + depth * 0.55 * bank + inside * tread * 0.022)
        worn = np.maximum(worn, fade * inside * (0.62 + 0.38 * tread))
    return z, worn


def _steps(x, y):
    """Boot prints along the walks, left and right of the line, and the trodden band they make."""
    z, worn = np.zeros(x.shape), np.zeros(x.shape)
    rnd = np.random.default_rng(4)
    for points, stride in WALKS:
        side, _run = _beside(x, y, points)
        worn = np.maximum(worn, 0.35 * np.exp(-(side / 0.5) ** 2))
        xy, along = curve(points, 0.05)
        for lane in range(3):
            for k, d in enumerate(np.arange(rnd.uniform(0, 0.5), along[-1], stride)):
                j = min(len(xy) - 2, int(np.searchsorted(along, d)))
                t = xy[j + 1] - xy[j]
                t = t / np.hypot(*t)
                off = (0.13 if k % 2 else -0.13) + (lane - 1) * 0.3 + rnd.uniform(-0.05, 0.05)
                c = xy[j] + np.array([-t[1], t[0]]) * off
                near = np.flatnonzero((np.abs(x - c[0]) < 0.3) & (np.abs(y - c[1]) < 0.3))
                u = (x[near] - c[0]) * t[0] + (y[near] - c[1]) * t[1]
                v = -(x[near] - c[0]) * t[1] + (y[near] - c[1]) * t[0]
                e = (u / 0.17) ** 2 + (v / 0.075) ** 2
                z[near] += -0.04 * np.exp(-e ** 2) + 0.014 * np.exp(-((e - 1.7) / 0.6) ** 2)
                worn[near] = np.maximum(worn[near], 0.75 * np.exp(-e ** 2))
    return z, worn


def dunes(x, y):
    """Long dunes with a gentle windward side and a steep lee, higher the farther away; none in the camp."""
    d = np.hypot(x * 0.8, y)
    warp = 1.5 * N.fbm(x * 0.012, y * 0.009, 3, 21)
    out = 0.0
    for k, (fx, fy, amp) in enumerate(((0.006, 0.0215, 1.0), (-0.011, 0.034, 0.42))):
        phase = x * fx + y * fy + warp * (1 + 0.4 * k)
        s = phase - np.floor(phase)
        crest = np.where(s < 0.74, (s / 0.74) ** 1.6, 1 - N.smooth(0.74, 1.0, s))
        out = out + amp * crest * (0.45 + 0.75 * N.value(x * 0.011, y * 0.013, 31 + k))
    return out * N.smooth(40, 120, d) * (4.0 + 7.5 * N.smooth(80, 330, d))


def height(x, y):
    """The lie of the land without the marks on it: where to stand things."""
    x, y = np.asarray(x, dtype=float), np.asarray(y, dtype=float)
    soft = 0.09 * N.fbm(x * 0.22, y * 0.22, 3, 2) + 0.5 * N.smooth(14, 40, y) * N.fbm(x * 0.05, y * 0.05, 2, 8)
    return soft + dunes(x, y)


def _grid(cols, rows):
    """Rows that grow farther apart, columns that fan out with them, so every part of the picture is equally fine."""
    ys = 2.2 * (620 / 2.2) ** np.linspace(0, 1, rows)
    fan = np.linspace(-1, 1, cols)
    x = (fan[None, :] * (ys[:, None] * 0.86 + 1.5)).ravel()
    return x, np.repeat(ys, cols)


def build(cols=900, rows=1150):
    x, y = _grid(cols, rows)
    marks, worn = _ruts(x, y)
    feet, trodden = _steps(x, y)
    camp = 1 - N.smooth(24, 46, y)
    ripple = 0.012 * np.sin((y * 6.5 + x * 1.3 + 2.4 * N.fbm(x * 0.5, y * 0.5, 2, 12)) * 2) * (1 - 0.8 * camp)
    rough = 0.02 * N.fbm(x * 1.7, y * 1.7, 3, 40) * camp
    z = height(x, y) + marks + feet + ripple + rough
    i = (np.arange(rows - 1)[:, None] * cols + np.arange(cols - 1)[None, :]).ravel()
    faces = np.stack([i, i + 1, i + cols + 1, i + cols], axis=1)
    me = bpy.data.meshes.new('sand')
    me.from_pydata(np.stack([x, y, z], axis=1).tolist(), [], faces.tolist())
    for name, data in (('worn', np.maximum(worn, trodden)), ('camp', camp)):
        me.attributes.new(name, 'FLOAT', 'POINT').data.foreach_set('value', data.astype(np.float32))
    me.polygons.foreach_set('use_smooth', np.ones(len(faces), dtype=bool))
    obj = bpy.data.objects.new('sand', me)
    bpy.context.scene.collection.objects.link(obj)
    me.materials.append(mats.sand())
    return obj
