"""Worn military paint (doc 121). `worn_paint` is the paint of buildings and props; `unit_paint` is a unit's paint,
rendered neutral grey so the game can tint it with any camouflage scheme, worn by one of five levels."""
import os

from kit import materials as M

def _edges(t, radius=0.05):
    """1 on rubbed edges: where the Bevel node's rounded normal leaves the true normal."""
    bev = t.node('ShaderNodeBevel', samples=8)
    bev.inputs['Radius'].default_value = radius
    geo = t.node('ShaderNodeNewGeometry')
    dot = t.node('ShaderNodeVectorMath', operation='DOT_PRODUCT')
    t.links.new(bev.outputs['Normal'], dot.inputs[0])
    t.links.new(geo.outputs['Normal'], dot.inputs[1])
    return t.ramp(dot, 'Value', [(0.80, (1, 1, 1, 1)), (0.995, (0, 0, 0, 1))])


def _seams(t, scale):
    """Bolted panels: Fac is 1 on the seams, Color a random grey per panel."""
    br = t.node('ShaderNodeTexBrick', offset=0.5, squash=1.0)
    br.inputs['Scale'].default_value = scale
    br.inputs['Mortar Size'].default_value = 0.008
    br.inputs['Bias'].default_value = 0.0
    br.inputs['Color1'].default_value = (0.0, 0.0, 0.0, 1)
    br.inputs['Color2'].default_value = (1.0, 1.0, 1.0, 1)
    br.inputs['Mortar'].default_value = (0.5, 0.5, 0.5, 1)
    br.inputs['Brick Width'].default_value = 0.9
    br.inputs['Row Height'].default_value = 0.45
    t.link(t.coords(), 'Object', br, 'Vector')
    return br


def worn_paint(name, base, wear=0.5, rust=0.35, dust=0.6, panels=True):
    """Military paint: mottled base, sun-bleached rubbed edges chipped to dark primer, panel seams, grime in the
    creases, rain streaks, rust, dust rising from below, scratches."""
    t = M.Tree(name)
    t.mat['dusted'] = True  # the paint carries its own dust (doc 151)
    mottle = t.ramp(t.noise(1.8, 3.0), 'Fac', [(0.35, (0, 0, 0, 1)), (0.65, (1, 1, 1, 1))])
    col = t.mix(t.rgb(base), 'Color', t.rgb(tuple(c * 0.82 for c in base)), 'Color', mottle, 'Color')
    edge = _edges(t)
    col = t.mix(col, 'Result', t.rgb(tuple(min(1.0, c * 1.45 + 0.05) for c in base)), 'Color', edge, 'Color')
    chips = M._mask(t, t.noise(12.0, 8.0, 0.7), 'Fac', 0.56 - wear * 0.2, 0.58 - wear * 0.2)
    chipped = t.mix(edge, 'Color', chips, 'Color', blend='MULTIPLY')
    col = t.mix(col, 'Result', t.rgb((0.12, 0.11, 0.1)), 'Color', chipped, 'Result')
    if panels:
        seams = _seams(t, 1.0)
        tint = t.ramp(seams, 'Color', [(0.0, (0.9, 0.9, 0.9, 1)), (1.0, (1.06, 1.06, 1.06, 1))])
        col = t.mix(col, 'Result', tint, 'Color', blend='MULTIPLY')
        col = t.mix(col, 'Result', t.rgb(tuple(c * 0.55 for c in base)), 'Color', seams, 'Fac')
        inv = t.node('ShaderNodeMath', operation='SUBTRACT')
        inv.inputs[0].default_value = 1.0
        t.link(seams, 'Fac', inv, 1)
        bump = t.node('ShaderNodeBump', Strength=0.4, Distance=0.015)
        t.link(inv, 'Value', bump, 'Height')
        t.link(bump, 'Normal', t.bsdf, 'Normal')
    ao = t.node('ShaderNodeAmbientOcclusion', samples=8, Distance=0.15)
    grime = M._mask(t, ao, 'AO', 0.25, 0.9)
    col = t.mix(t.rgb((0.06, 0.05, 0.04)), 'Color', col, 'Result', grime, 'Color')
    streak = M._mask(t, t.noise(7.0, 6.0, 0.6, stretch=(1.0, 1.0, 0.12)), 'Fac', 0.55, 0.75)
    col = t.mix(col, 'Result', t.rgb(tuple(c * 0.62 for c in base)), 'Color', streak, 'Color')
    rust_m = M._mask(t, t.noise(5.0, 8.0, 0.75, stretch=(1.0, 1.0, 0.35)), 'Fac', 0.70 - rust * 0.12, 0.74 - rust * 0.12)
    col = t.mix(col, 'Result', t.rgb((0.26, 0.11, 0.04)), 'Color', rust_m, 'Color')
    sep = t.node('ShaderNodeSeparateXYZ')
    t.link(t.coords(), 'Object', sep, 'Vector')
    low = t.ramp(sep, 'Z', [(0.0, (dust, dust, dust, 1)), (0.3, (0, 0, 0, 1))])
    dmask = t.mix(low, 'Color', t.noise(6.0, 5.0), 'Fac', blend='MULTIPLY')
    col = t.mix(col, 'Result', t.rgb((0.55, 0.46, 0.33)), 'Color', dmask, 'Result')
    scratch = M._mask(t, t.noise(40.0, 2.0, 0.5, stretch=(1.0, 0.04, 1.0)), 'Fac', 0.79, 0.8)
    col = t.mix(col, 'Result', t.rgb((0.62, 0.6, 0.55)), 'Color', scratch, 'Color')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    dbg = os.environ.get('RTS_MAT_DEBUG')
    if dbg:
        shown = {'edge': edge, 'chipped': chipped, 'grime': grime, 'streak': streak}[dbg]
        t.link(shown, 'Result' if shown.bl_idname == 'ShaderNodeMix' else 'Color', t.bsdf, 'Base Color')
    rough = t.ramp(chipped, 'Result', [(0.0, (0.7, 0.7, 0.7, 1)), (1.0, (0.45, 0.45, 0.45, 1))])
    t.link(rough, 'Color', t.bsdf, 'Roughness')
    return t.mat


