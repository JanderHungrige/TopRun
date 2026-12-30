"""How a line runs through a cell it crosses from edge to edge (doc 238): a corner as a soft curve between the middles of
its two edges, so a stair of cells reads as one slanting line; a straight cell with a slight bow of its own. The game
draws the shadows along the same curves: keep the numbers equal to src/render/rts/line-bends.ts.

A `Bend` answers `at(s, off)`: the point `s` cells along the line (0 … length, straight on beyond) and `off` cells to its
left, with the heading there. y points north."""
import math

import numpy as np

EDGE = {1: (0.0, 1.0), 2: (1.0, 0.0), 4: (0.0, -1.0), 8: (-1.0, 0.0)}
ENDS = {5: (4, 1), 10: (8, 2), 3: (2, 1), 6: (4, 2), 12: (4, 8), 9: (8, 1)}
CONTROL = (0.16, 0.12, 0.19, 0.14)  # a corner's control point, by look: 0 cuts the corner round, 0.25 straight across
BOW = ((0.045, 0.0), (-0.045, 0.0), (0.0, 0.05), (0.03, -0.04))  # a straight cell's bow to one side and its S, by look
STEPS = 48


def _points(mask, look):
    a, b = (np.array(EDGE[e]) * 0.5 for e in ENDS[mask])
    u = np.linspace(0.0, 1.0, STEPS + 1)[:, None]
    if mask in (5, 10):
        d = (b - a) / np.linalg.norm(b - a)
        bow, wave = BOW[look % 4]
        k = np.sin(math.pi * u) ** 2 * (bow + wave * np.sin(2 * math.pi * u))
        return a + (b - a) * u + np.array((-d[1], d[0])) * k
    c = CONTROL[look % 4] * 2 * (a + b)
    return (1 - u) ** 2 * a + 2 * u * (1 - u) * c + u ** 2 * b


class Bend:
    def __init__(self, mask, look=0):
        self.mask = mask
        self.first, self.last = ENDS[mask]
        self.pts = _points(mask, look)
        self.cum = np.concatenate(([0.0], np.cumsum(np.linalg.norm(np.diff(self.pts, axis=0), axis=1))))
        self.length = float(self.cum[-1])

    def _centre(self, s):
        """The middle line's point and heading at s; beyond an edge it runs straight on into the neighbour."""
        if s < 0.0:
            d = EDGE[self.first]
            return self.pts[0] - np.array(d) * s, (-d[0], -d[1])
        if s > self.length:
            d = EDGE[self.last]
            return self.pts[-1] + np.array(d) * (s - self.length), d
        i = min(int(np.searchsorted(self.cum, s, side='right')) - 1, STEPS - 1)
        seg = self.pts[i + 1] - self.pts[i]
        n = float(np.linalg.norm(seg))
        return self.pts[i] + seg * ((s - self.cum[i]) / n), (seg[0] / n, seg[1] / n)

    def at(self, s, off=0.0):
        """(x, y, heading in radians) `s` along and `off` to the left."""
        p, d = self._centre(s)
        return float(p[0] - d[1] * off), float(p[1] + d[0] * off), math.atan2(d[1], d[0])

    def distance(self, x, y, reach=0.9):
        """How far (x, y) is from the middle line, run on to `reach` cells from the cell's middle."""
        ends = [np.array(EDGE[e]) * reach for e in (self.first, self.last)]
        pts = np.vstack((ends[0], self.pts, ends[1]))
        a, b, p = pts[:-1], pts[1:], np.array((x, y))
        ab = b - a
        t = np.clip(((p - a) * ab).sum(axis=1) / np.maximum((ab ** 2).sum(axis=1), 1e-12), 0.0, 1.0)
        return float(np.sqrt((((a + ab * t[:, None]) - p) ** 2).sum(axis=1).min()))

    def owns(self, end):
        """Whether this cell lays what sits on its first (0) or last (1) edge: the north and west ones."""
        return (self.last if end else self.first) in (1, 8)
