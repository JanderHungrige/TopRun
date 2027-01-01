"""The commander's buildings as small pictures for the panel's tiles (doc 246): army_buildings.webp and .json.

  python dev/building-icons.py        (needs Pillow)

Put together from the buildings' own sheets, so a menu does not load every big sheet: the finished frame, a defence with
its gun mounted (turned to the south-east), a line as a short run. Run it again after a building was rendered anew."""
import json
import os

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ARMY = os.path.join(HERE, '..', 'src', 'assets', 'rts', 'army')
PX = 132  # the longer side of a picture
GUN_DIR = 6  # of sixteen, clockwise from north
WHOLE = ['hq', 'generator', 'quarters', 'pump', 'barracks', 'depot', 'armoury', 'lab', 'airfield', 'net', 'bunker', 'heater', 'brazier']
GUNS = ['mg', 'tower', 'flak']
ROW = 0.643  # how far a cell to the south lies below, in cells (the camera looks down at 40 degrees)
RUNS = {  # (frame, cells to the east, cells to the south), the farther ones first
    'fence': [('r6', 0, 0), ('r10', 1, 0), ('r5', 0, 1)], 'wall': [('r10', 0, 0), ('r10', 1, 0)],
    'sandbags': [('r6', 0, 0), ('r12', 1, 0), ('r5', 0, 1), ('r9', 1, 1)],
    'trench': [('m6', 0, 0), ('m12', 1, 0), ('m1', 0, 1), ('m1', 1, 1)], 'gate': [('ew_closed', 0, 0)],
}


def sheet(name):
    with open(os.path.join(ARMY, name + '.json')) as f:
        return json.load(f), Image.open(os.path.join(ARMY, name + '.webp')).convert('RGBA')


def frame(name, which):
    """A frame's picture and its anchor, by name or index."""
    meta, img = sheet(name)
    f = meta['frames'][which] if isinstance(which, int) else next(f for f in meta['frames'] if f.get('name') == which)
    return img.crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h'])), f['ax'], f['ay'], meta['pxPerCell']


def compose(parts):
    """Pictures laid over each other by their anchors: (image, ax, ay, dx, dy) with the shift in pixels."""
    size = 1600
    out = Image.new('RGBA', (size, size))
    for img, ax, ay, dx, dy in parts:
        layer = Image.new('RGBA', (size, size))
        layer.paste(img, (round(size / 2 - ax + dx), round(size / 2 - ay + dy)))
        out = Image.alpha_composite(out, layer)
    return out.crop(out.getchannel('A').point(lambda a: 255 if a > 12 else 0).getbbox())


def picture(kind):
    if kind in RUNS:
        return compose([(img, ax, ay, dx * px, dy * px * ROW) for n, dx, dy in RUNS[kind] for img, ax, ay, px in [frame(kind, n)]])
    parts = [(*frame(kind, 'done')[:3], 0, 0)]
    if kind in GUNS:
        parts.append((*frame(kind + '_gun', GUN_DIR)[:3], 0, 0))
    return compose(parts)


def main():
    kinds = WHOLE + GUNS + list(RUNS)
    cols = 5
    rows = -(-len(kinds) // cols)
    atlas = Image.new('RGBA', (cols * PX, rows * PX))
    frames = []
    for i, kind in enumerate(kinds):
        img = picture(kind)
        k = (PX - 4) / max(img.size)
        img = img.resize((max(1, round(img.width * k)), max(1, round(img.height * k))), Image.LANCZOS)
        x, y = (i % cols) * PX + 2, (i // cols) * PX + 2
        atlas.paste(img, (x, y))
        frames.append({'name': kind, 'x': x, 'y': y, 'w': img.width, 'h': img.height, 'ax': round(img.width / 2, 1), 'ay': float(img.height)})
    atlas.save(os.path.join(ARMY, 'army_buildings.webp'), quality=88, method=6, exact=False)
    meta = {'image': 'army_buildings.webp', 'width': atlas.width, 'height': atlas.height, 'dirs': 1, 'pxPerCell': 128, 'frames': frames}
    with open(os.path.join(ARMY, 'army_buildings.json'), 'w') as f:
        json.dump(meta, f, separators=(',', ':'))
    print(len(kinds), 'pictures,', os.path.getsize(os.path.join(ARMY, 'army_buildings.webp')) // 1024, 'kB')


main()