# Unit paint (doc 121): neutral grey under a camo tint the game applies, five wear levels, and the camo mask.

NEUTRAL = (0.62, 0.62, 0.62)
TONE = 0.2158  # the linear value the Standard view transform writes as 128: a pattern's middle tone
WEAR = [  # 0 new, 1 seasoned, 2 experienced, 3 veteran, 4 run-down
    {'chips': 0.0, 'rust': 0.0, 'dust': 0.12, 'streaks': 0.1, 'scratches': 0.0, 'soot': 0.0, 'rough': 0.5},
    {'chips': 0.3, 'rust': 0.1, 'dust': 0.5, 'streaks': 0.35, 'scratches': 0.2, 'soot': 0.0, 'rough': 0.6},
    {'chips': 0.55, 'rust': 0.35, 'dust': 0.7, 'streaks': 0.6, 'scratches': 0.45, 'soot': 0.1, 'rough': 0.65},
    {'chips': 0.8, 'rust': 0.6, 'dust': 0.85, 'streaks': 0.85, 'scratches': 0.75, 'soot': 0.3, 'rough': 0.7},
    {'chips': 1.0, 'rust': 1.0, 'dust': 1.0, 'streaks': 1.0, 'scratches': 0.95, 'soot': 0.7, 'rough': 0.78},
]
LEVELS = len(WEAR)


