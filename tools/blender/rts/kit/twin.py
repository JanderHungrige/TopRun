"""Sister pictures of a building (doc 250): the same walls, roof and outline, told apart by details, shades of the same
paints and a slightly other stance. `begin` says which sister is being built; 0 is the building itself and changes nothing.

`kit.camp.put` asks `place` where a loose piece stands and `clears` whether it is left out for others (`kit.around`), `rng`
gives a look its chance, and `shades` shifts the paints when the model stands."""
import math
import random

import bpy

DETAIL = 0
STANCE = (0.0, 2.6, -3.1)  # degrees a sister is turned from the first picture
SPOTS = []  # where loose pieces stand in the model being built: (x, y)
GAPS = []  # where a sister leaves the first picture's loose things out
REFILL = False  # whether this sheet's sisters get surroundings of their own
LOOSE = {'crates', 'crate_open', 'parcels', 'drums', 'drum', 'jerrycans', 'cable_drum', 'tyres', 'bottles', 'water_butt', 'bucket', 'sacks', 'tarp_load',
         'timber', 'pipes', 'scrap', 'washing', 'bench', 'table', 'fire', 'signpost', 'plant', 'football', 'barrow', 'tools'}


def begin(detail, refill=False):
    global DETAIL, REFILL
    DETAIL, REFILL = detail, refill
    SPOTS.clear()
    GAPS.clear()


def clears(fn, x, y, z):
    """Whether a sister leaves this piece out: loose things on the ground, not what belongs to the building."""
    if not (DETAIL and REFILL and z < 0.12 and fn.__name__ in LOOSE):
        return False
    GAPS.append((x, y))
    return True


def rng(seed):
    """A look's own chance: the same for its first picture, another for each sister."""
    return random.Random(seed + DETAIL * 7919)


def stance():
    return math.radians(STANCE[DETAIL % len(STANCE)])


def place(x, y, z, rot, seed):
    """Where a loose piece stands, how it is turned and its seed; pieces up on something move less."""
    SPOTS.append((x, y))
    if not DETAIL:
        return x, y, rot, seed
    rnd = random.Random(seed * 31 + DETAIL)
    move, turn = (0.045, 0.26) if z < 0.12 else (0.012, 0.1)
    return x + rnd.uniform(-move, move), y + rnd.uniform(-move, move), rot + rnd.uniform(-turn, turn), seed + DETAIL * 7919


def swap(fn, kw, seed, families):
    """Sometimes another small piece of the same size; one with options of its own stays."""
    if not DETAIL or kw:
        return fn
    family = next((f for f in families if fn in f), None)
    rnd = random.Random(seed * 17 + DETAIL)
    return rnd.choice(family) if family and rnd.random() < 0.55 else fn


def flip(x, y, z, share=0.35):
    """Whether a small yes or no (a lit window, a shutter) is the other way in this sister."""
    return bool(DETAIL) and random.Random(round(x * 211 + y * 97 + z * 57) * 13 + DETAIL).random() < share


def free_spots(size, n, seed, gap=0.3):
    """Places in front of and beside the building where nothing loose stands yet (the front is +Y)."""
    rnd = random.Random(seed)
    out = []
    for _ in range(160):
        a = rnd.uniform(-0.5, math.pi + 0.5)
        x, y = math.cos(a) * size * rnd.uniform(0.42, 0.5), math.sin(a) * size * rnd.uniform(0.42, 0.5)
        if all(math.hypot(x - u, y - v) > gap for u, v in SPOTS + out):
            out.append((x, y))
            if len(out) == n:
                break
    return out


def shades(k=1.0):
    """Every paint of the model a little warmer or cooler, brighter or more faded; nothing that glows."""
    if not DETAIL:
        return
    for mat in bpy.data.materials:
        nt = mat.node_tree
        bsdf = next((n for n in nt.nodes if n.bl_idname == 'ShaderNodeBsdfPrincipled'), None) if nt else None
        if bsdf is None or bsdf.inputs['Emission Strength'].default_value > 0 or mat.get('shaded'):
            continue
        mat['shaded'] = True
        rnd = random.Random(sum(map(ord, mat.name.split('.')[0])) * 7 + DETAIL)
        node = nt.nodes.new('ShaderNodeHueSaturation')
        node.inputs['Hue'].default_value = 0.5 + rnd.uniform(-0.018, 0.018) * k
        node.inputs['Saturation'].default_value = 1 + rnd.uniform(-0.24, 0.16) * k
        node.inputs['Value'].default_value = 1 + rnd.uniform(-0.17, 0.2) * k
        sock = bsdf.inputs['Base Color']
        if sock.links:
            nt.links.new(sock.links[0].from_socket, node.inputs['Color'])
        else:
            node.inputs['Color'].default_value = sock.default_value
        nt.links.new(node.outputs['Color'], sock)


def items(name, setup, looks, sisters=3):
    """A sheet's frames: `setup(damaged, look, detail)`. A building with one look in the game shows its sisters; a
    main building or a defence (`sisters` = 1) its looks. The looks not shown are the sheet's `later` frames."""
    def frame(base, v):
        return f'{base}_v{v}' if v else base

    def frames(pairs):
        return [(frame(f, v), setup(d, look, detail)) for v, look, detail in pairs for f, d in (('done', False), ('damaged', True))]
    every = [(v, v, 0) for v in range(looks)]
    if sisters == 1:
        return {'name': name, 'items': frames(every)}
    return {'name': name, 'items': frames([(d, 0, d) for d in range(sisters)]), 'later': frames(every[1:])}
