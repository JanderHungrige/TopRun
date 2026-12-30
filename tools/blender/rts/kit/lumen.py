"""The Stewards' look (doc 166): near-black violet hulls with a pearl sheen and hairline scratches, pale violet trim,
one emission colour — magenta — in thin veins, edges and rings; and the shapes that make them: rings held over a
body by nothing, tapered blades and needles, crescents. Units hover: a pose is a bob, a lean and the rings' turn.

Every unit is modelled in cells (no figure scale): +Y forward, +X right, +Z up."""
import math
import random

import bmesh
import bpy

from kit import materials as M
from kit import shapes as S
from kit import twin

MAGENTA = (1.0, 0.04, 0.5)


def hull(name='s_hull'):
    """Glossy violet-black with a thin-film pearl sheen; long hairline scratches a shade lighter."""
    t = M.Tree(name)
    mottle = t.ramp(t.noise(3.0, 4.0, 0.5), 'Fac', [(0.35, (0, 0, 0, 1)), (0.65, (1, 1, 1, 1))])
    col = t.mix(t.rgb((0.03, 0.014, 0.05)), 'Color', t.rgb((0.06, 0.028, 0.095)), 'Color', mottle, 'Color')
    lines = t.ramp(t.noise(60.0, 2.0, 0.5, stretch=(1.0, 14.0, 1.0)), 'Fac', [(0.74, (0, 0, 0, 1)), (0.76, (1, 1, 1, 1))])
    col = t.mix(col, 'Result', t.rgb((0.16, 0.12, 0.2)), 'Color', lines, 'Color')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    b = t.bsdf.inputs
    b['Metallic'].default_value = 0.55
    b['Roughness'].default_value = 0.3
    b['Coat Weight'].default_value = 1.0
    b['Coat Roughness'].default_value = 0.06
    if 'Thin Film Thickness' in b:
        b['Thin Film Thickness'].default_value = 420.0
        b['Thin Film IOR'].default_value = 1.5
    return t.mat


def trim(name='s_trim'):
    """Pale violet-grey metal for edges and inner plates: what keeps a dark unit readable on the sand."""
    mat = M.plain(name, (0.2, 0.16, 0.26), rough=0.28, metal=0.85, noise=0.08)
    return mat


def glow(name='s_glow', strength=1.3, col=MAGENTA):
    """The one emission colour, with a faint flicker of noise so it is not flat."""
    t = M.Tree(name)
    n = t.ramp(t.noise(8.0, 3.0, 0.5), 'Fac', [(0.3, (0.7, 0.7, 0.7, 1)), (0.7, (1, 1, 1, 1))])
    c = t.mix(t.rgb(col), 'Color', n, 'Color', blend='MULTIPLY')
    t.link(c, 'Result', t.bsdf, 'Base Color')
    t.link(c, 'Result', t.bsdf, 'Emission Color')
    t.bsdf.inputs['Emission Strength'].default_value = strength
    t.bsdf.inputs['Roughness'].default_value = 0.2
    return t.mat


def plate(name='s_plate'):
    """The floor plates under buildings: the hull's violet-black, matt enough not to mirror the sky, with a breath of
    the sand in it; kept out of the dust pass, which would bury a plate that lies on the ground."""
    mat = M.plain(name, (0.085, 0.05, 0.085), rough=0.6, metal=0.2, noise=0.2)
    mat['nodust'] = True
    return mat


def materials(prefix='s'):
    return {'hull': hull(f'{prefix}_hull'), 'trim': trim(f'{prefix}_trim'), 'plate': plate(f'{prefix}_plate'), 'glow': glow(f'{prefix}_glow'),
            'core': glow(f'{prefix}_core', 2.6, (1.0, 0.25, 0.7)), 'flash': M.light(f'{prefix}_flash', (1.0, 0.2, 0.7), 8.0)}


def _place(obj, loc, rot):
    obj.location = loc
    obj.rotation_euler = rot
    return obj


def torus(name, radius, tube, loc, mat, parent, rot=(0.0, 0.0, 0.0), seg=40, ring_seg=8):
    """A ring lying in its XY plane."""
    bm = bmesh.new()
    rows = []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        row = []
        for k in range(ring_seg):
            b = 2 * math.pi * k / ring_seg
            r = radius + tube * math.cos(b)
            row.append(bm.verts.new((r * math.cos(a), r * math.sin(a), tube * math.sin(b))))
        rows.append(row)
    for i in range(seg):
        for k in range(ring_seg):
            a, b = rows[i], rows[(i + 1) % seg]
            bm.faces.new((a[k], b[k], b[(k + 1) % ring_seg], a[(k + 1) % ring_seg]))
    obj = S._mesh_object(name, bm, mat, parent)
    S._smooth(obj)
    return _place(obj, loc, rot)