def _coat(t, base, w):
    """Mottled base; edges rubbed lighter (more with wear); chips to dark primer on edges and, when worn, anywhere."""
    mottle = t.ramp(t.noise(1.8, 3.0), 'Fac', [(0.35, (0, 0, 0, 1)), (0.65, (1, 1, 1, 1))])
    col = t.mix(t.rgb(base), 'Color', t.rgb(tuple(c * 0.82 for c in base)), 'Color', mottle, 'Color')
    edge = _edges(t)
    rub = t.mix(edge, 'Color', t.rgb((0.35 + 0.65 * w['chips'],) * 3), 'Color', blend='MULTIPLY')
    col = t.mix(col, 'Result', t.rgb(tuple(min(1.0, c * 1.3 + 0.05) for c in base)), 'Color', rub, 'Result')
    lo = 0.80 - w['chips'] * 0.4
    chips = M._mask(t, t.noise(12.0, 8.0, 0.7), 'Fac', lo, lo + 0.02)
    on_edge = t.mix(edge, 'Color', chips, 'Color', blend='MULTIPLY')
    lo = 0.82 - w['chips'] * 0.2
    flakes = M._mask(t, t.noise(18.0, 8.0, 0.7), 'Fac', lo, lo + 0.015)
    chipped = t.mix(on_edge, 'Result', flakes, 'Color', blend='LIGHTEN')
    col = t.mix(col, 'Result', t.rgb((0.12, 0.11, 0.1)), 'Color', chipped, 'Result')
    return col, chipped


