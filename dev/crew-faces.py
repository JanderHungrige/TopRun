"""The field crew's frames (doc 245) from one run of 'Top Gun field crew: photo -> pixel -> talk -> blink'.

usage: python3 -I dev/crew-faces.py <strip 720x288> <name> <portraits dir> [half] [fine]
The strip holds the portrait, its open mouth and its closed eyes side by side, 240 x 288 each. Writes <name>.png with 64
colours (ten of them for small strong ones such as the eyes), and <name>-talk.png and <name>-blink.png that differ from it
only at the mouth and at the eyes (face-frames.py's mask). All are redrawn on a grid of 120 x 144 square pixels
(pixel-grid.py), the size they have in a match; 'fine' keeps the 240 x 288 (the newsreel's announcer). 'half' writes only
that frame, from the strip's middle picture.
"""
import importlib.util
import os
import sys

import numpy as np
from PIL import Image


def load(name):
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), name + '.py')
    spec = importlib.util.spec_from_file_location(name.replace('-', '_'), path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


ff, finale, grid = load('face-frames'), load('finale-plates'), load('pixel-grid')
W, H = ff.W, ff.H
COLOURS, ACCENTS, FAR = 64, 10, 26
ROUNDS = 12  # how often the palette settles on the picture
GROW = 3  # the closed eyes reach this far beyond the change, or the open eye's corners stay white
# The eyes sit at least this far above the mouth's middle and no further to its side than this (art px).
EYES_ABOVE, EYES_ASIDE = 30, 62


def eyes_mask(base, blink, mouth):
    """Both eyes: the blobs on the biggest one's height, above the mouth."""
    my, mx = (axis.mean() for axis in np.nonzero(mouth))
    diff = np.abs(blink - base).sum(axis=2) > ff.THRESHOLD
    at = [(np.mean(b, axis=0), b) for b in ff.blobs(diff) if len(b) >= ff.MIN_BLOB]
    at = [(c, b) for c, b in at if c[0] < my - EYES_ABOVE and abs(c[1] - mx) <= EYES_ASIDE]
    mask = np.zeros((H, W), bool)
    if not at:
        return mask
    level = max(at, key=lambda x: len(x[1]))[0][0]
    for c, b in at:
        if abs(c[0] - level) <= ff.REACH_Y:
            mask[tuple(np.transpose(b))] = True
    for _ in range(GROW):
        p = np.pad(mask, 1)
        mask = p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    return mask


def settle(pal, picture):
    """Moves the palette's colours to the middle of the pixels they stand for: skin stays skin, cloth stays cloth."""
    px = np.unique(np.asarray(picture).reshape(-1, 3), axis=0, return_counts=True)
    colour, weight = px[0].astype(float), px[1].astype(float)
    at = np.array(pal.getpalette()[:3 * COLOURS], float).reshape(-1, 3)
    for _ in range(ROUNDS):
        near = ((colour[:, None] - at[None]) ** 2).sum(-1).argmin(1)
        full = np.bincount(near, weight, COLOURS)
        mean = np.stack([np.bincount(near, weight * colour[:, i], COLOURS) for i in range(3)], 1) / np.maximum(full, 1)[:, None]
        at = np.where(full[:, None] > 0, mean, at)
    out = Image.new('P', (1, 1))
    at = at.round().astype(int)
    out.putpalette(np.vstack([at, np.repeat(at[:1], 256 - COLOURS, 0)]).ravel().tolist())  # no black beyond the 64
    return out


def write(img, pal, path):
    """Saves with the palette's 64 colours, not the 256 PIL pads them to."""
    img.putpalette(pal.getpalette()[:3 * COLOURS])
    img.save(path, optimize=True)


def save(pal, edit, mask, path):
    quant = Image.fromarray(edit.astype('uint8'), 'RGB').quantize(palette=pal, dither=Image.Dither.NONE)
    img = Image.fromarray(np.where(mask, np.asarray(quant), np.asarray(pal)).astype('uint8'), 'P')
    write(img, pal, path)
    print(f'{os.path.basename(path)}: {int(mask.sum())} px changed')


def main(strip, name, out, *options):
    only, fine = ('half' if 'half' in options else None), 'fine' in options
    finale.COLOURS, finale.ACCENT = COLOURS, FAR
    im = Image.open(strip).convert('RGB')
    if im.size != (3 * W, H):
        sys.exit(f'{strip}: {im.size}, not {(3 * W, H)}')
    base, talk, blink = (np.asarray(im.crop((i * W, 0, (i + 1) * W, H))).astype(int) for i in range(3))
    path = os.path.join(out, name)
    mouth = ff.face_mask(base, talk, None)
    eyes = eyes_mask(base, blink, mouth)
    if not fine:
        im, base, talk, blink = grid.redraw(im), *(grid.redraw(a) for a in (base, talk, blink))
        mouth, eyes = grid.whole_cells(mouth), grid.whole_cells(eyes)
    if only is None:
        colours = settle(finale.shared_palette(im, ACCENTS), im)
        write(im.crop((0, 0, W, H)).quantize(palette=colours, dither=Image.Dither.NONE), colours, path + '.png')
    pal = Image.open(path + '.png')
    save(pal, talk, mouth, f'{path}-{only or "talk"}.png')
    if only is None:
        save(pal, blink, eyes, path + '-blink.png')


if __name__ == '__main__':
    main(*sys.argv[1:6])
