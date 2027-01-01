"""One shell's burst as numbers (doc 277): where every grain, clod and puff of dust is at a time. Nothing here knows
Blender. Cells and seconds. Every path is written down (linear drag), so a frame needs no frame before it.

SIZE holds the calibres (src/data/rts/calibres.ts knows the same ones): height, the cells the tallest finger reaches;
cone, how wide it opens; fire, the seconds the flash burns; DEEP the crater's radius."""
import math

import numpy as np

G = 13.0
FPS = 18
SIZE = {
    'grenade': dict(height=0.95, jets=8, cone=31, grains=16000, clods=16, radius=0.07, size=0.42, smoke=0.8),
    'tank': dict(height=1.75, jets=9, cone=25, grains=28000, clods=30, radius=0.13, size=0.6),
    'mine': dict(height=2.7, jets=8, cone=10, grains=42000, clods=40, radius=0.15, size=0.72, skirt=0.22, smoke=1.3),
    'mortar': dict(height=2.35, jets=17, cone=36, grains=52000, clods=60, radius=0.2, size=0.78),
    'gun155': dict(height=5.0, jets=17, cone=20, grains=120000, clods=130, radius=0.36, size=1.2),
    'charge': dict(height=6.4, jets=21, cone=26, grains=160000, clods=190, radius=0.55, size=1.6, fire=0.42, smoke=1.4),
}
DEEP = {'grenade': 0.17, 'tank': 0.27, 'mine': 0.36, 'mortar': 0.42, 'gun155': 0.78, 'charge': 1.15}
# The three looks of every calibre: seed, then how much higher, wider and how far leaned over it is than the plain one.
VARIANTS = [(3, 1.0, 1.0, 0.0), (8, 0.9, 1.22, 0.10), (21, 1.06, 0.9, -0.14)]


def variant(size, i, **more):
    """The burst of a calibre's look `i`."""
    seed, high, wide, lean = VARIANTS[i]
    s = {**SIZE[size], **more}
    return Burst(seed, **{**s, 'height': s['height'] * high, 'cone': s['cone'] * wide, 'lean': lean})


def reach(size):
    """How far a calibre's clods fly at most, in cells."""
    return 0.74 * SIZE[size]['height'] + 3 * SIZE[size]['radius']


def frame_of(size):
    """The picture of a burst in cells: width, height, how far its middle lies east of the foot, the foot's height in it."""
    high, s = SIZE[size]['height'] * 1.06, SIZE[size]['size']
    far = reach(size)
    left, right = far + 0.15, max(far + 0.4, 1.12 * high + 0.6 * s + 0.15)
    top, low = 0.82 * high + 0.35 * s + 0.1, 0.66 * far + 0.2
    return left + right, top + low, (right - left) / 2, low


def length(size):
    """Frames until the last dust is gone."""
    return math.ceil((2 * SIZE[size]['height'] / G) ** 0.5 * 2 * 1.5 * FPS + 4)


def shown(size):
    """The frames drawn: every one while the earth goes up, two of three while it falls, one of three once only dust is left."""
    air = (2 * SIZE[size]['height'] / G) ** 0.5 * 2 * FPS
    top, still = 0.45 * air, math.ceil(0.95 * air)
    return [f for f in range(length(size)) if f < top or (f < still and f % 3 != 2) or (f >= still and (f - still) % 3 == 0)]


def path(p0, v, k, t):
    """The place after t seconds of a thing thrown from p0 with v, slowed by k."""
    t = np.maximum(t, 0)[:, None]
    k = k[:, None]
    e = (1 - np.exp(-k * t)) / k
    out = p0 + v * e
    out[:, 2] -= (G / k * (t - e))[:, 0]
    return out


def speed_for(height, k):
    """The speed straight up that reaches a height against the drag k."""
    lo, hi = np.zeros_like(height), np.full_like(height, 90.0)
    for _ in range(34):
        v = (lo + hi) / 2
        top = v / k - G / k ** 2 * np.log1p(k * v / G)
        lo, hi = np.where(top < height, v, lo), np.where(top < height, hi, v)
    return v


