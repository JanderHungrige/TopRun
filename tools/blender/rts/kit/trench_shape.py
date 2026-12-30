"""The trench's channel through a cell (docs 181, 238). `shape_of(mask, look)` gives a Cross (none, one, three or four arms
from the middle) or a Channel along a Bend (the cell is crossed from edge to edge). Both answer the same questions:
`inside` (is this ground dug away), `runs` (the pieces of wall as (a, b, normal into the channel)), `rims` (the lines
sacks and spoil lie on) and `boards` (the duckboards' stretches)."""
import math

from kit.bends import ENDS, Bend

HALF_W = 0.16
REACH = 0.9
DIRS = {1: (0, 1), 2: (1, 0), 4: (0, -1), 8: (-1, 0)}
PITCH = 0.2


class Rim:
    """A line along one wall: `at(t, off)` is (x, y, heading) `off` cells out from the channel; `lo` … `hi` its length."""

    def __init__(self, lo, hi, at, out, spots):
        self.lo, self.hi, self.at, self.out, self.spots = lo, hi, at, out, spots


class Cross:
    def __init__(self, mask):
        self.mask = mask

    def inside(self, x, y, reach=REACH):
        if abs(x) <= HALF_W and abs(y) <= HALF_W:
            return True
        for bit, (dx, dy) in DIRS.items():
            if self.mask & bit:
                along, across = x * dx + y * dy, abs(x * dy - y * dx)
                if 0 <= along <= reach and across <= HALF_W:
                    return True
        return False

    def lines(self):
        """The walls as whole straight lines: on each of the four wall lines, the part beside the centre square (there
        when that side has no arm) and the parts along the arms (there when they are)."""
        mask, out = self.mask, []
        table = ((True, HALF_W, -1, (4, 2, 1)), (True, -HALF_W, 1, (4, 8, 1)),
                 (False, HALF_W, -1, (8, 1, 2)), (False, -HALF_W, 1, (8, 4, 2)))
        for along_y, val, sign, (low, side, high) in table:
            segs = [(-REACH, -HALF_W, bool(mask & low)), (-HALF_W, HALF_W, not mask & side),
                    (HALF_W, REACH, bool(mask & high)), (0.0, 0.0, False)]
            cur = None
            for lo, hi, on in segs:
                if on:
                    cur = (cur[0], hi) if cur else (lo, hi)
                elif cur:
                    pt = (lambda t, v=val: (v, t)) if along_y else (lambda t, v=val: (t, v))
                    out.append((pt(cur[0]), pt(cur[1]), (sign, 0) if along_y else (0, sign)))
                    cur = None
        return out

    def runs(self):
        """The lines cut at the cell's edge and the centre square's, so each piece can have a revetment of its own."""
        out = []
        for (ax, ay), (bx, by), n in self.lines():
            along_y = ax == bx
            lo, hi = (ay, by) if along_y else (ax, bx)
            cuts = sorted({lo, hi} | {c for c in (-0.5, -HALF_W, HALF_W, 0.5) if lo < c < hi})
            pt = (lambda t: (ax, t)) if along_y else (lambda t: (t, ay))
            out += [(pt(p), pt(q), n) for p, q in zip(cuts, cuts[1:])]
        return out

    def rims(self):
        out = []
        for (ax, ay), (bx, by), n in self.lines():
            along_y = ax == bx
            lo, hi = (min(ay, by), max(ay, by)) if along_y else (min(ax, bx), max(ax, bx))
            at = (lambda t, off, x=ax, n=n: (x - n[0] * off, t, math.pi / 2)) if along_y else (lambda t, off, y=ay, n=n: (t, y - n[1] * off, 0.0))

            def spots(c, lo=lo, hi=hi):
                ts = [k * PITCH + (PITCH / 2 if c else 0.0) for k in range(-2, 3)]
                return [t for t in ts if lo - 0.08 <= t <= hi + 0.08 and abs(t) <= 0.5]
            out.append(Rim(lo, hi, at, lambda t, n=n: (-n[0], -n[1]), spots))
        return out

    def boards(self):
        ns = self.mask & 5
        out = []
        for bit, (dx, dy) in DIRS.items():
            if self.mask & bit:
                start = 0.11 if dx and ns else 0.0
                out.append(((dx * start, dy * start), (dx * REACH, dy * REACH)))
        return out or [((-0.12, 0.0), (0.12, 0.0))]


class Channel:
    """Along a bend: both walls follow it, cut into short straight pieces."""

    def __init__(self, mask, look):
        self.mask, self.bend = mask, Bend(mask, look)
        self.beyond = REACH - 0.5

    def inside(self, x, y, reach=REACH):
        return self.bend.distance(x, y, reach) <= HALF_W

    def _steps(self, side, off, lo, hi, want):
        """Points along the bend, `off` to its `side`, about `want` cells apart as measured there."""
        n0 = 60
        fine = [lo + (hi - lo) * i / n0 for i in range(n0 + 1)]
        pts = [self.bend.at(s, side * off)[:2] for s in fine]
        cum = [0.0]
        for p, q in zip(pts, pts[1:]):
            cum.append(cum[-1] + math.dist(p, q))
        n = max(1, round(cum[-1] / want))
        out, j = [], 0
        for i in range(n + 1):
            d = cum[-1] * i / n
            while j < n0 and cum[j + 1] < d - 1e-9:
                j += 1
            j = min(j, n0 - 1)
            out.append(fine[j] + (fine[j + 1] - fine[j]) * (d - cum[j]) / max(1e-9, cum[j + 1] - cum[j]))
        return out

    def runs(self):
        out = []
        length = self.bend.length
        for side in (-1, 1):
            for lo, hi in ((-self.beyond, 0.0), (0.0, length), (length, length + self.beyond)):
                eps = 1e-4  # an edge's heading belongs to the part it bounds
                stops = self._steps(side, HALF_W, lo + (eps if lo == length else 0), hi - (eps if hi == 0.0 else 0), PITCH)
                pts = [self.bend.at(s, side * HALF_W)[:2] for s in stops]
                for a, b in zip(pts, pts[1:]):
                    d = math.dist(a, b)
                    if d > 1e-3:
                        out.append((a, b, (side * (b[1] - a[1]) / d, -side * (b[0] - a[0]) / d)))
        return out

    def rims(self):
        out = []
        for side in (-1, 1):
            def at(t, off, side=side):
                return self.bend.at(t, side * (HALF_W + off))

            def outward(t, side=side):
                h = self.bend.at(t)[2]
                return -math.sin(h) * side, math.cos(h) * side

            def spots(c, side=side):
                stops = self._steps(side, HALF_W + 0.075, 0.0, self.bend.length, PITCH)
                if c == 0:
                    return [(a + b) / 2 for a, b in zip(stops, stops[1:])]
                return [s for i, s in enumerate(stops) if (i or self._ne(0)) and (i < len(stops) - 1 or self._ne(1))]
            out.append(Rim(0.0, self.bend.length, at, outward, spots))
        return out

    def _ne(self, end):
        """The upper course's sack on an edge belongs to the cell whose north or east edge it is."""
        return (self.bend.last if end else self.bend.first) in (1, 2)

    def boards(self):
        stops = self._steps(1, 0.0, -0.3, self.bend.length + 0.3, 0.3)
        pts = [self.bend.at(s)[:2] for s in stops]
        return list(zip(pts, pts[1:]))


def shape_of(mask, look):
    return Channel(mask, look) if mask in ENDS else Cross(mask)
