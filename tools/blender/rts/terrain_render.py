"""Renders a map's terrain (doc 186): cliffs, ramps, canyons, rivers and fords from the game's export, in chunks of
8 x 8 cells with their shadows, packed into src/assets/rts/terrain/<map> (a match loads only its own map's sheet).

  blender --background --factory-startup --python tools/blender/rts/terrain_render.py -- <map> [--preview PNG
      --region x0,y0,x1,y1] [--samples N] [--px N] [--out DIR] [--world desert|jungle]

A preview renders the given cell box (beauty and, beside it, _shadow) without packing. A jungle map (its export's
"world") renders the jungle's basalt, mud and creepers (doc 224); --world overrides it; the desert is the default.
"""
import argparse
import os
import random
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
MARGIN = 24  # pixels rendered round a chunk and cut off, so neighbours meet without a seam


def _args():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument('map')
    p.add_argument('--preview', default=None)
    p.add_argument('--region', default=None)
    p.add_argument('--samples', type=int, default=64)
    p.add_argument('--out', default=None)
    p.add_argument('--px', type=int, default=96)  # pixels a cell: less than the sprites' 128, for the download budget
    p.add_argument('--world', default=None, choices=('desert', 'jungle'))  # else the map's own, else the desert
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


def build(data, kind, level, mats):
    n = data['cells']
    gx, gy, z, masks = HF.heights(kind, level)
    bx, by, bz = HF.to_blender(gx, gy, z)
    verts = np.stack([bx, by, bz], axis=-1).reshape(-1, 3).astype(np.float32)
    attrs = {'gpos': np.stack([gx, -gy, z], axis=-1).reshape(-1, 3), 'fade': masks['fade'].ravel(),
             'gravel': masks['gravel'].ravel()}
    quads, cells, fj, fi = _faces(n)
    k = kind[cells[:, 1], cells[:, 0]]
    way = np.maximum(masks['ramp'][fj, fi], masks['ramp'][fj + 1, fi + 1])
    way = np.where((masks['ramp'][fj, fi] == HF.WALL) | (masks['ramp'][fj + 1, fi + 1] == HF.WALL), HF.WALL, way)
    ramp = (way > 0) & (way != HF.WALL)
    wall = way == HF.WALL
    groups = {
        'cliff': ((k == 'c') & ~ramp) | wall,
        'ramp_ns': way == 1,
        'ramp_ew': way == 2,
        'canyon': (k == 'n') & ~ramp & ~wall,
        'bed': np.isin(k, ['w', 'f']) & ~ramp & ~wall,
        'ground': (k == '.') & ~ramp & ~wall,
    }
    look = {'cliff': 'cliff', 'ramp_ns': 'track_ns', 'ramp_ew': 'track_ew', 'canyon': 'cliff', 'bed': 'bed',
            'ground': 'sand'}
    objs = {name: _mesh(name, verts, quads[sel], attrs, mats[look[name]]) for name, sel in groups.items() if sel.any()}
    if 'canyon' in objs:
        objs['canyon'].data.materials.append(mats['rubble'])
        _floor_slots(objs['canyon'])
    _water(kind, z, mats, objs)
    _scree(kind, z, mats, n)
    return objs


def _floor_slots(obj):
    """A canyon's floor (its deepest part) gets the rubble."""
    me = obj.data
    gz = np.zeros(len(me.vertices) * 3, dtype=np.float32)
    me.attributes['gpos'].data.foreach_get('vector', gz)
    loops = np.zeros(len(me.loops), dtype=np.int32)
    me.loops.foreach_get('vertex_index', loops)
    vz = gz.reshape(-1, 3)[loops, 2].reshape(-1, 4).mean(axis=1)
    me.polygons.foreach_set('material_index', (vz < -HF.CANYON * 0.8).astype(np.int32))


def _water(kind, z, mats, objs):
    """The water: a flat sheet at its height over every face of the grid whose bed dips under it in a river or ford
    cell, set where it projects onto its cell."""
    n = kind.shape[0]
    quads, cells, fj, fi = _faces(n)
    k = kind[cells[:, 1], cells[:, 0]]
    low = np.minimum(np.minimum(z[fj, fi], z[fj + 1, fi + 1]), np.minimum(z[fj + 1, fi], z[fj, fi + 1]))
    sel = np.isin(k, ['w', 'f']) & (low < HF.WATER + 0.01)
    if not sel.any():
        return
    gx, gy = HF.sample_grid(n)
    wz = np.full(gx.shape, HF.WATER)
    bx, by, bz = HF.to_blender(gx, gy, wz)
    verts = np.stack([bx, by, bz], axis=-1).reshape(-1, 3).astype(np.float32)
    gpos = np.stack([gx, -gy, wz], axis=-1).reshape(-1, 3)
    objs['water'] = _mesh('water', verts, quads[sel], {'gpos': gpos}, mats['water'])


def _stone_mesh(seed):
    import bmesh
    rnd = random.Random(seed)
    bm = bmesh.new()
    for _ in range(16):
        bm.verts.new((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-0.6, 0.8)))
    bmesh.ops.convex_hull(bm, input=bm.verts)
    me = bpy.data.meshes.new(f'stone{seed}')
    bm.to_mesh(me)
    bm.free()
    return me


