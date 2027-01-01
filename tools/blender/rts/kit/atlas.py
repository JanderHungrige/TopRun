"""Packs rendered frames into one WebP atlas with a JSON manifest (doc 121).

Directional sheets are cropped to one shared box, so the anchor is the same pixel in every frame; a sheet of
different props crops each frame to itself. A unit's camo masks go into a second, opaque WebP with the same layout."""
import json
import os
import shutil
import subprocess

import bpy
import numpy as np

PAD = 2
MAX_W = 2048
SHADOW_ALPHA_Q = 60  # a shadow pass's alpha quality (doc 151)
ALPHA_MIN = 8  # the shadow catcher leaves a faint haze (alpha 1-2) and denoiser specks; below this is cleared


def load(path):
    """A PNG as (h, w, 4) uint8, top row first."""
    img = bpy.data.images.load(path)
    w, h = img.size
    buf = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(buf)
    bpy.data.images.remove(img)
    arr = (buf.reshape(h, w, 4) * 255.0 + 0.5).astype(np.uint8)[::-1].copy()
    arr[arr[:, :, 3] < ALPHA_MIN] = 0
    arr[_specks(arr[:, :, 3])] = 0
    return arr


def _specks(alpha, strong=24, reach=8):
    """Faint pixels far from anything solid: denoiser specks in empty corners, which would stop the crop."""
    near = alpha >= strong
    for axis in (0, 1):
        grown = near.copy()
        for d in range(1, reach + 1):
            grown[d:] |= near[:-d] if axis == 0 else False
            grown[:-d] |= near[d:] if axis == 0 else False
            if axis == 1:
                grown[:, d:] |= near[:, :-d]
                grown[:, :-d] |= near[:, d:]
        near = grown
    return (alpha > 0) & (alpha < strong) & ~near


def _boxes(n, m):
    """How much each of `n` pixels gives to each of `m` larger ones."""
    a, b = np.arange(m)[:, None] * n / m, np.arange(1, m + 1)[:, None] * n / m
    i = np.arange(n)[None, :]
    return np.clip(np.minimum(b, i + 1) - np.maximum(a, i), 0, 1) * m / n


def shrink(arr, k):
    """A picture at `k` of its size, every new pixel the mean of what it covers (doc 277)."""
    h, w = arr.shape[:2]
    a = arr.astype(np.float32)
    a[:, :, :3] *= a[:, :, 3:] / 255
    down, along = _boxes(h, round(h * k)).astype(np.float32), _boxes(w, round(w * k)).astype(np.float32)
    out = np.stack([down @ a[:, :, c] @ along.T for c in range(4)], -1)
    out[:, :, :3] *= 255 / np.maximum(out[:, :, 3:], 1)
    return np.clip(out + 0.5, 0, 255).astype(np.uint8)


def save_png(arr, path):
    h, w = arr.shape[:2]
    img = bpy.data.images.new('atlas', w, h, alpha=True)
    img.pixels.foreach_set((arr[::-1].astype(np.float32) / 255.0).ravel())
    img.filepath_raw = path
    img.file_format = 'PNG'
    img.save()
    bpy.data.images.remove(img)


def bbox(arr):
    ys, xs = np.nonzero(arr[:, :, 3] > 0)
    if len(xs) == 0:
        return 0, 0, 1, 1
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def _union(boxes):
    return (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))


def _crop(arr, box):
    h, w = arr.shape[:2]
    x0, y0 = max(0, box[0] - PAD), max(0, box[1] - PAD)
    x1, y1 = min(w, box[2] + PAD), min(h, box[3] + PAD)
    return arr[y0:y1, x0:x1], x0, y0


def _shelves(sizes):
    """Top-left positions for frames laid out in rows no wider than MAX_W."""
    pos, x, y, row_h, width = [], 0, 0, 0, 0
    for w, h in sizes:
        if x > 0 and x + w > MAX_W:
            x, y, row_h = 0, y + row_h, 0
        pos.append((x, y))
        x += w
        row_h = max(row_h, h)
        width = max(width, x)
    return pos, width, y + row_h


def _webp(png, out, alpha_q=100, q=88):
    """Lossy colour at quality q (less for a busy ground: the jungle's, doc 224); lossless alpha unless the sheet asks
    less (a net's holes and tufts, a trench's rim: doc 182)."""
    cwebp = shutil.which('cwebp') or '/opt/homebrew/bin/cwebp'
    subprocess.run([cwebp, '-quiet', '-q', str(q), '-alpha_q', str(alpha_q), '-m', '6', '-sharp_yuv', png, '-o', out],
                   check=True)


def _webp_shadow(png, out):
    """A shadow pass: black, so only its alpha counts, and that is soft. Lossy alpha at 60 is off by at most about 13
    of 255, under 3 % on screen once the layer is laid down at the world's opacity, and a third of the size."""
    cwebp = shutil.which('cwebp') or '/opt/homebrew/bin/cwebp'
    subprocess.run([cwebp, '-quiet', '-q', '88', '-alpha_q', str(SHADOW_ALPHA_Q), '-alpha_filter', 'best', '-m', '6', png, '-o', out],
                   check=True)


