"""Fields over a map's sample grid (doc 241), pure numpy: noise, blocks (a random cell pattern), smooth outlines and exact
distances from them. A field is an array of (n x S + 1) square samples, S a cell."""
import math

import numpy as np


def sample_grid(n, s):
    g = np.arange(n * s + 1) / s
    return np.meshgrid(g, g)


def _span(gx, gy):
    """How many cells the map itself has: a grid with a rim (doc 254) runs as far below 0 as beyond the map, and its
    patterns are the map's own, repeated outside."""
    return max(gx.max() + gx.min(), gy.max() + gy.min())


def _lattice(gx, gy, scale, seed):
    rnd = np.random.default_rng(seed)
    w = int(math.ceil(_span(gx, gy) * scale)) + 3
    return rnd.uniform(-1, 1, (w, w))


def value_noise(gx, gy, scale, seed):
    """Smooth value noise in [-1, 1]."""
    lat = _lattice(gx, gy, scale, seed)
    w = lat.shape[0]
    x, y = gx * scale, gy * scale
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = x - x0, y - y0
    sx, sy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    y1, x1, y0, x0 = (y0 + 1) % w, (x0 + 1) % w, y0 % w, x0 % w
    a, b, c, d = lat[y0, x0], lat[y0, x1], lat[y1, x0], lat[y1, x1]
    return (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy


def noise(gx, gy, scales, seed):
    out, amp = np.zeros_like(gx), 1.0
    for k, sc in enumerate(scales):
        out += amp * value_noise(gx, gy, sc, seed + k)
        amp *= 0.5
    return out / (2.0 - amp * 2)


def blocks(gx, gy, size, seed, jitter=0.9):
    """A cracked pattern of blocks about `size` cells across: each sample's block value (0 .. 1), a second value, how far
    it is from the block's edge (0 at the crack), in cells, and its height on the block's own tilted face (about -0.5 ..
    0.5)."""
    rnd = np.random.default_rng(seed)
    w = int(math.ceil(_span(gx, gy) / size)) + 4
    px = rnd.uniform(0.5 - jitter / 2, 0.5 + jitter / 2, (w, w))
    py = rnd.uniform(0.5 - jitter / 2, 0.5 + jitter / 2, (w, w))
    val, val2 = rnd.random((w, w)), rnd.random((w, w))
    ta, tk = rnd.uniform(0, 2 * math.pi, (w, w)), rnd.uniform(0.2, 1.0, (w, w))
    x, y = gx / size + 1, gy / size + 1
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    d1 = np.full(gx.shape, np.inf)
    d2 = np.full(gx.shape, np.inf)
    v, v2, tilt = np.zeros(gx.shape), np.zeros(gx.shape), np.zeros(gx.shape)
    for oy in (-1, 0, 1):
        for ox in (-1, 0, 1):
            cx, cy = (x0 + ox) % w, (y0 + oy) % w
            tx, ty = x0 + ox + px[cy, cx] - x, y0 + oy + py[cy, cx] - y
            d = np.hypot(tx, ty)
            near = d < d1
            d2 = np.where(near, d1, np.minimum(d2, d))
            v = np.where(near, val[cy, cx], v)
            v2 = np.where(near, val2[cy, cx], v2)
            lean = tx * np.cos(ta[cy, cx]) + ty * np.sin(ta[cy, cx])
            tilt = np.where(near, lean * tk[cy, cx], tilt)
            d1 = np.where(near, d, d1)
    return v, v2, (d2 - d1) * 0.5 * size, tilt


def stones(gx, gy, size, seed, share=0.6):
    """A litter of stones about `size` cells apart: each sample's height as a share of its stone's radius (0 between
    stones) and the stone's own value. `share` of the pattern's cells hold one."""
    rnd = np.random.default_rng(seed)
    w = int(math.ceil(_span(gx, gy) / size)) + 4
    px, py = rnd.uniform(0.2, 0.8, (w, w)), rnd.uniform(0.2, 0.8, (w, w))
    r = rnd.uniform(0.22, 0.5, (w, w)) * (rnd.random((w, w)) < share)
    val, sq = rnd.random((w, w)), rnd.uniform(0.7, 1.35, (w, w))
    x, y = gx / size + 1, gy / size + 1
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    best, v = np.zeros(gx.shape), np.zeros(gx.shape)
    for oy in (-1, 0, 1):
        for ox in (-1, 0, 1):
            cx, cy = (x0 + ox) % w, (y0 + oy) % w
            rr = r[cy, cx]
            d = np.hypot((x0 + ox + px[cy, cx] - x) * sq[cy, cx], y0 + oy + py[cy, cx] - y)
            h = np.sqrt(np.clip(1 - (d / np.maximum(rr, 1e-6)) ** 2, 0, 1)) * rr * size
            up = h > best
            best, v = np.where(up, h, best), np.where(up, val[cy, cx], v)
    return best, v


def _blur1(a, k, axis):
    r = len(k) // 2
    pad = [(0, 0), (0, 0)]
    pad[axis] = (r, r)
    p = np.pad(a, pad, mode='edge')
    out = np.zeros_like(a)
    for i, w in enumerate(k):
        out += w * (p[i:i + a.shape[0], :] if axis == 0 else p[:, i:i + a.shape[1]])
    return out


def blur(a, sigma):
    """A Gaussian blur, `sigma` in samples; the map runs on beyond its border."""
    r = max(1, int(sigma * 3))
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2)
    k /= k.sum()
    return _blur1(_blur1(a, k, 0), k, 1)


