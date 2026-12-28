"""Flags sprite-sheet frames much darker than the rest of their sheet (doc 151).

  blender --background --factory-startup --python tools/blender/rts/darkframes.py -- src/assets/rts/army/*.json

A render once came out with ten frames in a row of near-black legs; a second render was fine. Run this after a long
render: for each sheet it prints the median share of near-black opaque pixels and the frames well above it. Damage
frames of buildings and walls are darker on purpose and show up too.
"""
import json
import os
import sys

import bpy
import numpy as np

BLACK = 0.06  # a pixel's mean channel below this counts as near-black
MARGIN = 0.08  # flagged when its share of near-black pixels is this much above the sheet's median


def shares(js):
    m = json.load(open(js))
    img = bpy.data.images.load(os.path.join(os.path.dirname(os.path.abspath(js)), m['image']))
    w, h = img.size
    px = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    px = px.reshape(h, w, 4)[::-1]
    out = []
    for f in m['frames']:
        c = px[f['y']:f['y'] + f['h'], f['x']:f['x'] + f['w']]
        opaque = c[:, :, 3] > 0.9
        dark = opaque & (c[:, :, :3].mean(axis=2) < BLACK)
        out.append(float(dark.sum()) / max(1, int(opaque.sum())))
    return out


for js in sys.argv[sys.argv.index('--') + 1:]:
    s = shares(js)
    med = float(np.median(s))
    bad = [(i, round(v, 3)) for i, v in enumerate(s) if v > med + MARGIN]
    print(f'{os.path.basename(js)}: median {med:.3f}, flagged {bad if bad else "none"}')
