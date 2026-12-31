"""Draws the jungle's camouflage cloth (doc 245): what the whole field crew of world 9 wears.

usage: python3 -I dev/jungle-cloth.py <out.png> [seed]
Foliage green: on a pale khaki ground lie big, soft clouds of green with darker hearts, and brownish olive shadows between
them. They fade into each other as if sprayed, only a fine mottle keeps the fades from turning into bands; no line shows
anywhere. 96 x 96 px, tileable, 20 colours; crew-cloth.py lays it on.
"""
import sys

import numpy as np
from PIL import Image

N, COLOURS = 96, 20
KHAKI, TAUPE, GREEN, LEAF, BARK = (194, 188, 152), (138, 130, 100), (94, 114, 62), (54, 74, 38), (48, 44, 32)


def noise(seed, scale):
    """Tileable noise with shapes of about N / scale pixels, slightly wider than high; mean 0, spread 1."""
    wave = np.fft.fft2(np.random.default_rng(seed).normal(size=(N, N)))
    k = np.hypot(np.fft.fftfreq(N)[:, None] * 1.25, np.fft.fftfreq(N)[None]) * N
    n = np.fft.ifft2(wave * np.exp(-(k / scale) ** 2)).real
    return (n - n.mean()) / n.std()


def dab(cloth, colour, shape, cut, soft):
    a = np.clip((shape - cut) / soft + 0.5, 0, 1)[..., None]
    return cloth * (1 - a) + np.array(colour, float) * a


def cloth(seed):
    mottle = noise(seed + 20, 14) * 0.16 + noise(seed + 21, 44) * 0.13
    c = np.ones((N, N, 3)) * np.array(KHAKI, float)
    c = dab(c, TAUPE, noise(seed + 1, 3.2) + mottle, 0.1, 2.2)
    cloud = noise(seed, 2.6) + noise(seed + 5, 6) * 0.35
    c = dab(c, GREEN, cloud + mottle[::-1], 0.0, 1.5)
    c = dab(c, LEAF, cloud + noise(seed + 2, 5) * 0.4 + mottle[:, ::-1], 1.0, 1.5)
    c = dab(c, BARK, noise(seed + 3, 3.4) + noise(seed + 4, 7) * 0.4 + mottle[::-1, ::-1], 1.2, 1.5)
    return Image.fromarray(np.clip(c, 0, 255).round().astype('uint8'))


if __name__ == '__main__':
    picture = cloth(int(sys.argv[2]) if len(sys.argv) > 2 else 3)
    picture.quantize(COLOURS, dither=Image.Dither.NONE).save(sys.argv[1], optimize=True)
