"""The field bases drawn like the films (docs 220, 265): a camp's three renders -> its day, evening and night plates.

Usage: python3 -I dev/camp-plates.py <camp> <raw-dir> <out-dir>
       e.g. python3 -I dev/camp-plates.py steppe <raw-dir> src/assets/rts/field

Reads <raw-dir>/<camp>-<light>.png, 1280 x 720 renders of Couch's "Top Gun pixel scene 16:9" (the day; evening and night
are its frozen edits, so nothing moves between them), and lays two things over them that the model cannot know: the map
on the table, a stretch of nobody's country drawn here, and the film on the cinema screen, the world's own welcome reel.
Both take the picture's light: the cloth's folds, the lamp over the table, the dusk. Then the 320 x 180 art grid and 96
colours, as the later reels have them (dev/reel-plates.py).
"""
import importlib.util
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))


def script(name):
    spec = importlib.util.spec_from_file_location(name.replace('-', '_'), os.path.join(HERE, f'{name}.py'))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


FINALE, REEL = script('finale-plates'), script('reel-plates')

COLOURS, ACCENTS, FAR = 96, 48, 12
LIGHTS = ('day', 'evening', 'night')
REELS = os.path.join(HERE, '..', 'src', 'assets', 'rts', 'reels')
LUM = np.array((0.3, 0.59, 0.11))
# A country's colours on the map: lowland, rise, hills, heights, water. The winter's is snow, grey rock and ice.
LAND = ((232, 221, 186), (212, 200, 146), (190, 160, 112), (164, 128, 88), (96, 138, 158))
SNOW = ((232, 236, 238), (206, 218, 226), (170, 186, 200), (130, 146, 164), (92, 150, 184))
# Corners on the 1280 x 720 render, clockwise from the top left as the reader of the map (or the audience) sees them.
CAMPS = {
    'steppe': {'prefix': 'steppe-', 'film': 'steppewa', 'seed': 5,
               'table': ((287, 462), (440, 438), (483, 452), (324, 485)), 'screen': ((503, 237), (745, 222), (744, 370), (503, 360))},
    'desert': {'prefix': '', 'film': 'welcomea', 'seed': 2,
               'table': ((880, 535), (1072, 494), (1232, 536), (1048, 600)), 'screen': ((648, 300), (906, 297), (904, 411), (648, 408)),
               'moon': (1003, 86, 22), 'sky': (0.78, 0.92, 1.03),
               'lamp': (1036, 384), 'board': (34, 376, 156, 492), 'gun': (528, 352, 704, 440), 'dark': (0.55, 0.57, 0.72)},
    # The winter's lamp stands over the map in the render itself: its outline stays before the paper.
    'winter': {'prefix': 'winter-', 'film': 'winterwa', 'seed': 9, 'vivid': True, 'land': SNOW,
               'table': ((1036, 490), (1231, 537), (1057, 637), (850, 562)), 'screen': ((614, 220), (854, 217), (854, 358), (614, 358)),
               'before': ((1048, 469), (1066, 469), (1071, 491), (1084, 507), (1084, 518), (1060, 520), (1040, 517), (1025, 505), (1046, 491)),
               'bulb': (1054, 540)},
}
# The film shines by itself once the sun is gone: how much of its light does not come from the cloth.
SHINE = {'day': 0.0, 'evening': 0.45, 'night': 0.8}