class Burst:
    """jets: how many fingers; cone: half the opening in degrees; height: the tallest finger's reach; skirt: how much is
    thrown low and wide; clods: how many lumps; surface: the share of the ground's own skin (snow, sand) in it."""

    def __init__(self, seed, height=4.0, jets=15, cone=26.0, grains=26000, clods=90, skirt=0.3, surface=0.35, radius=0.34, size=1.0, fire=0.17,
                 smoke=1.0, lean=0.0):
        self.r = r = np.random.default_rng(seed)
        self.height, self.radius, self.size, self.fire, self.smoke = height, radius, size, fire, smoke
        self._jets(r, jets, cone, grains, skirt, surface)
        self._clods(r, clods, cone)
        self._dust(r, cone)
        for v in (self.v, self.cv, self.dv):
            v[:, 0] += lean * v[:, 2]
        self._hold(r)

    def _dirs(self, r, n, cone):
        """The fingers' tilts, spread evenly from upright to the cone's edge, and their turns (the golden angle)."""
        a = (np.arange(n) + r.uniform(0.0, 0.8, n)) / n * cone * 1.25
        a[0] = r.uniform(0, 2.5)
        return np.radians(a), np.arange(n) * 2.39996 + r.uniform(0, 1.0, n)

    def _jets(self, r, jets, cone, n, skirt, surface):
        tilt, turn = self._dirs(r, jets, cone)
        reach = self.height * np.exp(-(np.degrees(tilt) / (cone * 1.05)) ** 2) * r.uniform(0.6, 1.0, jets)
        reach[0] = self.height
        weight = reach ** 0.9 * r.uniform(0.6, 1.3, jets)
        self.fingers = tilt, turn, reach, weight / weight.sum()
        j = r.choice(jets, n, p=weight / weight.sum())
        low = r.random(n) < skirt
        f = r.beta(1.35, 1.0, n)
        spread = np.radians(0.3 + 13.0 * (1 - f) ** 1.7) * r.normal(0, 1, n)
        k = np.where(low, r.uniform(2.2, 4.4, n), r.uniform(0.9, 2.6, n))
        t_ = np.where(low, np.radians(r.uniform(5, 42, n)), tilt[j] + spread)
        a_ = np.where(low, r.uniform(0, 2 * np.pi, n), turn[j] + np.radians(1.5 + 9 * (1 - f)) * r.normal(0, 1, n))
        h = np.where(low, self.height * (0.03 + 0.30 * r.random(n) ** 1.7), reach[j] * f)
        v = speed_for(h, k) / np.maximum(np.cos(t_), 0.34)
        self.v = np.stack([np.sin(t_) * np.cos(a_) * v, np.sin(t_) * np.sin(a_) * v, np.cos(t_) * v], 1)
        q = np.sqrt(r.random(n)) * self.radius * np.where(low, 1.0, 0.12 + 0.88 * (1 - f) ** 1.3)
        self.p = np.stack([np.cos(a_) * q, np.sin(a_) * q, np.zeros(n)], 1)
        self.k = k
        self.start = r.uniform(0, 0.05, n) + np.where(low, 0, 0.04 * (1 - f))
        self.rad = (0.0045 + 0.016 * r.random(n) ** 4) * self.size
        self.low = low
        self.far = f
        self.skin = (r.random(n) < np.where(low, min(1, surface * 2.4), surface * (0.08 + 0.9 * (1 - f) ** 2))).astype(float)
        self.tone = r.random(n)

    def _clods(self, r, n, cone):
        tilt = np.radians(np.abs(r.normal(0, cone * 1.15, n)).clip(0, 66))
        turn = r.uniform(0, 2 * np.pi, n)
        k = r.uniform(0.25, 0.7, n)
        h = self.height * r.uniform(0.12, 0.92, n) * np.exp(-(tilt / np.radians(cone * 2.2)) ** 2)
        v = speed_for(h, k) / np.cos(tilt)
        self.cv = np.stack([np.sin(tilt) * np.cos(turn) * v, np.sin(tilt) * np.sin(turn) * v, np.cos(tilt) * v], 1)
        self.cp = np.stack([np.cos(turn), np.sin(turn), np.zeros(n)], 1) * (r.random(n) * self.radius * 0.8)[:, None]
        self.ck = k
        self.cr = (0.028 + 0.075 * r.random(n) ** 2.4) * self.size
        self.cspin = r.normal(0, 9, (n, 3))
        self.cskin = r.random(n)
        self.cland = self._landing(self.cp, self.cv, k)

    def _hold(self, r):
        """No clod flies farther than the burst is big."""
        far = np.hypot(*path(self.cp, self.cv, self.ck, self.cland)[:, :2].T)
        most = (0.7 * self.height + 3 * self.radius) * r.uniform(0.55, 1.0, len(far))
        self.cv[:, :2] *= np.minimum(1, most / np.maximum(far, 1e-6))[:, None]

    def _landing(self, p, v, k):
        lo, hi = np.full(len(k), 0.05), np.full(len(k), 6.0)
        for _ in range(40):
            t = (lo + hi) / 2
            up = path(p, v, k, t)[:, 2] > 0
            lo, hi = np.where(up, t, lo), np.where(up, hi, t)
        return lo

    def _dust(self, r, cone, n=300, m=150):
        """A plume that hangs where each finger threw its earth, uneven at its top, and a skirt that runs along the ground,
        thin at its edge."""
        tilt, turn, reach, share = self.fingers
        j = r.choice(len(share), n, p=share)
        lean, way = tilt[j] * 0.75 + np.radians(r.normal(0, cone * 0.16 + 2, n)), turn[j] + r.normal(0, 0.35, n)
        f = r.beta(1.0, 1.25, n)
        k = r.uniform(3.0, 4.6, n)
        v = reach[j] * 0.9 * f * k
        self.dv = np.stack([np.sin(lean) * np.cos(way) * v, np.sin(lean) * np.sin(way) * v, np.cos(lean) * v], 1)
        self.dk, self.df = k, f
        self.dr = r.uniform(0.09, 0.28, n) * (1.3 - 0.75 * f) * self.size
        a, far = r.uniform(0, 2 * np.pi, m), r.beta(1.2, 2.0, m)
        s = self.radius * (3.0 + 8.5 * far) * 1.7
        self.sv = np.stack([np.cos(a) * s, np.sin(a) * s, r.uniform(0.3, 2.2, m) * (1.15 - far) * self.size], 1)
        self.sr = r.uniform(0.07, 0.20, m) * (1.15 - 0.8 * far) * self.size

    def grains(self, t):
        q = path(self.p, self.v, self.k, t - self.start)
        on = (q[:, 2] > -0.02) & (t > self.start)
        return q[on], self.rad[on], self.skin[on], self.tone[on]

    def mist(self, t, low=False, n=2600):
        """The fine earth that goes up with the grains and makes the fingers feathery; `low`: the skin thrown wide."""
        i = np.flatnonzero(self.low == low)[:n]
        q = path(self.p[i], self.v[i], self.k[i] * (1.5 if low else 1.06), t - self.start[i])
        thin = (0.022 + 0.04 * self.tone[i]) if low else (0.03 + 0.07 * self.tone[i]) * (1.3 - 1.0 * self.far[i])
        on = q[:, 2] > -0.05
        return q[on], (thin * self.size * (0.75 + (1.5 if low else 1.25) * (1 - np.exp(-1.7 * t))))[on]

    def clods(self, t):
        s = np.minimum(t, self.cland)
        q = path(self.cp, self.cv, self.ck, s)
        q[:, 2] = np.maximum(q[:, 2], self.cr * 0.3)
        return q, self.cspin * s[:, None], self.cr

    def column(self, t):
        e = (1 - np.exp(-self.dk * t)) / self.dk
        q = self.dv * e[:, None]
        q[:, 2] = np.maximum(q[:, 2] - 0.32 * t ** 2 * self.height / 4, 0.02)
        q[:, 0] += (0.10 + 0.34 * self.df) * t ** 1.6
        return q, self.dr * (0.45 + 1.5 * (1 - np.exp(-2.2 * t)))

    def skirt(self, t):
        e = (1 - np.exp(-3.6 * t)) / 3.6
        q = self.sv * e
        q[:, 2] = np.maximum(q[:, 2], 0.04)
        q[:, 0] += 0.2 * t ** 1.6
        return q, self.sr * (0.5 + 1.9 * (1 - np.exp(-2.4 * t)))
