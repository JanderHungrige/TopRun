"""Renders a map's terrain (docs 186, 241): cliffs, ramps, canyons, rivers and fords from the game's export, in chunks of
8 x 8 cells with their shadows, packed into src/assets/rts/terrain/<map> (a match loads only its own map's sheet).

  blender --background --factory-startup --python tools/blender/rts/terrain_render.py -- <map> [--rim] [--preview PNG
      --region x0,y0,x1,y1] [--samples N] [--px N] [--out DIR] [--world desert|jungle|steppe|winter]

A preview renders the given cell box (beauty and, beside it, _shadow) without packing. A jungle map (its export's
"world") renders the jungle's basalt, mud and creepers (doc 224), a steppe map its clay banks, grass and railway (doc 266), a winter map its slate under snow (doc 273); --world overrides it; the desert is the default.
The map always stands in the land beyond its edge (doc 254; the export's padded grid), so walls out there throw their
shadow in and the light falls as if the land went on. --rim renders that land itself, <map>_rim: the ring of chunks round
the map, named in the map's own cells (so from -8 on). A preview's region counts in the padded grid.
"""
import argparse
import importlib
import os
import sys
import tempfile
import time

import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from kit import atlas as A  # noqa: E402
from kit import heightfield as HF  # noqa: E402
from kit import scene as SC  # noqa: E402
from assets import terrain_mats as TM  # noqa: E402

REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
CHUNK = 8
RIM = 8  # cells beyond the map's edge (src/data/rts/rims.ts)
MARGIN = 24  # pixels rendered round a chunk and cut off, so neighbours meet without a seam


def _args():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument('map')
    p.add_argument('--rim', action='store_true')
    p.add_argument('--preview', default=None)
    p.add_argument('--region', default=None)
    p.add_argument('--samples', type=int, default=64)
    p.add_argument('--out', default=None)
    p.add_argument('--px', type=int, default=None)  # pixels a cell: 96, less than the sprites' 128 (the rim 64)
    p.add_argument('--world', default=None, choices=('desert', 'jungle', 'steppe', 'winter'))  # else the map's own, else the desert
    return p.parse_args(argv)