def blade(name, length, width, thick, loc, mat, parent, rot=(0.0, 0.0, 0.0), base=1.0):
    """A diamond-section spike from its base at `loc` to a point `length` up its local Z; `base` < 1 narrows the root."""
    bm = bmesh.new()
    mid = [bm.verts.new(v) for v in ((width, 0, length * 0.3), (0, thick, length * 0.3), (-width, 0, length * 0.3),
                                      (0, -thick, length * 0.3))]
    root = [bm.verts.new((x * base, y * base, 0.0)) for x, y, _ in (v.co for v in mid)]
    tip = bm.verts.new((0, 0, length))
    for k in range(4):
        n = (k + 1) % 4
        bm.faces.new((root[k], root[n], mid[n], mid[k]))
        bm.faces.new((mid[k], mid[n], tip))
    bm.faces.new(list(reversed(root)))
    obj = S._mesh_object(name, bm, mat, parent)
    return _place(obj, loc, rot)


def crescent(name, radius, width, sweep, thick, loc, mat, parent, rot=(0.0, 0.0, 0.0), seg=18):
    """A flat crescent in its XY plane, bulging toward +Y: `sweep` degrees of arc, `width` at the middle, to points."""
    bm = bmesh.new()
    top, bot = [], []
    for i in range(seg + 1):
        a = math.radians(90 - sweep / 2 + sweep * i / seg)
        w = width * math.sin(math.pi * i / seg)
        for r, row in ((radius, top), (radius - w, bot)):
            row.append((r * math.cos(a), r * math.sin(a) - radius * 0.6))
    upper = [bm.verts.new((x, y, thick / 2)) for x, y in top] + [bm.verts.new((x, y, thick / 2)) for x, y in reversed(bot[1:-1])]
    lower = [bm.verts.new((v.co.x, v.co.y, -thick / 2)) for v in upper]
    bm.faces.new(upper)
    bm.faces.new(list(reversed(lower)))
    n = len(upper)
    for k in range(n):
        bm.faces.new((upper[k], upper[(k + 1) % n], lower[(k + 1) % n], lower[k]))
    obj = S._mesh_object(name, bm, mat, parent)
    S._bevel(obj, thick * 0.3, segments=1, angle=40.0)
    return _place(obj, loc, rot)


def halo(prefix, parent, radius, z, mat, studs=3, tilt=0.0, tube=0.018):
    """The family mark: a ring held over the body by nothing, with glowing studs that show it turning. Returns its joint."""
    j = bpy.data.objects.new(f'{prefix}_spin', None)
    bpy.context.scene.collection.objects.link(j)
    j.parent = parent
    j.location = (0, 0, z)
    j.rotation_euler = (math.radians(tilt), 0, 0)
    torus(f'{prefix}_ring', radius, tube, (0, 0, 0), mat['trim'], j)
    torus(f'{prefix}_vein', radius, tube * 0.45, (0, 0, tube * 0.6), mat['glow'], j, seg=40, ring_seg=6)
    for k in range(studs):
        a = 2 * math.pi * k / studs
        S.sphere(f'{prefix}_stud{k}', tube * 1.25, (radius * math.cos(a), radius * math.sin(a), 0), mat['glow'], j, seg=8)
    return j


def hover(model, name, body_z, lean=6.0, bob=0.035):
    """The hover poses every Steward unit shares: walk frames bob and lean into the move, the rings turn a step a
    frame; act0 leans in to aim, act1 shows the shot's flash. Returns the pose index used for the rings' turn."""
    frame = model['frame']
    step = int(name[4]) if name.startswith('walk') else 0
    z = body_z + (bob * math.sin(step * math.pi / 2) if name.startswith('walk') else 0.0)
    pitch = lean if name.startswith('walk') else (-4.0 if name.startswith('act') else 0.0)
    frame.location.z = z
    frame.rotation_euler = (math.radians(pitch), 0, 0)
    for k, ring in enumerate(model.get('rings', [])):
        ring.rotation_euler.z = math.radians((step * 22.5 + k * 40) * (1 if k % 2 == 0 else -1))
    for f in model.get('flashes', []):
        f.hide_render = name != 'act1'
    return step


def beam_flash(name, loc, parent, mat, size=0.06):
    f = S.sphere(name, size, loc, mat['flash'], parent, seg=14)
    f.hide_render = True
    return f



FRAGILE = ('blade', 'ring', 'needle', 'fin', 'crest', 'horn', 'orb')


def pad(r, size, mat, z=0.04):
    """The smooth floor every Steward building stands on: a rounded plate of hull with a magenta seam."""
    S.cyl('pad', size * 0.5, z * 2, (0, 0, z * 0.5), mat['plate'], r, verts=8, bevel=0.02)
    torus('pad_seam', size * 0.47, 0.012, (0, 0, z * 1.5), mat['glow'], r, seg=8, ring_seg=6)


