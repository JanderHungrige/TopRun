"""Draws the winter's camouflage cloth (doc 272): what the whole field crew of world 11 wears.

usage: python3 -I dev/winter-cloth.py <out.png> [seed]
Snow pattern: most of it is snow white that greys here and there; big soft clouds of pale blue-grey and stone grey drift over
it, and a few small frayed patches of dark grey, like rock that shows through. They fade as if sprayed; no line and no
splinter shows. 96 x 96 px, tileable, 20 colours; crew-cloth.py lays it on.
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

SNOW, FROST, PALE, STONE, ROCK = (196, 198, 198), (170, 177, 183), (136, 150, 163), (98, 106, 115), (58, 62, 70)  # darker than snow is: the jacket's light goes on top


def cloth(seed):
    fray = noise(seed + 20, 12) * 0.2 + noise(seed + 21, 26) * 0.2 + noise(seed + 22, 46) * 0.12
    c = np.ones((N, N, 3)) * np.array(SNOW, float)
    drift = noise(seed, 2.4) + noise(seed + 5, 5) * 0.4
    grey = noise(seed + 1, 2.8) + noise(seed + 4, 6) * 0.45
    c = dab(c, FROST, drift + fray, -0.3, 1.2)
    c = dab(c, PALE, drift + noise(seed + 2, 6) * 0.3 + fray[::-1], 0.4, 1.0)
    c = dab(c, STONE, grey + fray[::-1, ::-1], 0.8, 0.9)
    c = dab(c, ROCK, grey + noise(seed + 3, 7) * 0.5 + fray[:, ::-1], 1.7, 0.8)
    return Image.fromarray(np.clip(c, 0, 255).round().astype('uint8'))


if __name__ == '__main__':
    picture = cloth(int(sys.argv[2]) if len(sys.argv) > 2 else 5)
    picture.quantize(COLOURS, dither=Image.Dither.NONE).save(sys.argv[1], optimize=True)
