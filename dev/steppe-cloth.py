"""Draws the steppe's camouflage cloth (doc 265): what the whole field crew of world 10 wears.

usage: python3 -I dev/steppe-cloth.py <out.png> [seed]
Dry-land pattern: soft clouds of grey-brown stone and cream sand drift over each other, dim olive and dark umber lie in
their seams as small frayed patches. They fade as if sprayed; a fine mottle keeps the fades from turning into bands; no
line and no splinter shows. 96 x 96 px, tileable, 20 colours; crew-cloth.py lays it on.
"""
import importlib.util
import os
import sys

import numpy as np
from PIL import Image

_spec = importlib.util.spec_from_file_location('jungle_cloth', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'jungle-cloth.py'))
jungle = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(jungle)
noise, dab, N, COLOURS = jungle.noise, jungle.dab, jungle.N, jungle.COLOURS

STONE, DUST, SAND, CREAM = (128, 119, 101), (160, 150, 124), (194, 183, 154), (218, 208, 182)
OLIVE, UMBER = (118, 120, 80), (76, 65, 53)


def cloth(seed):
    fray = noise(seed + 20, 12) * 0.2 + noise(seed + 21, 26) * 0.2 + noise(seed + 22, 46) * 0.12
    c = np.ones((N, N, 3)) * np.array(STONE, float)
    pale = noise(seed, 2.3) + noise(seed + 5, 5) * 0.4
    green = noise(seed + 1, 2.6) + noise(seed + 4, 6) * 0.45
    c = dab(c, DUST, pale + fray, 0.1, 1.2)
    c = dab(c, OLIVE, green + fray[::-1, ::-1], 0.55, 1.1)
    c = dab(c, SAND, pale + noise(seed + 2, 6) * 0.3 + fray[::-1], 0.8, 0.9)
    c = dab(c, CREAM, pale + noise(seed + 6, 8) * 0.4 + fray[:, ::-1], 1.6, 0.9)
    c = dab(c, UMBER, noise(seed + 3, 3) - pale * 0.6 + fray[::-1], 1.6, 1.0)
    return Image.fromarray(np.clip(c, 0, 255).round().astype('uint8'))


if __name__ == '__main__':
    picture = cloth(int(sys.argv[2]) if len(sys.argv) > 2 else 5)
    picture.quantize(COLOURS, dither=Image.Dither.NONE).save(sys.argv[1], optimize=True)