def noise(w, h, cell, seed):
    """Smooth value noise, -1 to 1."""
    rng = np.random.default_rng(seed)
    grid = rng.uniform(-1, 1, (h // cell + 3, w // cell + 3)).astype(np.float32)
    big = Image.fromarray(grid).resize((grid.shape[1] * cell, grid.shape[0] * cell), Image.BICUBIC)
    return np.asarray(big)[cell:cell + h, cell:cell + w]


def line(img, points, colour, wide, dash=0):
    """A pencil stroke through the points, dashed if asked."""
    y, x = np.mgrid[0:img.shape[0], 0:img.shape[1]]
    for a, b in zip(points, points[1:]):
        a, d = np.array(a, float), np.subtract(b, a).astype(float)
        t = np.clip(((x - a[0]) * d[0] + (y - a[1]) * d[1]) / (d @ d), 0, 1)
        near = np.hypot(x - a[0] - t * d[0], y - a[1] - t * d[1]) < wide
        if dash:
            near &= np.sin(t * np.hypot(*d) / dash) > -0.2
        img[near] = colour


def chart(seed, land_tones=LAND, w=600, h=360):
    """The map on the table: sun-faded paper, high ground, a river, a grid, folds, our arrows in blue, theirs in red."""
    land = noise(w, h, 120, seed) + 0.5 * noise(w, h, 48, seed + 1) + 0.2 * noise(w, h, 18, seed + 2)
    img = np.zeros((h, w, 3)) + land_tones[0]
    for over, tone in zip((0.15, 0.45, 0.8), land_tones[1:]):
        img[land > over] = tone
    step = land * 7
    img[np.abs(step - np.round(step)) < 0.06] *= 0.8
    x = np.arange(w)
    bed = h * 0.52 + 46 * np.sin(x / 82 + seed) + 40 * noise(w, 1, 70, seed + 3)[0]
    img[np.abs(np.arange(h)[:, None] - bed[None]) < 7] = land_tones[4]
    img[:, ::75] *= 0.82
    img[::72] *= 0.82
    for fold in (w // 3, 2 * w // 3):
        img[:, fold - 2:fold + 2] *= 0.86
    line(img, [(60, 300), (190, 236), (300, 262)], (36, 66, 140), 9)
    line(img, [(120, 90), (250, 130), (330, 110)], (36, 66, 140), 9)
    line(img, [(430, 40), (470, 170), (440, 320)], (186, 30, 22), 10, 12)
    return img


def warp(art, quad):
    """The art laid into the four corners: its colours on the render's grid, and where it lies."""
    h, w = art.shape[:2]
    rows, right = [], []
    for (x, y), (u, v) in zip(quad, ((0, 0), (w - 1, 0), (w - 1, h - 1), (0, h - 1))):
        rows += [(x, y, 1, 0, 0, 0, -u * x, -u * y), (0, 0, 0, x, y, 1, -v * x, -v * y)]
        right += [u, v]
    m = np.append(np.linalg.solve(np.array(rows, float), np.array(right, float)), 1).reshape(3, 3)
    y, x = np.mgrid[0:720, 0:1280]
    u, v, k = np.tensordot(m, np.stack([x, y, np.ones_like(x)]), 1)
    u, v = u / k, v / k
    inside = (u >= 0) & (u <= w - 1) & (v >= 0) & (v <= h - 1)
    return art[np.clip(v, 0, h - 1).round().astype(int), np.clip(u, 0, w - 1).round().astype(int)], inside


def soft(a, inside, r):
    """The picture's light inside a shape alone, blurred without letting the surroundings in."""
    k = np.exp(-0.5 * (np.arange(-3 * r, 3 * r + 1, 8) / r) ** 2)

    def blur(x):  # on an eighth of the size, it is only light
        small = np.asarray(Image.fromarray(x.astype(np.float32)).resize((160, 90), Image.BOX))
        for axis in (0, 1):
            small = np.apply_along_axis(np.convolve, axis, small, k / k.sum(), 'same')
        return np.asarray(Image.fromarray(small.astype(np.float32)).resize((1280, 720), Image.BILINEAR))
    weight = np.maximum(blur(inside * 1.0), 1e-3)
    return np.stack([blur(a[..., c] * inside) / weight for c in range(3)], -1)


def cloth(day, inside):
    """The bare white cloth: what stands before it (a gun, a post) stays before the film."""
    bare = inside & (day @ LUM > 150) & (day.max(2) - day.min(2) < 60)
    return np.asarray(Image.fromarray(bare).convert('L').filter(ImageFilter.MedianFilter(5))) > 127


def fewer_moons(out, x, y, r):
    """One moon too many (this world has two): the sky beside it, from left and right, laid over it."""
    for row in range(y - r, y + r + 1):
        half = int((r * r - (row - y) ** 2) ** 0.5)
        k = np.linspace(0, 1, 2 * half + 1)[:, None]
        out[row, x - half:x + half + 1] = out[row, x - half - 3] * (1 - k) + out[row, x + half + 3] * k


def from_day(out, day, box, reach=70):
    """What the evening and the night turned into something else (the car's gun into a lamp), from the day, in the light round it."""
    x0, y0, x1, y1 = box
    round_it = np.zeros((720, 1280), bool)
    round_it[y0 - reach:y1 + reach, x0 - reach:x1 + reach] = True
    round_it[y0:y1, x0:x1] = False
    tint = soft(out, round_it, 40) / np.maximum(soft(day, round_it, 40), 1)
    y, x = np.mgrid[0:720, 0:1280]
    inside = np.clip(np.minimum(np.minimum(x - x0, x1 - x), np.minimum(y - y0, y1 - y)) / 14, 0, 1)[..., None]
    return out * (1 - inside) + day * tint * inside


def pool(x, y, wide, high):
    """A lamp's light on what lies round (x, y), 1 in the middle."""
    return np.exp(-(((np.arange(1280)[None] - x) / wide) ** 2 + ((np.arange(720)[:, None] - y) / high) ** 2))[..., None]


def deep_night(out, camp):
    """The night came out as a brown afternoon: everything darker and bluer but the lamps, what they light, the moons and stars."""
    warm = np.clip((out[..., 0] - out[..., 2] - 70) / 60, 0, 1) * np.clip((out @ LUM - 90) / 50, 0, 1)
    shine = (out @ LUM)[..., None]
    white = np.clip((shine[..., 0] - 165) / 40, 0, 1) * (out[..., 2] > out[..., 0])
    out = out + (shine * (0.97, 1.0, 1.04) - out) * 0.75 * white[..., None]  # moons and stars white, not turquoise
    lit = np.maximum(np.maximum(warm, white)[..., None], 0.9 * pool(camp['lamp'][0], camp['lamp'][1] + 130, 210, 110))
    return out * (lit + (1 - lit) * np.array(camp['dark']))


def hang_lamp(out, x, y, light):
    """The lamp under the awning, over the map table, in art pixels (4 x 4): cable, tin shade, bulb."""
    out[y:y + 16, x:x + 4] = (46, 34, 34)
    out[y + 16:y + 20, x - 4:x + 8] = (52, 46, 44)
    out[y + 20:y + 24, x - 12:x + 16] = (66, 58, 52)
    out[y + 24:y + 28, x - 20:x + 24] = (84, 74, 62)
    out[y + 28:y + 32, x - 12:x + 16] = (150, 142, 124) if light == 'day' else (255, 244, 190)


def dress(raw, day, camp, light):
    out = raw.astype(float)
    if 'moon' in camp:
        fewer_moons(out, *camp['moon'])
    if light == 'night' and 'board' in camp:  # the ribbon board as it hangs by day, in the night's light
        x0, y0, x1, y1 = camp['board']
        there = np.zeros((720, 1280), bool)
        there[y0:y1, x0:x1] = True
        out[there] = (day * soft(out, there, 40) / np.maximum(soft(day, there, 40), 1) * 1.25)[there]
    if light != 'day' and 'gun' in camp:
        out = from_day(out, day, camp['gun'])
    if light == 'night' and 'dark' in camp:
        out = deep_night(out, camp)
    if 'sky' in camp and light == 'day':  # the day came out greenish: bluer from the top down to the haze
        air = (out[..., 2] > out[..., 0] * 1.03) & (out @ LUM > 150) & (np.arange(720)[:, None] < 340)
        depth = np.clip(1 - np.arange(720) / 340, 0, 1)[:, None, None] ** 0.6
        out = np.where(air[..., None], out * (1 + (np.array(camp['sky']) - 1) * depth), out)
    paper, on = warp(chart(camp['seed'], camp.get('land', LAND)), camp['table'])
    tint = soft(out, on, 40) / np.maximum(soft(day, on, 40), 1)
    if light == 'night' and 'lamp' in camp:  # under its own lamp, whatever colour the model's map had
        tint = (0.42 + 0.3 * pool(camp['lamp'][0] + 10, camp['lamp'][1] + 160, 150, 60)) * (1.0, 0.86, 0.62)
    if 'before' in camp:
        shape = Image.new('L', (1280, 720))
        ImageDraw.Draw(shape).polygon(camp['before'], fill=255)
        on &= np.asarray(shape) == 0
    if 'bulb' in camp:
        tint = tint * (1 + pool(*camp['bulb'], 110, 44) * ((0.06, 0.03, 0.0) if light == 'day' else (0.35, 0.22, 0.0)))
    out[on] = (paper * tint)[on]
    film, on = warp(np.asarray(Image.open(os.path.join(REELS, camp['film'] + '.png')).convert('RGB')).astype(float), camp['screen'])
    on = cloth(day, on)
    fall = out / 240
    out[on] = (film * (fall * (1 - SHINE[light]) + SHINE[light]))[on]
    if 'lamp' in camp:
        if light != 'day':
            out *= 1 + pool(camp['lamp'][0], camp['lamp'][1] + 140, 190, 90) * ((0.3, 0.2, 0.0) if light == 'evening' else (0.5, 0.36, 0.05))
        hang_lamp(out, *camp['lamp'], light)
    return Image.fromarray(np.clip(out, 0, 255).round().astype('uint8'))


def main():
    name, raw_dir, out_dir = sys.argv[1:]
    camp = CAMPS[name]
    FINALE.COLOURS, FINALE.ACCENT = COLOURS, FAR
    raws = {lt: np.asarray(Image.open(os.path.join(raw_dir, f'{name}-{lt}.png')).convert('RGB'))
            for lt in LIGHTS if os.path.exists(os.path.join(raw_dir, f'{name}-{lt}.png'))}
    for light, raw in raws.items():
        art = dress(raw, raws['day'].astype(float), camp, light).resize(FINALE.GRID, Image.BOX)
        path = os.path.join(out_dir, f"{camp['prefix']}{light}.png")
        palette = REEL.vivid(art) if 'vivid' in camp else FINALE.shared_palette(art, ACCENTS)
        art.quantize(palette=palette, dither=Image.Dither.NONE).save(path, optimize=True)
        print(path, os.path.getsize(path), 'bytes')


if __name__ == '__main__':
    main()