def _mesh(name, verts, faces, attrs, mat):
    """One object from the shared sample grid: its quads, the grid's points (unused ones are dropped) and the points'
    attributes ({name: array}, a vector or a float per point)."""
    used = np.unique(faces)
    remap = np.full(len(verts), -1, dtype=np.int32)
    remap[used] = np.arange(len(used), dtype=np.int32)
    faces = remap[faces]
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(used))
    me.vertices.foreach_set('co', verts[used].ravel())
    me.loops.add(len(faces) * 4)
    me.loops.foreach_set('vertex_index', faces.ravel())
    me.polygons.add(len(faces))
    me.polygons.foreach_set('loop_start', np.arange(0, len(faces) * 4, 4, dtype=np.int32))
    me.polygons.foreach_set('loop_total', np.full(len(faces), 4, dtype=np.int32))
    for key, arr in attrs.items():
        vec = arr.ndim == 2
        attr = me.attributes.new(key, 'FLOAT_VECTOR' if vec else 'FLOAT', 'POINT')
        attr.data.foreach_set('vector' if vec else 'value', arr[used].astype(np.float32).ravel())
    me.update(calc_edges=True)
    me.validate()
    me.polygons.foreach_set('use_smooth', np.ones(len(faces), dtype=bool))
    me.set_sharp_from_angle(angle=np.radians(55))  # broken rock keeps its edges
    me.materials.append(mat)
    obj = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def _faces(n):
    """The sample grid's quads (counter-clockwise seen from above in Blender, whose y runs north) and their cells."""
    w = n * HF.S + 1
    j, i = np.mgrid[0:n * HF.S, 0:n * HF.S]
    a = j * w + i
    quads = np.stack([a + w, a + w + 1, a + 1, a], axis=-1).reshape(-1, 4).astype(np.int32)
    cells = np.stack([i // HF.S, j // HF.S], axis=-1).reshape(-1, 2)
    return quads, cells, j.ravel(), i.ravel()


def _face_max(a, fj, fi):
    return np.maximum(np.maximum(a[fj, fi], a[fj + 1, fi + 1]), np.maximum(a[fj + 1, fi], a[fj, fi + 1]))


def _groups(masks, fj, fi):
    """Which faces of the grid are drawn as what: rock, ramps, a canyon's floor, a river's bed, and the ground that only
    catches shadows (it lies under everything that is not quite opaque, too)."""
    way = _face_max(masks['way'], fj, fi)
    seen = _face_max(masks['fade'], fj, fi) > 0.01
    solid = _face_max(masks['fade'], fj, fi) > 0.96  # what casts a shadow (terrain_mats) never lies on the ground itself
    river = _face_max(masks['river'].astype(int), fj, fi) > 0
    deep = _face_max(masks['deep'].astype(int), fj, fi) > 0
    canyon = _face_max(masks['canyon'].astype(int), fj, fi) > 0
    rock = seen & (way == 0) & ~river
    return {'cliff': rock & ~deep, 'rubble': rock & deep, 'ramp_ns': seen & (way == 1) & ~river,
            'ramp_ew': seen & (way == 2) & ~river, 'bed': seen & river, 'ground': ~solid & ~canyon}


LOOK = {'cliff': 'cliff', 'rubble': 'rubble', 'ramp_ns': 'track_ns', 'ramp_ew': 'track_ew', 'bed': 'bed', 'ground': 'sand'}


def build(kind, level, mats, near, clay=False):
    """The terrain's meshes by name (only those `near` what is rendered), and its height field for what stands on it."""
    n = kind.shape[0]
    land, z, masks = HF.heights(kind, level, RIM, clay)
    gx, gy = land.gx, land.gy
    attrs = {'gpos': np.stack([land.mx, -land.my, z], axis=-1).reshape(-1, 3)}
    attrs.update({k: masks[k].ravel() for k in ('fade', 'gravel', 'stone', 'tone')})
    quads, cells, fj, fi = _faces(n)
    if near is not None:
        here = near(cells[:, 0], cells[:, 1])
        quads, fj, fi = quads[here], fj[here], fi[here]
    objs = {}
    for name, sel in _groups(masks, fj, fi).items():
        if not sel.any():
            continue
        lift = -0.006 if name == 'ground' else 0.0
        verts = np.stack(HF.to_blender(gx, gy, z + lift), axis=-1).reshape(-1, 3).astype(np.float32)
        objs[name] = _mesh(name, verts, quads[sel], attrs, mats[LOOK[name]])
    _water(land, z, masks, mats, objs, quads, fj, fi)
    return objs, (land, z, masks)


def _water(land, z, masks, mats, objs, quads, fj, fi):
    """The water: a flat sheet at its height over every face of a river whose bed dips under it, set where it projects
    onto its cell."""
    low = -_face_max(-z, fj, fi)
    sel = (_face_max(masks['river'].astype(int), fj, fi) > 0) & (low < HF.WATER + 0.01)
    if not sel.any():
        return
    wz = np.full(land.gx.shape, HF.WATER)
    verts = np.stack(HF.to_blender(land.gx, land.gy, wz), axis=-1).reshape(-1, 3).astype(np.float32)
    gpos = np.stack([land.mx, -land.my, wz], axis=-1).reshape(-1, 3)
    objs['water'] = _mesh('water', verts, quads[sel], {'gpos': gpos}, mats['water'])


def _camera(scene, n, px):
    res_x = n * px
    res_y = round(n * np.sin(np.radians(SC.PITCH)) * px)
    SC.setup_render(scene, res_x, res_y, 64)
    SC.camera(scene, (n / 2, -n / 2, 0.0), float(n))
    return res_x, res_y


def _px(scene, gx, gy):
    return SC.project(scene, (gx, -gy, 0.0))


def _region(scene, box, res, margin):
    """Renders the pixel box (x0, y0, x1, y1 from the top) with a margin; returns the margin actually added."""
    res_x, res_y = res
    x0, y0, x1, y1 = box
    m0x, m0y = min(margin, x0), min(margin, y0)
    m1x, m1y = min(margin, res_x - x1), min(margin, res_y - y1)
    r = scene.render
    r.use_border = True
    r.use_crop_to_border = True
    r.border_min_x, r.border_max_x = (x0 - m0x) / res_x, (x1 + m1x) / res_x
    r.border_min_y, r.border_max_y = 1 - (y1 + m1y) / res_y, 1 - (y0 - m0y) / res_y
    return m0x, m0y, (x1 - x0), (y1 - y0)


def _shadow_pass(scene, catcher, on):
    """The beauty pass (off): the ground an unseen floor that bounces light. The shadow pass (on): only the ground's caught
    shadow and occlusion. Every switch makes Cycles build the scene anew, so all regions are rendered in one pass, then
    all in the other."""
    for o in bpy.data.objects:
        if o.type == 'MESH' and o is not catcher:
            o.visible_camera = not on
    catcher.is_shadow_catcher = on
    catcher.visible_camera = on


def _render(scene, catcher, res, jobs, samples):
    """Each job (path, pixel box): its picture and its shadow picture (`_shadow`), without the margin."""
    for on in (False, True):
        _shadow_pass(scene, catcher, on)
        scene.cycles.samples = SC.SHADOW_SAMPLES if on else samples
        for path, box in jobs:
            ox, oy, w, h = _region(scene, box, res, MARGIN)
            path = path.replace('.png', '_shadow.png') if on else path
            SC.render_to(scene, path)
            _cut(path, ox, oy, w, h)
    for path, _box in jobs:
        _off_itself(path)


def _cut(path, ox, oy, w, h):
    arr = A.load(path)
    A.save_png(arr[oy:oy + h, ox:ox + w].copy(), path)


def _off_itself(path):
    """Takes the caught shadow away where the terrain itself is drawn: the game lays all shadows over the sheet, and the
    terrain's own light and shade are in its picture already."""
    shadow = path.replace('.png', '_shadow.png')
    top, arr = A.load(path), A.load(shadow)
    arr[..., 3] = arr[..., 3] * (1 - top[..., 3].astype(np.float32) / (255 if top.dtype == np.uint8 else 1))
    A.save_png(arr, shadow)


def _chunks(kind, ring):
    """The 8 x 8 chunks with terrain in them or within a cell of them: the map's own, or with `ring` those round it."""
    n = kind.shape[0]
    feat = kind != '.'
    out = []
    for cy in range(0, n, CHUNK):
        for cx in range(0, n, CHUNK):
            if ring == (0 < cx < n - CHUNK and 0 < cy < n - CHUNK):
                continue
            if feat[max(0, cy - 1):cy + CHUNK + 1, max(0, cx - 1):cx + CHUNK + 1].any():
                out.append((cx, cy))
    return out


def _near(view, n, ring):
    """Which cells of the grid count: a preview's box, the ring round the map or the map itself, each with the three cells
    beside it."""
    if view is not None:
        x0, y0, x1, y1 = view[0] - 3, view[1] - 3, view[2] + 3, view[3] + 3
        return lambda x, y: (x >= x0) & (y >= y0) & (x <= x1) & (y <= y1)
    if ring:
        lo, hi = RIM + 3, n - RIM - 4
        return lambda x, y: (x < lo) | (y < lo) | (x > hi) | (y > hi)
    lo, hi = RIM - 3, n - RIM + 2
    return lambda x, y: (x >= lo) & (y >= lo) & (x <= hi) & (y <= hi)


def _pack(opts, scene, catcher, res, kind, box_of, px):
    """Renders the chunks and packs them into the map's sheet, each named by its north-west cell on the map."""
    name = f'{opts.map}_rim' if opts.rim else opts.map
    out_dir = opts.out or os.path.join(REPO, 'src', 'assets', 'rts', 'terrain')
    with tempfile.TemporaryDirectory() as tmp:
        chunks = _chunks(kind, opts.rim)
        jobs = [(os.path.join(tmp, f'c{cx}_{cy}.png'), box_of(cx, cy, cx + CHUNK, cy + CHUNK)) for cx, cy in chunks]
        _render(scene, catcher, res, jobs, opts.samples)
        entries = [{'path': path, 'shadow': path.replace('.png', '_shadow.png'), 'ax': 0.0, 'ay': 0.0, 'name': f'{cx - RIM},{cy - RIM}'}
                   for (path, _box), (cx, cy) in zip(jobs, chunks)]
        A.pack(entries, os.path.join(out_dir, name), uniform=False,
               meta={'dirs': 1, 'pxPerCell': px, 'chunk': CHUNK, 'cells': kind.shape[0] - 2 * RIM}, alpha_q=70, bleed=8)
    return name, len(entries)


def main():
    opts = _args()
    started = time.time()
    data, kind, level = HF.load(os.path.join(HERE, 'maps', f'{opts.map}.json'), True)
    kind[kind == 'i'] = '.'  # a frozen lake is flat ground here: the game draws its ice (doc 273)
    n, px = kind.shape[0], opts.px or (64 if opts.rim else 96)
    scene = SC.reset()
    scene.render.use_persistent_data = True
    SC.sun(scene)
    world = opts.world or data.get('world') or 'desert'
    mats = TM.all_mats(world)
    view = [int(v) for v in opts.region.split(',')] if opts.preview else None
    near = _near(view, n, opts.rim)
    objs, field = build(kind, level, mats, near, world == 'steppe')
    extras = importlib.import_module(f'assets.terrain_{world}')
    more = {'rail': data.get('rail', ())} if world == 'steppe' else {}
    extras.extras(scene, kind, level, field, mats, near, **more)
    res = _camera(scene, n, px)

    def box_of(x0, y0, x1, y1):
        return tuple(round(v) for v in (*_px(scene, x0, y0), *_px(scene, x1, y1)))

    if opts.preview:
        _render(scene, objs['ground'], res, [(opts.preview, box_of(*view))], opts.samples)
        print(f'preview {opts.map} {opts.region}: {time.time() - started:.0f} s', flush=True)
        return
    name, count = _pack(opts, scene, objs['ground'], res, kind, box_of, px)
    print(f'rendered terrain/{name}: {count} chunks in {time.time() - started:.0f} s', flush=True)


main()