def _panels(t, col, base):
    seams = _seams(t, 1.0)
    tint = t.ramp(seams, 'Color', [(0.0, (0.9, 0.9, 0.9, 1)), (1.0, (1.06, 1.06, 1.06, 1))])
    col = t.mix(col, 'Result', tint, 'Color', blend='MULTIPLY')
    col = t.mix(col, 'Result', t.rgb(tuple(c * 0.55 for c in base)), 'Color', seams, 'Fac')
    inv = t.node('ShaderNodeMath', operation='SUBTRACT')
    inv.inputs[0].default_value = 1.0
    t.link(seams, 'Fac', inv, 1)
    bump = t.node('ShaderNodeBump', Strength=0.4, Distance=0.015)
    t.link(inv, 'Value', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return col


def _grime(t, col, base, w):
    ao = t.node('ShaderNodeAmbientOcclusion', samples=8, Distance=0.15)
    grime = M._mask(t, ao, 'AO', 0.25, 0.9)
    col = t.mix(t.rgb((0.06, 0.05, 0.04)), 'Color', col, 'Result', grime, 'Color')
    lo = 0.85 - w['streaks'] * 0.3
    streak = M._mask(t, t.noise(7.0, 6.0, 0.6, stretch=(1.0, 1.0, 0.12)), 'Fac', lo, lo + 0.2)
    return t.mix(col, 'Result', t.rgb(tuple(c * 0.62 for c in base)), 'Color', streak, 'Color')


def _weather(t, col, w):
    """Rust, soot, dust from below and bare-metal scratches; each covers the paint, so each lowers the mask's R."""
    lo = 0.72 - w['rust'] * 0.16
    spots = M._mask(t, t.noise(5.0, 8.0, 0.75, stretch=(1.0, 1.0, 0.35)), 'Fac', lo, lo + 0.04)
    lo = 0.75 - w['rust'] * 0.17
    patches = M._mask(t, t.noise(2.2, 6.0, 0.7), 'Fac', lo, lo + 0.05)
    rust = t.mix(spots, 'Color', patches, 'Color', blend='LIGHTEN')
    col = t.mix(col, 'Result', t.rgb((0.32, 0.13, 0.045)), 'Color', rust, 'Result')
    lo = 0.85 - w['soot'] * 0.27
    soot = M._mask(t, t.noise(2.5, 6.0, 0.65), 'Fac', lo, lo + 0.08)
    col = t.mix(col, 'Result', t.rgb((0.025, 0.022, 0.02)), 'Color', soot, 'Color')
    sep = t.node('ShaderNodeSeparateXYZ')
    t.link(t.coords(), 'Object', sep, 'Vector')
    d = w['dust']
    low = t.ramp(sep, 'Z', [(0.0, (d, d, d, 1)), (0.12 + 0.3 * d, (0, 0, 0, 1))])
    patchy = t.ramp(t.noise(6.0, 5.0), 'Fac', [(0.35, (0, 0, 0, 1)), (0.6, (1, 1, 1, 1))])
    dust = t.mix(low, 'Color', patchy, 'Color', blend='MULTIPLY')
    col = t.mix(col, 'Result', t.rgb((0.55, 0.46, 0.33)), 'Color', dust, 'Result')
    lo = 0.99 - w['scratches'] * 0.2
    scratch = M._mask(t, t.noise(40.0, 2.0, 0.5, stretch=(1.0, 0.04, 1.0)), 'Fac', lo, lo + 0.01)
    col = t.mix(col, 'Result', t.rgb((0.62, 0.6, 0.55)), 'Color', scratch, 'Color')
    return col, [(rust, 'Result'), (soot, 'Color'), (dust, 'Result'), (scratch, 'Color')]


def _tones(t, src, out, a, b):
    """Three flat tones: 0 below a, the middle tone up to b, 1 above."""
    r = t.ramp(src, out, [(0.0, (0, 0, 0, 1)), (a, (TONE, TONE, TONE, 1)), (b, (1, 1, 1, 1))])
    r.color_ramp.interpolation = 'CONSTANT'
    return r


def _splinter(t):
    """Angular shards: Voronoi cells on a skewed, stretched space, each cell one of three tones."""
    mp = t.node('ShaderNodeMapping')
    mp.inputs['Rotation'].default_value = (0.3, 0.2, 0.6)
    mp.inputs['Scale'].default_value = (2.4, 0.9, 1.4)
    t.link(t.coords(), 'Object', mp, 'Vector')
    vor = t.node('ShaderNodeTexVoronoi', feature='F1')
    vor.inputs['Scale'].default_value = 1.7
    t.link(mp, 'Vector', vor, 'Vector')
    sep = t.node('ShaderNodeSeparateColor')
    t.link(vor, 'Color', sep, 'Color')
    return _tones(t, sep, 'Red', 0.45, 0.73)


def _mask_out(t, covers):
    """The mask emission: R = the share of clean paint (raised to 2.2, so the Standard transform writes the share as
    the byte), G = the blotch pattern's tone, B = the splinter pattern's tone."""
    cov = None
    for node, out in covers:
        inv = t.node('ShaderNodeMath', operation='SUBTRACT')
        inv.inputs[0].default_value = 1.0
        t.links.new(t._out(node, out), inv.inputs[1])
        if cov is not None:
            both = t.node('ShaderNodeMath', operation='MULTIPLY')
            t.links.new(cov.outputs[0], both.inputs[0])
            t.links.new(inv.outputs[0], both.inputs[1])
            inv = both
        cov = inv
    lin = t.node('ShaderNodeMath', operation='POWER')
    t.links.new(cov.outputs[0], lin.inputs[0])
    lin.inputs[1].default_value = 2.2
    rgb = t.node('ShaderNodeCombineColor')
    t.links.new(lin.outputs[0], rgb.inputs['Red'])
    t.link(_tones(t, t.noise(1.4, 2.0, 0.55), 'Fac', 0.48, 0.545), 'Color', rgb, 'Green')
    t.link(_splinter(t), 'Color', rgb, 'Blue')
    t.link(rgb, 'Color', t.mask, 'Color')


def unit_paint(name, level, panels=True, base=NEUTRAL):
    """A unit's paint: neutral grey for the game's camo tint, worn by `level` (0 new … 4 run-down). A darker `base`
    gives a darker shade of the same camo (cloth under armour)."""
    w = WEAR[level]
    t = M.Tree(name)
    t.mat['dusted'] = True  # the paint carries its own dust (doc 151)
    col, chipped = _coat(t, base, w)
    if panels:
        col = _panels(t, col, base)
    col = _grime(t, col, base, w)
    col, covers = _weather(t, col, w)
    t.link(col, 'Result', t.bsdf, 'Base Color')
    rough = t.ramp(chipped, 'Result', [(0.0, (w['rough'],) * 3 + (1,)), (1.0, (0.45, 0.45, 0.45, 1))])
    t.link(rough, 'Color', t.bsdf, 'Roughness')
    _mask_out(t, [(chipped, 'Result')] + covers)
    return t.mat