def _scree(kind, z, mats, n):
    """Fallen stones at the foot of every south cliff and on canyon floors."""
    rnd = random.Random(186)
    meshes = [_stone_mesh(i) for i in range(6)]
    for m in meshes:
        m.materials.append(mats['stone'])
    spots = []
    for y in range(n - 1):
        for x in range(n):
            if kind[y, x] == 'c' and kind[y + 1, x] == '.':
                spots += [(x + rnd.random(), y + 1 + rnd.uniform(0.02, 0.25), rnd.uniform(0.05, 0.13)) for _ in range(4)]
            if kind[y, x] == 'n' and rnd.random() < 0.6:
                spots.append((x + rnd.random(), y + rnd.random(), rnd.uniform(0.08, 0.2)))
    w = n * HF.S + 1
    for k, (gx, gy, s) in enumerate(spots):
        zz = float(z[min(w - 1, round(gy * HF.S)), min(w - 1, round(gx * HF.S))])
        bx, by, bz = HF.to_blender(gx, gy, zz)
        obj = bpy.data.objects.new(f'scree{k}', meshes[k % 6])
        bpy.context.scene.collection.objects.link(obj)
        obj.location = (bx, by, bz + s * 0.2)
        obj.scale = (s, s * rnd.uniform(0.7, 1.2), s * 0.7)
        obj.rotation_euler = (0, 0, rnd.uniform(0, 6.3))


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


def _passes(scene, objs, catcher, path, samples):
    """The beauty pass (the ground an unseen floor that bounces light) and the shadow pass (only the ground's caught
    shadow and occlusion)."""
    catcher.is_shadow_catcher = False
    catcher.visible_camera = False
    scene.cycles.samples = samples
    SC.render_to(scene, path)
    for o in bpy.data.objects:
        if o.type == 'MESH' and o is not catcher:
            o.visible_camera = False
    catcher.is_shadow_catcher = True
    catcher.visible_camera = True
    scene.cycles.samples = SC.SHADOW_SAMPLES
    SC.render_to(scene, path.replace('.png', '_shadow.png'))
    for o in bpy.data.objects:
        if o.type == 'MESH':
            o.visible_camera = True
    catcher.is_shadow_catcher = False
    catcher.visible_camera = False


def _cut(path, ox, oy, w, h):
    arr = A.load(path)
    A.save_png(arr[oy:oy + h, ox:ox + w].copy(), path)


def _chunks(kind):
    """The 8 x 8 chunks with terrain in them or within a cell of them."""
    n = kind.shape[0]
    feat = kind != '.'
    out = []
    for cy in range(0, n, CHUNK):
        for cx in range(0, n, CHUNK):
            if feat[max(0, cy - 1):cy + CHUNK + 1, max(0, cx - 1):cx + CHUNK + 1].any():
                out.append((cx, cy))
    return out


def main():
    opts = _args()
    started = time.time()
    data, kind, level = HF.load(os.path.join(HERE, 'maps', f'{opts.map}.json'))
    n = data['cells']
    scene = SC.reset()
    scene.render.use_persistent_data = True
    SC.sun(scene)
    world = opts.world or data.get('world') or 'desert'
    mats = TM.all_mats(world)
    objs = build(data, kind, level, mats)
    if world == 'jungle':
        from assets import terrain_jungle
        terrain_jungle.extras(scene, kind, level)
    res = _camera(scene, n, opts.px)
    catcher = objs['ground']
    if opts.preview:
        x0, y0, x1, y1 = [int(v) for v in opts.region.split(',')]
        (px0, py0), (px1, py1) = _px(scene, x0, y0), _px(scene, x1, y1)
        box = tuple(round(v) for v in (px0, py0, px1, py1))
        ox, oy, w, h = _region(scene, box, res, MARGIN)
        _passes(scene, objs, catcher, opts.preview, opts.samples)
        _cut(opts.preview, ox, oy, w, h)
        _cut(opts.preview.replace('.png', '_shadow.png'), ox, oy, w, h)
        print(f'preview {opts.map} {opts.region}: {time.time() - started:.0f} s', flush=True)
        return
    out_dir = opts.out or os.path.join(REPO, 'src', 'assets', 'rts', 'terrain')
    entries = []
    with tempfile.TemporaryDirectory() as tmp:
        for cx, cy in _chunks(kind):
            (px0, py0), (px1, py1) = _px(scene, cx, cy), _px(scene, cx + CHUNK, cy + CHUNK)
            box = tuple(round(v) for v in (px0, py0, px1, py1))
            ox, oy, w, h = _region(scene, box, res, MARGIN)
            path = os.path.join(tmp, f'c{cx}_{cy}.png')
            _passes(scene, objs, catcher, path, opts.samples)
            _cut(path, ox, oy, w, h)
            _cut(path.replace('.png', '_shadow.png'), ox, oy, w, h)
            entries.append({'path': path, 'shadow': path.replace('.png', '_shadow.png'), 'ax': 0.0, 'ay': 0.0,
                            'name': f'{cx},{cy}'})
        A.pack(entries, os.path.join(out_dir, opts.map), uniform=False,
               meta={'dirs': 1, 'pxPerCell': opts.px, 'chunk': CHUNK, 'cells': n}, alpha_q=70)
    print(f'rendered terrain/{opts.map}: {len(entries)} chunks in {time.time() - started:.0f} s', flush=True)


main()