def _webp_mask(png, out):
    """Lossless, no alpha: lossy WebP would blur the three data channels into each other (4:2:0 chroma)."""
    cwebp = shutil.which('cwebp') or '/opt/homebrew/bin/cwebp'
    subprocess.run([cwebp, '-quiet', '-z', '9', '-noalpha', png, '-o', out], check=True)


def _snap(mask, alpha):
    """R (clean paint) to 16 steps, G and B (pattern tones) to 0 / 128 / 255; nothing where the frame is empty."""
    out = np.zeros_like(mask)
    out[:, :, 0] = (np.round(mask[:, :, 0] / 17.0) * 17).astype(np.uint8)
    for c in (1, 2):
        v = mask[:, :, c]
        out[:, :, c] = np.where(v < 64, 0, np.where(v < 192, 128, 255)).astype(np.uint8)
    out[:, :, 3] = 255
    out[alpha == 0, :3] = 0
    return out


def _pack_shadows(shadows, crops, pos, width, height, out_base, bleed=0):
    """The shadow passes (doc 151) cropped and placed exactly like their frames, black with the shadow in alpha."""
    atlas = np.zeros((height, width, 4), dtype=np.uint8)
    for sh, (img, x0, y0), (px, py) in zip(shadows, crops, pos):
        h, w = img.shape[:2]
        atlas[py - bleed:py + h + bleed, px - bleed:px + w + bleed, 3] = np.pad(sh[y0:y0 + h, x0:x0 + w, 3], bleed, mode='edge')
    png = out_base + '.shadow.png'
    save_png(atlas, png)
    _webp_shadow(png, out_base + '.shadow.webp')
    os.remove(png)
    return os.path.basename(out_base) + '.shadow.webp'


def _pack_masks(entries, crops, pos, width, height, out_base):
    """The masks cropped and placed exactly like their frames; returns the mask image's file name."""
    atlas = np.zeros((height, width, 4), dtype=np.uint8)
    atlas[:, :, 3] = 255
    for e, (img, x0, y0), (px, py) in zip(entries, crops, pos):
        h, w = img.shape[:2]
        mask = load(e['mask'])[y0:y0 + h, x0:x0 + w]
        atlas[py:py + h, px:px + w] = _snap(mask, img[:, :, 3])
    png = out_base + '.mask.png'
    save_png(atlas, png)
    _webp_mask(png, out_base + '.mask.webp')
    os.remove(png)
    return os.path.basename(out_base) + '.mask.webp'


def pack(entries, out_base, uniform, meta, alpha_q=100, q=88, bleed=0):
    """`bleed`: a border of each frame's own edge pixels round it, for frames laid edge to edge (the terrain): the lossy
    colour would else mix the atlas's black gaps into their edges, a dark hairline between two tiles (doc 241). entries: [{'path', 'ax', 'ay', 'name'?}] -> <out_base>.webp + <out_base>.json; returns the manifest."""
    arrays = [e['picture'] if 'picture' in e else load(e['path']) for e in entries]
    shadows = [load(e['shadow']) for e in entries] if all('shadow' in e for e in entries) else None
    boxes = [bbox(a) for a in arrays]
    if shadows:
        boxes = [_union([b, bbox(s)]) if s[:, :, 3].any() else b for b, s in zip(boxes, shadows)]
    for a, b, e in zip(arrays, boxes, entries):
        h, w = a.shape[:2]
        if a[:, :, 3].min() == 0 and (b[0] == 0 or b[1] == 0 or b[2] == w or b[3] == h):
            print(f'WARNING {e.get("name") or os.path.basename(e["path"])}: the picture touches the frame edge {b} of {w}x{h}')
    if uniform:
        u = _union(boxes)
        boxes = [u] * len(boxes)
    crops = [_crop(a, b) for a, b in zip(arrays, boxes)]
    pos, width, height = _shelves([(c[0].shape[1] + 2 * bleed, c[0].shape[0] + 2 * bleed) for c in crops])
    pos = [(x + bleed, y + bleed) for x, y in pos]
    atlas = np.zeros((height, width, 4), dtype=np.uint8)
    frames = []
    for (img, x0, y0), (px, py), e in zip(crops, pos, entries):
        h, w = img.shape[:2]
        atlas[py - bleed:py + h + bleed, px - bleed:px + w + bleed] = np.pad(img, ((bleed, bleed), (bleed, bleed), (0, 0)), mode='edge')
        frame = {'x': px, 'y': py, 'w': w, 'h': h, 'ax': round(e['ax'] - x0, 1), 'ay': round(e['ay'] - y0, 1)}
        if 'name' in e:
            frame['name'] = e['name']
        frames.append(frame)
    png = out_base + '.png'
    save_png(atlas, png)
    _webp(png, out_base + '.webp', alpha_q, q)
    os.remove(png)
    manifest = {'image': os.path.basename(out_base) + '.webp', 'width': width, 'height': height, 'frames': frames, **meta}
    if all('mask' in e for e in entries):
        manifest['mask'] = _pack_masks(entries, crops, pos, width, height, out_base)
    if shadows:
        manifest['shadow'] = _pack_shadows(shadows, crops, pos, width, height, out_base, bleed)
    with open(out_base + '.json', 'w') as f:
        json.dump(manifest, f, indent=1)
    return manifest