def spread(cells, gx, gy):
    """A per-cell array at the samples."""
    n = cells.shape[0]
    return cells[np.clip(np.floor(gy).astype(int), 0, n - 1), np.clip(np.floor(gx).astype(int), 0, n - 1)]


def _near(inside, s, reach):
    """Each sample's distance in cells to the nearest sample that is `inside`, up to `reach` cells."""
    r = int(reach * s)
    big = 1e6
    f = np.where(inside, 0.0, big)
    for axis in (0, 1):
        pad = [(0, 0), (0, 0)]
        pad[axis] = (r, r)
        p = np.pad(f, pad, mode='constant', constant_values=big)
        out = np.full_like(f, big)
        for i in range(2 * r + 1):
            part = p[i:i + f.shape[0], :] if axis == 0 else p[:, i:i + f.shape[1]]
            np.minimum(out, part + (i - r) ** 2, out=out)
        f = out
    return np.minimum(np.sqrt(f) / s, reach)


def outline(cells, gx, gy, s, soft=0.65, reach=3.0):
    """The signed distance in cells from a cell mask's smooth outline (its stairs blurred over `soft` cells): positive
    inside, within +-`reach`."""
    m = blur(spread(cells.astype(float), gx, gy), soft * s) > 0.5
    return blur(np.where(m, _near(~m, s, reach), -_near(m, s, reach)), 0.08 * s)


def step(a, lo, hi):
    """Smoothstep of `a` from lo (0) to hi (1)."""
    t = np.clip((a - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def runs(inside, s, axis):
    """For each inside sample: how far, in cells, its run along `axis` goes back to its start and on to its end (a run at
    the map's border goes on beyond it)."""
    m = inside if axis == 0 else inside.T
    n = m.shape[0]
    back, on = np.zeros(m.shape), np.zeros(m.shape)
    back[0], on[n - 1] = np.where(m[0], 99 * s, 0), np.where(m[n - 1], 99 * s, 0)
    for i in range(1, n):
        back[i] = np.where(m[i], back[i - 1] + 1, 0)
    for i in range(n - 2, -1, -1):
        on[i] = np.where(m[i], on[i + 1] + 1, 0)
    back, on = back / s, on / s
    return (back, on) if axis == 0 else (back.T, on.T)