def damage(r, parts, mat, size, seed):
    """Blades and rings knocked askew or gone, cracks of light, shards of hull on the floor."""
    rnd = random.Random(seed)
    for obj in parts:
        if any(k in obj.name for k in FRAGILE):
            if rnd.random() < 0.35:
                obj.hide_render = True
            else:
                obj.rotation_euler.x += rnd.uniform(-0.45, 0.45)
                obj.rotation_euler.y += rnd.uniform(-0.45, 0.45)
    out = []
    for i in range(10):
        a, d = rnd.uniform(0, 2 * math.pi), rnd.uniform(size * 0.2, size * 0.48)
        out.append(blade(f'shard{i}', rnd.uniform(0.08, 0.18), rnd.uniform(0.03, 0.06), 0.012,
                         (math.cos(a) * d, math.sin(a) * d, 0.02), mat['hull'], r, rot=(math.radians(85), 0, a)))
    for i in range(6):
        a, d = rnd.uniform(0, 2 * math.pi), rnd.uniform(0.05, size * 0.3)
        out.append(S.sphere(f'crack{i}', rnd.uniform(0.05, 0.09), (math.cos(a) * d, math.sin(a) * d, rnd.uniform(0.1, 0.6)),
                            mat['core'], r, scale=(1.8, 0.35, 0.25), rot=(0, 0, a), seg=8))
    return parts + out


def shoal(r, mat, size, seed, n=None):
    """What drifts round the second form of a hall: splinters of hull standing on the air, each over its own small light."""
    rnd = random.Random(seed)
    out = []
    n = 4 + round(size) if n is None else n
    for i in range(n):
        a = i * 2 * math.pi / n + twin.DETAIL * 0.8 + rnd.uniform(-0.25, 0.25)
        d, z = size * rnd.uniform(0.38, 0.46), rnd.uniform(0.16, 0.4)
        x, y = math.cos(a) * d, math.sin(a) * d
        out.append(blade(f'splinter{i}', rnd.uniform(0.22, 0.42), rnd.uniform(0.05, 0.09), 0.025, (x, y, z), mat['hull' if i % 2 else 'trim'], r, rot=(rnd.uniform(-0.25, 0.25), rnd.uniform(-0.25, 0.25), a)))
        out.append(S.sphere(f'spark{i}', 0.028, (x, y, z - 0.08), mat['core'], r, seg=8))
    return out


def stones(r, mat, size, seed):
    """What stands before the other sister (doc 250): low stones in a bow, each with a seam of light, and a lens on the ground."""
    rnd = random.Random(seed)
    out = []
    for i in range(3 + round(size)):
        a = -0.35 + i * (math.pi + 0.7) / (2 + round(size)) + rnd.uniform(-0.08, 0.08)
        d, h = size * rnd.uniform(0.43, 0.48), rnd.uniform(0.12, 0.26)
        x, y = math.cos(a) * d, math.sin(a) * d
        if i % 3 == 1:
            out.append(S.sphere(f'lens{i}', 0.1, (x, y, 0.02), mat['trim'], r, scale=(1, 1, 0.3), seg=16))
            out.append(S.sphere(f'lens_core{i}', 0.06, (x, y, 0.035), mat['core'], r, scale=(1, 1, 0.35), seg=12))
        else:
            out.append(blade(f'stone{i}', h * 1.6, 0.09, 0.05, (x, y, -0.02), mat['hull' if i % 2 else 'trim'], r, rot=(rnd.uniform(-0.12, 0.12), rnd.uniform(-0.12, 0.12), a + 1.57)))
            out.append(S.sphere(f'seam{i}', 0.03, (x * 0.94, y * 0.94, 0.05), mat['core'], r, scale=(1.6, 0.5, 0.4), rot=(0, 0, a), seg=8))
    return out


def hall_sheet(name, size, model, height=1.2, sisters=3):
    """A building's items sheet, 'done' and 'damaged' of it and its sisters (doc 250). Its second form (doc 237: turned an
    eighth, a shoal of splinters round it) is the main building's, or kept for later. `model(r, mat)` builds the parts
    facing north and returns them."""
    def setup(damaged, v, detail):
        def run():
            twin.begin(detail)
            r = S.root(name)
            r.rotation_euler.z = math.pi + (math.radians(-24) if v else 0.0) + twin.stance() * 2
            M.set_reference(r)
            mat = materials(name)
            parts = model(r, mat)
            if v or detail == 1:
                parts += shoal(r, mat, size, seed=len(name) + detail)
            elif detail:
                parts += stones(r, mat, size, seed=len(name))
            twin.shades(1.3)
            if damaged:
                damage(r, parts, mat, size, seed=len(name) * 7 + v)
            return (0.0, 0.0, height * 0.4), size + height * 0.9 + 0.4
        return run
    return [twin.items(name, setup, 2, sisters)]
