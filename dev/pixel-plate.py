"""Turns a rendered picture into a pixel-art plate (doc 220): sky, 320 x 180, one small palette, clean clusters.

  /path/to/python -I dev/pixel-plate.py <day|evening|night|steppe-day|…> RENDER.png OUT.png [--painted PICTURE.png] [--colours 56]

RENDER.png is tools/blender/camp's render, its sky transparent; --painted takes the colours from a painted-over version
of it instead. Needs numpy and Pillow. The steps are the ones a pixel artist takes from a painting: shrink it, bring the
edges back, choose few colours that lie on common ramps, dither only the sky, and tidy up stray pixels."""
import argparse
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import plate_sky  # noqa: E402

W, H = 320, 180
SKY = 14  # colours for the sky alone
GRADE = {'day': (0.2, 1.14), 'evening': (0.16, 1.1), 'night': (0.1, 1.1)}
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0 - 0.47


def linear(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def oklab(rgb):
    m = linear(rgb) @ np.array([[0.4122, 0.2119, 0.0883], [0.5363, 0.6807, 0.2817], [0.0514, 0.1074, 0.6300]])
    return np.cbrt(m) @ np.array([[0.2105, 1.9780, 0.0259], [0.7936, -2.4286, 0.7828], [-0.0041, 0.4506, -0.8087]])


def shrink(img, w=W, h=H):
    """Averages in linear light, so that thin bright things keep their weight."""
    a = linear(img)
    fy, fx = a.shape[0] // h, a.shape[1] // w
    return srgb(a[:h * fy, :w * fx].reshape(h, fy, w, fx, -1).mean((1, 3)))


def blur(a, r=1):
    p = np.pad(a, ((r, r), (r, r), (0, 0)), mode='edge')
    n = 2 * r + 1
    return sum(p[i:i + a.shape[0], j:j + a.shape[1]] for i in range(n) for j in range(n)) / n ** 2


def paint(a, r=2):
    """Kuwahara's filter: every point takes the calmest of the four squares around it. Grain and noise become flat dabs
    with firm edges, as a brush leaves them."""
    h, w, _ = a.shape
    p = np.pad(a, ((r, r), (r, r), (0, 0)), mode='edge')
    grey = p @ (0.3, 0.55, 0.15)
    stack = np.concatenate([p, grey[..., None], grey[..., None] ** 2], -1)
    total = np.pad(stack.cumsum(0).cumsum(1), ((1, 0), (1, 0), (0, 0)))
    n = r + 1
    mean = (total[n:, n:] - total[:-n, n:] - total[n:, :-n] + total[:-n, :-n]) / n ** 2
    quads = np.stack([mean[dy:dy + h, dx:dx + w] for dy in (0, r) for dx in (0, r)])
    best = (quads[..., 4] - quads[..., 3] ** 2).argmin(0)
    return np.take_along_axis(quads[..., :3], best[None, ..., None], 0)[0]


def grade(a, look):
    """A little more contrast and colour than the camera gives."""
    contrast, colour = GRADE[look.split('-')[-1]]
    mid = np.clip(a, 0, 1)
    mid = mid + contrast * (mid - 0.5) * mid * (1 - mid) * 4
    grey = (mid @ (0.3, 0.55, 0.15))[..., None]
    return np.clip(grey + (mid - grey) * colour, 0, 1)


def crisp(a, amount):
    """Brings back the edges the shrinking softened."""
    return np.clip(a + amount * (a - blur(a)), 0, 1)


def palette(lab, n, seed=2):
    """k-means over the picture's colours; rare strong colours (ribbons, lamps) count for more than their few pixels."""
    rnd = np.random.default_rng(seed)
    x = lab.reshape(-1, 3)
    weight = 1 + 30 * np.hypot(x[:, 1], x[:, 2]) ** 1.5 * 4
    c = x[rnd.choice(len(x), 1, p=weight / weight.sum())]
    while len(c) < n:
        d = ((x[:, None] - c[None]) ** 2).sum(-1).min(1) * weight
        c = np.concatenate([c, x[rnd.choice(len(x), 1, p=d / d.sum())]])
    for _ in range(24):
        k = ((x[:, None] - c[None]) ** 2).sum(-1).argmin(1)
        for i in range(n):
            if (k == i).any():
                c[i] = np.average(x[k == i], axis=0, weights=weight[k == i])
    return c


def tidy(k, colours, limit, rounds=2):
    """A pixel unlike all four neighbours joins the one nearest in colour, unless it stands out on purpose."""
    for _ in range(rounds):
        p = np.pad(k, 1, mode='edge')
        near = np.stack([p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]], -1)
        alone = (near != k[..., None]).all(-1)
        d = np.linalg.norm(colours[near] - colours[k][..., None, :], axis=-1)
        j = d.argmin(-1)
        join = alone & (d.min(-1) < limit)
        k = np.where(join, np.take_along_axis(near, j[..., None], -1)[..., 0], k)
    return k


def nearest(lab, c):
    return ((lab[:, :, None] - c[None, None]) ** 2).sum(-1).argmin(-1)


def plate(look, render, painted, colours):
    rgba = np.asarray(Image.open(render).convert('RGBA'), dtype=np.float64) / 255
    img, solid = rgba[..., :3], shrink(np.repeat(rgba[..., 3:], 3, -1))[..., :1]
    if painted:
        img = np.asarray(Image.open(painted).convert('RGB').resize((rgba.shape[1], rgba.shape[0]), Image.LANCZOS), dtype=np.float64) / 255
    small = grade(crisp(shrink(paint(img)), 0.6), look)
    sky = plate_sky.draw(look, W, H)
    air = solid[..., 0] < 0.5
    full = np.where(air[..., None], sky, small * solid + sky * (1 - solid))
    lab = oklab(full)
    c = np.concatenate([palette(lab[~air], colours - SKY), palette(lab[air], SKY)])
    dots = np.stack([np.tile(BAYER, (H // 4, W // 4)) * 0.014] + [np.zeros((H, W))] * 2, -1)
    k = np.where(air, nearest(lab + dots, c[colours - SKY:]) + colours - SKY, nearest(lab, c[:colours - SKY]))
    k = np.where(air, k, tidy(k, c, 0.09))
    flat, count = np.zeros((colours, 3)), np.zeros(colours)
    np.add.at(flat, k, full)
    np.add.at(count, k, 1)
    pal = np.round(flat / np.maximum(count, 1)[:, None] * 255).astype(np.uint8)
    out = Image.fromarray(k.astype(np.uint8), 'P')
    out.putpalette(pal.ravel().tolist())
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('look', choices=plate_sky.LOOKS)
    ap.add_argument('render')
    ap.add_argument('out')
    ap.add_argument('--painted')
    ap.add_argument('--colours', type=int, default=56)
    a = ap.parse_args()
    out = plate(a.look, a.render, a.painted, a.colours)
    out.save(a.out, optimize=True)
    out.convert('RGB').resize((W * 4, H * 4), Image.NEAREST).save(Path(a.out).with_name(Path(a.out).stem + '-x4.png'))


if __name__ == '__main__':
    main()
