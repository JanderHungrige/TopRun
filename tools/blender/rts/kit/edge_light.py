"""A map's outer edges, where its terrain mesh ends and the rim's picture goes on (doc 254). On the north side light falls
in from behind on water and rock: the first tenth of a cell comes out brighter than the rest and than the rim. And the
very last pixels are half void, so the sand would show through them as a hairline."""
import numpy as np

DEEP = 0.17  # cells the light reaches in
WIDE = 0.5  # cells along the edge the brightness is read over
LEAST = 0.6  # never darker than this


def _soft(row, w):
    """A row of sums averaged over `w` pixels."""
    pad = np.pad(row, (w // 2, w - w // 2), mode='edge')
    c = np.cumsum(np.concatenate([[0.0], pad]))
    return (c[w:] - c[:-w])[:row.size] / w


def _mean(lum, solid, w):
    """The brightness of the solid pixels round each column (0 where there are none), of the given rows together."""
    n = _soft(solid.sum(0).astype(float), w)
    return np.where(n > 0.05, _soft((lum * solid).sum(0), w) / np.maximum(n, 1e-6), 0.0)


def even_north(arr, px):
    """The picture (rows from the map's edge down, RGBA) with its first rows no brighter than the rows after them."""
    deep, w = max(2, round(DEEP * px)), round(WIDE * px)
    lum, solid = arr[..., :3].astype(float).mean(-1), arr[..., 3] > arr[..., 3].max() * 0.5
    want = _mean(lum[deep:2 * deep], solid[deep:2 * deep], w)
    out = arr.copy()
    for r in range(deep):
        have = _mean(lum[max(0, r - 1):r + 2], solid[max(0, r - 1):r + 2], w)
        gain = np.where((have > 0) & (want > 0), np.clip(want / np.maximum(have, 1e-6), LEAST, 1.0), 1.0)
        out[r, :, :3] = (arr[r, :, :3] * gain[:, None]).astype(arr.dtype)
    return out


def closed(arr, sides):
    """The picture with its outermost pixels, on the named sides (n, s, w, e), like the ones next to them."""
    out = arr.copy()
    for side in sides:
        view = {'n': out, 's': out[::-1], 'w': out.swapaxes(0, 1), 'e': out.swapaxes(0, 1)[::-1]}[side]
        view[0] = view[1]
    return out


def at_edge(arr, px, sides):
    """A chunk's whole picture made to meet the rim on the sides where the map ends."""
    return closed(even_north(arr, px) if 'n' in sides else arr, sides)


def sides_of(cx, cy, cells, chunk):
    """The sides of the map a chunk lies on, from its north-west cell."""
    return ''.join(s for s, on in (('n', cy == 0), ('s', cy + chunk >= cells), ('w', cx == 0), ('e', cx + chunk >= cells)) if on)
