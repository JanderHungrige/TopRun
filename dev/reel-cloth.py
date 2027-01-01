"""Dresses the soldiers of the jungle's, the steppe's and the winter's reels in their world's cloth (docs 245, 259, 265, 272).

usage: python3 -I dev/reel-cloth.py <plates dir> <out dir> <cloth.png> <plate ...>
       e.g. dev/reel-cloth.py src/assets/rts/reels src/assets/rts/reels steppe-cloth.png steppea steppeb stepped
Run it once a plate, after dev/reel-plates.py. The sleeves and trousers are outlined by hand below, in the plates' 320 x 180
pixels; skin, straps and black gear inside an outline stay as they are. The cloth is laid at a third of its size, because
these people stand far off, and takes on the scene's own light and shade.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

LUMA = np.array([0.3, 0.59, 0.11])
SCALE, COLOURS, BLACK, GREY = 3, 128, 17, 0.38  # GREY: how much colour the rain takes
# plate: (how bright the cloth is there, the tint of the light, the outlines)
SHOTS = {
    'winterwb': (1.0, (0.98, 1.0, 1.02), (
        ((66, 45), (60, 49), (55, 62), (50, 70), (45, 84), (40, 96), (43, 106), (52, 112), (57, 118), (56, 128), (96, 128), (104, 124), (105, 116),
         (107, 107), (114, 104), (117, 99), (116, 92), (110, 86), (113, 80), (110, 72), (105, 62), (102, 55), (98, 52), (92, 62), (84, 62), (78, 52)),
        ((58, 130), (88, 131), (78, 143), (76, 166), (72, 168), (55, 166), (54, 150)),
        ((146, 50), (142, 58), (136, 62), (134, 66), (150, 67), (172, 67), (185, 65), (186, 60), (180, 56), (176, 48), (172, 58), (165, 64), (158, 64), (150, 58)),
        ((122, 76), (118, 88), (115, 96), (124, 98), (134, 92), (130, 87), (124, 83)), ((204, 72), (206, 80), (206, 92), (203, 98), (192, 97), (189, 91), (197, 89), (202, 83)),
        ((222, 56), (216, 62), (213, 72), (211, 84), (209, 99), (219, 101), (221, 112), (214, 116), (214, 126), (262, 128), (262, 112), (270, 104),
         (274, 92), (271, 78), (266, 66), (256, 58), (254, 50), (248, 48), (242, 60), (232, 68), (226, 66)),
        ((245, 130), (264, 130), (268, 150), (269, 166), (252, 168), (249, 150)))),
    'winterwd': (1.0, (1, 1, 1), ()),
    'winterc': (0.9, (0.96, 1.0, 1.04), (((288, 173), (291, 167), (297, 160), (304, 153), (311, 147), (320, 143), (320, 180), (284, 180)),)),
    'jwelcomeb': (0.58, (0.98, 1.0, 1.02), (
        ((88, 92), (97, 91), (105, 92), (111, 97), (115, 106), (119, 117), (117, 124), (106, 126), (103, 121), (109, 117), (106, 110), (98, 106), (93, 99)),
        ((78, 93), (86, 87), (92, 87), (92, 91), (84, 98), (79, 99)),
        ((134, 91), (142, 94), (147, 102), (151, 110), (151, 117), (144, 121), (137, 118), (142, 112), (137, 105), (132, 99)),
        ((166, 97), (173, 94), (173, 102), (169, 108), (175, 112), (172, 118), (163, 115), (162, 106)),
        ((193, 95), (199, 98), (202, 109), (199, 117), (196, 108), (192, 103)),
        ((221, 98), (228, 92), (236, 95), (234, 105), (229, 115), (238, 120), (239, 129), (230, 132), (219, 131), (215, 122), (216, 110)))),
    'steppea': (0.64, (1.14, 1.0, 0.76), (
        ((252, 124), (256, 118), (261, 110), (266, 110), (268, 114), (264, 124), (256, 127)), ((265, 111), (279, 110), (279, 126), (265, 127)),
        ((263, 133), (280, 132), (280, 139), (277, 150), (281, 152), (281, 160), (275, 160), (273, 148), (270, 142), (269, 161), (263, 161), (261, 150)),
        ((262, 98), (273, 98), (274, 106), (261, 105)), ((294, 99), (302, 99), (302, 105), (294, 105)),
        ((290, 118), (293, 110), (297, 107), (305, 110), (306, 119), (297, 119), (293, 121)),
        ((291, 124), (303, 121), (303, 128), (301, 132), (303, 134), (303, 142), (299, 142), (299, 132), (296, 134), (296, 141), (291, 141)))),
    'steppeb': (0.6, (1.08, 1.0, 0.86), (
        ((39, 80), (44, 73), (50, 70), (53, 74), (56, 76), (52, 81), (60, 81), (60, 93), (50, 91), (41, 88)),
        ((82, 90), (85, 84), (90, 86), (94, 95), (97, 106), (97, 118), (94, 126), (89, 126), (89, 112), (86, 102), (82, 97)),
        ((57, 116), (85, 116), (87, 128), (72, 129), (70, 150), (58, 149), (58, 128)), ((57, 159), (68, 159), (67, 167), (59, 166)),
        ((71, 129), (87, 129), (90, 150), (78, 150), (73, 138)), ((79, 160), (91, 160), (93, 168), (82, 169)),
        ((91, 84), (97, 77), (102, 76), (104, 79), (106, 80), (103, 85), (110, 84), (110, 96), (99, 95), (91, 92)),
        ((131, 95), (135, 86), (142, 87), (147, 97), (149, 110), (147, 120), (138, 127), (138, 117), (141, 110), (138, 98)),
        ((109, 119), (137, 119), (138, 130), (124, 131), (123, 150), (111, 150), (110, 130)), ((111, 160), (123, 160), (122, 168), (112, 167)),
        ((124, 131), (141, 131), (144, 150), (131, 150), (126, 140)), ((133, 161), (146, 161), (146, 169), (135, 169)),
        ((150, 88), (154, 80), (160, 78), (163, 82), (163, 85), (170, 83), (170, 96), (160, 96), (151, 93)),
        ((191, 92), (196, 86), (201, 92), (205, 107), (205, 122), (201, 126), (196, 125), (197, 112), (194, 100)),
        ((167, 119), (192, 119), (194, 129), (181, 130), (179, 150), (168, 150), (167, 129)), ((167, 160), (178, 160), (177, 168), (168, 167)),
        ((181, 130), (195, 130), (199, 149), (186, 150), (183, 140)), ((188, 160), (199, 161), (199, 168), (190, 168)),
        ((201, 90), (204, 82), (210, 79), (214, 84), (213, 87), (221, 86), (221, 97), (210, 97), (202, 95)),
        ((238, 95), (242, 88), (247, 89), (252, 100), (254, 115), (250, 126), (246, 126), (245, 112), (242, 100)),
        ((216, 120), (240, 120), (242, 129), (230, 130), (229, 149), (216, 149), (217, 129)), ((217, 160), (227, 160), (227, 168), (217, 167)),
        ((230, 130), (243, 130), (248, 149), (235, 150), (232, 140)), ((236, 160), (247, 161), (247, 169), (237, 169)),
        ((280, 100), (285, 93), (290, 95), (296, 107), (298, 120), (293, 129), (290, 129), (289, 115), (286, 106)),
        ((258, 93), (264, 92), (263, 108), (260, 128), (257, 129), (258, 108)),
        ((260, 122), (286, 121), (288, 131), (274, 132), (273, 149), (262, 149), (262, 131)), ((262, 160), (273, 160), (272, 169), (263, 168)),
        ((274, 132), (288, 132), (290, 150), (280, 151), (276, 142)), ((280, 161), (290, 161), (290, 169), (282, 169)))),
    'stepped': (0.5, (1.1, 0.98, 0.9), (
        ((241, 116), (254, 115), (259, 119), (261, 125), (262, 133), (259, 137), (262, 143), (265, 150), (264, 156), (259, 160), (247, 161), (246, 147),
         (240, 146), (238, 140), (230, 140), (233, 132), (235, 125), (236, 120)), ((240, 110), (240, 106), (243, 103), (248, 103), (250, 106), (251, 110)))),
    'jungleb': (0.47, (0.98, 1.0, 1.04), (
        ((45, 85), (51, 87), (56, 97), (52, 99), (47, 97), (44, 90)), ((36, 108), (53, 108), (54, 135), (46, 137), (44, 122), (43, 137), (36, 134)),
        ((71, 84), (78, 86), (82, 97), (78, 98), (73, 96), (69, 88)), ((62, 108), (79, 108), (77, 134), (76, 141), (66, 141), (62, 130)),
        ((96, 86), (102, 88), (108, 100), (103, 101), (98, 97), (95, 91)), ((84, 109), (105, 109), (104, 142), (96, 143), (93, 124), (94, 142), (85, 133)),
        ((120, 84), (129, 87), (137, 97), (133, 101), (126, 98), (120, 90)), ((112, 110), (134, 110), (136, 143), (127, 145), (122, 124), (120, 142), (112, 141)),
        ((148, 85), (158, 87), (165, 99), (160, 101), (154, 98), (149, 91)), ((141, 112), (164, 112), (164, 142), (156, 143), (153, 122), (150, 143), (141, 144)),
        ((174, 84), (185, 85), (195, 96), (190, 99), (183, 97), (176, 91)), ((167, 110), (192, 110), (194, 143), (184, 143), (181, 122), (176, 143), (167, 141)))),
}
# A round helmet's brim goes, a headset's cup comes: x, y, width, height and the colour (or the column the grass is taken from)
MEND = {'winterwd': ((217, 128, 6, 4, (52, 70, 112)), (259, 135, 7, 7, (44, 60, 100))), 'stepped': ((237, 109, 3, 4, 235), (252, 109, 2, 3, 255), (241, 107, 3, 5, (24, 26, 30)), (242, 108, 1, 2, (66, 74, 84)), (244, 111, 7, 1, (20, 20, 24)))}
SKY = 2.1        # an outline drawn a little wide also holds sky: that much brighter than the cloth is not cloth
FAR = {'steppea': 6}  # small figures wear a finer print: cloth pixels to a picture pixel
DARK = {'winterwb': 84, 'winterc': -1}  # what is darker than this stays as it is: gloves lighter than black, or nothing at all
BEFORE = {'winterwb': ((258, 72, 12, 13, (158, 160, 166)),)}  # a badge on a sleeve, painted over before the cloth goes on
NO_SKIN = ('steppea',)  # nothing bare inside the outlines, and a uniform as brown as skin


def dress(rgb, cloth, bright, tint, outlines, bare=True, scale=SCALE, dark=BLACK):
    lum = rgb @ LUMA
    skin = (rgb[..., 0] > rgb[..., 1] + 22) & (rgb[..., 0] > 70) & bare
    n, r = cloth.shape[0], np.random.default_rng(3)
    y, x = np.mgrid[0:rgb.shape[0], 0:rgb.shape[1]] * scale
    out = rgb.copy()
    for shape in outlines:
        im = Image.new('L', (rgb.shape[1], rgb.shape[0]))
        ImageDraw.Draw(im).polygon(shape, fill=255)
        mask = (np.asarray(im) > 0) & ~skin & (lum > dark)
        mask &= (lum < np.median(lum[mask]) * SKY) | (dark < 0)
        dy, dx = r.integers(0, n, 2)
        shade = np.clip(0.35 + 0.65 * lum / max(np.median(lum[mask]), 20), 0.4, 1.2)[..., None]
        worn = cloth[(y + dy) % n, (x + dx) % n] * shade * bright * np.array(tint)
        out[mask] = (worn * (1 - GREY) + (worn @ LUMA)[..., None] * GREY)[mask]
    return np.clip(out, 0, 255)


def mend(rgb, patches):
    for x, y, w, h, by in patches:
        rgb[y:y + h, x:x + w] = rgb[y:y + h, by:by + 1] if isinstance(by, int) else by
    return rgb


def own_palette(rgb, art):
    """The colours the plate had, and 48 more for the cloth."""
    had = np.unique(rgb.reshape(-1, 3).round().astype('uint8'), axis=0)[:208]
    more = np.asarray(art.quantize(48, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')).reshape(-1, 3)
    both = np.vstack([had, np.unique(more, axis=0)])
    pal = Image.new('P', (1, 1))
    pal.putpalette(np.resize(both, (256, 3)).tobytes())
    return pal


def main(src, dst, cloth_path, *plates):
    cloth = np.asarray(Image.open(cloth_path).convert('RGB')).astype(float)
    for name in plates:
        bright, tint, outlines = SHOTS[name]
        rgb = np.asarray(Image.open(os.path.join(src, f'{name}.png')).convert('RGB')).astype(float)
        rgb = mend(rgb, BEFORE.get(name, ()))
        worn = dress(rgb, cloth, bright, tint, outlines, name not in NO_SKIN, FAR.get(name, SCALE), DARK.get(name, BLACK))
        art = Image.fromarray(mend(worn, MEND.get(name, ())).round().astype('uint8'))
        path = os.path.join(dst, f'{name}.png')
        if name.startswith('winter'):  # the small strong colours (a butterfly, a far meadow) live in the plate's own palette
            art = art.quantize(palette=own_palette(rgb, art), dither=Image.Dither.NONE)
        else:
            art = art.quantize(COLOURS, method=Image.Quantize.MEDIANCUT, kmeans=4, dither=Image.Dither.NONE)
        art.save(path, optimize=True)
        print(path, os.path.getsize(path), 'bytes')


if __name__ == '__main__':
    main(*sys.argv[1:])
