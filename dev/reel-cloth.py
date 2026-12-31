"""Dresses the soldiers of the jungle's reels in the jungle's cloth (docs 245, 259).

usage: python3 -I dev/reel-cloth.py <plates dir> <out dir> <cloth.png>
Run it once, after dev/reel-plates.py. The sleeves and trousers are outlined by hand below, in the plates' 320 x 180
pixels; skin, straps and black gear inside an outline stay as they are. The cloth is laid at a third of its size, because
these people stand far off, and takes on the scene's own light and shade.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

LUMA = np.array([0.3, 0.59, 0.11])
SCALE, COLOURS, BLACK, GREY = 3, 96, 17, 0.38  # GREY: how much colour the rain takes
# plate: (how bright the cloth is there, the tint of the light, the outlines)
SHOTS = {
    'jwelcomeb': (0.58, (0.98, 1.0, 1.02), (
        ((88, 92), (97, 91), (105, 92), (111, 97), (115, 106), (119, 117), (117, 124), (106, 126), (103, 121), (109, 117), (106, 110), (98, 106), (93, 99)),
        ((78, 93), (86, 87), (92, 87), (92, 91), (84, 98), (79, 99)),
        ((134, 91), (142, 94), (147, 102), (151, 110), (151, 117), (144, 121), (137, 118), (142, 112), (137, 105), (132, 99)),
        ((166, 97), (173, 94), (173, 102), (169, 108), (175, 112), (172, 118), (163, 115), (162, 106)),
        ((193, 95), (199, 98), (202, 109), (199, 117), (196, 108), (192, 103)),
        ((221, 98), (228, 92), (236, 95), (234, 105), (229, 115), (238, 120), (239, 129), (230, 132), (219, 131), (215, 122), (216, 110)))),
    'jungleb': (0.47, (0.98, 1.0, 1.04), (
        ((45, 85), (51, 87), (56, 97), (52, 99), (47, 97), (44, 90)), ((36, 108), (53, 108), (54, 135), (46, 137), (44, 122), (43, 137), (36, 134)),
        ((71, 84), (78, 86), (82, 97), (78, 98), (73, 96), (69, 88)), ((62, 108), (79, 108), (77, 134), (76, 141), (66, 141), (62, 130)),
        ((96, 86), (102, 88), (108, 100), (103, 101), (98, 97), (95, 91)), ((84, 109), (105, 109), (104, 142), (96, 143), (93, 124), (94, 142), (85, 133)),
        ((120, 84), (129, 87), (137, 97), (133, 101), (126, 98), (120, 90)), ((112, 110), (134, 110), (136, 143), (127, 145), (122, 124), (120, 142), (112, 141)),
        ((148, 85), (158, 87), (165, 99), (160, 101), (154, 98), (149, 91)), ((141, 112), (164, 112), (164, 142), (156, 143), (153, 122), (150, 143), (141, 144)),
        ((174, 84), (185, 85), (195, 96), (190, 99), (183, 97), (176, 91)), ((167, 110), (192, 110), (194, 143), (184, 143), (181, 122), (176, 143), (167, 141)))),
}


def dress(rgb, cloth, bright, tint, outlines):
    lum = rgb @ LUMA
    skin = (rgb[..., 0] > rgb[..., 1] + 22) & (rgb[..., 0] > 70)
    n, r = cloth.shape[0], np.random.default_rng(3)
    y, x = np.mgrid[0:rgb.shape[0], 0:rgb.shape[1]] * SCALE
    out = rgb.copy()
    for shape in outlines:
        im = Image.new('L', (rgb.shape[1], rgb.shape[0]))
        ImageDraw.Draw(im).polygon(shape, fill=255)
        mask = (np.asarray(im) > 0) & ~skin & (lum > BLACK)
        dy, dx = r.integers(0, n, 2)
        shade = np.clip(0.35 + 0.65 * lum / np.median(lum[mask]), 0.4, 1.5)[..., None]
        worn = cloth[(y + dy) % n, (x + dx) % n] * shade * bright * np.array(tint)
        out[mask] = (worn * (1 - GREY) + (worn @ LUMA)[..., None] * GREY)[mask]
    return np.clip(out, 0, 255)


def main(src, dst, cloth_path):
    cloth = np.asarray(Image.open(cloth_path).convert('RGB')).astype(float)
    for name, (bright, tint, outlines) in SHOTS.items():
        rgb = np.asarray(Image.open(os.path.join(src, f'{name}.png')).convert('RGB')).astype(float)
        art = Image.fromarray(dress(rgb, cloth, bright, tint, outlines).round().astype('uint8'))
        path = os.path.join(dst, f'{name}.png')
        art.quantize(COLOURS, method=Image.Quantize.MEDIANCUT, kmeans=4, dither=Image.Dither.NONE).save(path, optimize=True)
        print(path, os.path.getsize(path), 'bytes')


if __name__ == '__main__':
    main(*sys.argv[1:4])
