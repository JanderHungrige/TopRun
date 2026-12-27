"""Materials for the RTS sprites (doc 121): the node-tree helper every material is built with, and gun metal,
rubber, concrete, canvas, glass, lights, rock, burnt metal and fence mesh. Worn paint is in kit/paint.py.

Every material ends in a mix between its surface and a flat emission, switched by one shared node group: the camo
mask pass (doc 121) renders that emission instead — black for everything but unit paint, which writes its mask."""
import bpy

REF = None
MODE_GROUP = 'rts_mode'


def _mode_group():
    """The shared switch: 0 renders surfaces, 1 the mask emission."""
    g = bpy.data.node_groups.get(MODE_GROUP)
    if g is None:
        g = bpy.data.node_groups.new(MODE_GROUP, 'ShaderNodeTree')
        g.interface.new_socket('Value', in_out='OUTPUT', socket_type='NodeSocketFloat')
        out = g.nodes.new('NodeGroupOutput')
        v = g.nodes.new('ShaderNodeValue')
        v.name = 'mode'
        v.outputs[0].default_value = 0.0
        g.links.new(v.outputs[0], out.inputs[0])
    return g


def set_mask_mode(on):
    _mode_group().nodes['mode'].outputs[0].default_value = 1.0 if on else 0.0


def set_reference(obj):
    """Texture space for every material made after this: the model's root, so dust rises from the model's ground and
    the noise sticks to the model when it turns."""
    global REF
    REF = obj


class Tree:
    """A small helper around a material's node tree."""

    def __init__(self, name):
        self.mat = bpy.data.materials.new(name)
        self.mat.use_nodes = True
        self.nodes = self.mat.node_tree.nodes
        self.links = self.mat.node_tree.links
        self.nodes.clear()
        self.out = self.node('ShaderNodeOutputMaterial')
        self.bsdf = self.node('ShaderNodeBsdfPrincipled')
        self.mask = self.node('ShaderNodeEmission', Strength=1.0)
        self.mask.inputs['Color'].default_value = (0.0, 0.0, 0.0, 1.0)
        mode = self.node('ShaderNodeGroup')
        mode.node_tree = _mode_group()
        mix = self.node('ShaderNodeMixShader')
        self.links.new(mode.outputs[0], mix.inputs[0])
        self.links.new(self.bsdf.outputs['BSDF'], mix.inputs[1])
        self.links.new(self.mask.outputs['Emission'], mix.inputs[2])
        self.links.new(mix.outputs[0], self.out.inputs['Surface'])

    def node(self, kind, **inputs):
        n = self.nodes.new(kind)
        for key, value in inputs.items():
            if key in n.inputs:
                n.inputs[key].default_value = value
            else:
                setattr(n, key, value)
        return n

    @staticmethod
    def _out(node, name):
        """A Mix node has three outputs called Result; the colour one is the third."""
        if node.bl_idname == 'ShaderNodeMix' and name == 'Result':
            return node.outputs[2]
        return node.outputs[name]

    def link(self, a, out, b, inp):
        self.links.new(self._out(a, out), b.inputs[inp])

    def coords(self):
        tc = self.node('ShaderNodeTexCoord')
        if REF is not None:
            tc.object = REF
        return tc

    def noise(self, scale, detail=6.0, rough=0.6, stretch=(1.0, 1.0, 1.0), coords='Object'):
        tc = self.coords()
        mp = self.node('ShaderNodeMapping')
        mp.inputs['Scale'].default_value = stretch
        self.link(tc, coords, mp, 'Vector')
        nz = self.node('ShaderNodeTexNoise', Scale=scale, Detail=detail, Roughness=rough)
        self.link(mp, 'Vector', nz, 'Vector')
        return nz

    def ramp(self, src, out, stops):
        """A colour ramp from [(pos, (r, g, b, a)), ...]."""
        r = self.node('ShaderNodeValToRGB')
        el = r.color_ramp.elements
        el[0].position, el[0].color = stops[0]
        el[1].position, el[1].color = stops[-1]
        for pos, col in stops[1:-1]:
            e = el.new(pos)
            e.color = col
        self.link(src, out, r, 'Fac')
        return r

    def mix(self, a, a_out, b, b_out, fac_node=None, fac_out=None, blend='MIX'):
        """A over B by a factor socket (or fully B when no factor is given)."""
        m = self.node('ShaderNodeMix', data_type='RGBA', blend_type=blend)
        if fac_node is None:
            m.inputs[0].default_value = 1.0
        else:
            self.links.new(self._out(fac_node, fac_out), m.inputs[0])
        self.links.new(self._out(a, a_out), m.inputs[6])
        self.links.new(self._out(b, b_out), m.inputs[7])
        return m

    def rgb(self, col):
        n = self.node('ShaderNodeRGB')
        n.outputs[0].default_value = (*col, 1.0)
        return n


def _mask(t, src, out, lo, hi):
    return t.ramp(src, out, [(lo, (0, 0, 0, 1)), (hi, (1, 1, 1, 1))])


def _panel_lines(t, scale=3.2):
    """Bolted panel seams as a bump."""
    tc = t.coords()
    br = t.node('ShaderNodeTexBrick', offset=0.5, squash=1.0)
    br.inputs['Scale'].default_value = scale
    br.inputs['Mortar Size'].default_value = 0.012
    br.inputs['Color1'].default_value = (1, 1, 1, 1)
    br.inputs['Color2'].default_value = (1, 1, 1, 1)
    br.inputs['Mortar'].default_value = (0, 0, 0, 1)
    t.link(tc, 'Object', br, 'Vector')
    bump = t.node('ShaderNodeBump', Strength=0.35, Distance=0.02)
    t.link(br, 'Color', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')


def plain(name, col, rough=0.6, metal=0.0, noise=0.15):
    t = Tree(name)
    c = t.mix(t.rgb(col), 'Color', t.rgb(tuple(x * (1 - noise) for x in col)), 'Color', t.noise(8.0), 'Fac')
    t.link(c, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = rough
    t.bsdf.inputs['Metallic'].default_value = metal
    return t.mat


def gun_metal():
    return plain('gun_metal', (0.16, 0.16, 0.15), rough=0.45, metal=0.85, noise=0.3)


def rubber():
    return plain('rubber', (0.05, 0.05, 0.045), rough=0.85, noise=0.2)


def concrete():
    t = Tree('concrete')
    stains = _mask(t, t.noise(3.0, 6.0, 0.7, stretch=(1, 1, 0.3)), 'Fac', 0.45, 0.65)
    c = t.mix(t.rgb((0.40, 0.38, 0.34)), 'Color', t.rgb((0.24, 0.22, 0.2)), 'Color', stains, 'Color')
    t.link(c, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.9
    _panel_lines(t, scale=1.2)
    return t.mat


def canvas(col=(0.42, 0.36, 0.22)):
    return plain('canvas', col, rough=0.95, noise=0.3)


def glass():
    t = Tree('glass')
    t.bsdf.inputs['Base Color'].default_value = (0.05, 0.08, 0.1, 1)
    t.bsdf.inputs['Roughness'].default_value = 0.08
    t.bsdf.inputs['Metallic'].default_value = 0.6
    return t.mat


def light(name, col, strength=6.0):
    t = Tree(name)
    t.bsdf.inputs['Base Color'].default_value = (*col, 1)
    t.bsdf.inputs['Emission Color'].default_value = (*col, 1)
    t.bsdf.inputs['Emission Strength'].default_value = strength
    return t.mat


def rock(name='rock', col=(0.56, 0.36, 0.2)):
    """Layered sandstone: horizontal strata, cracks darkened, dust on top."""
    t = Tree(name)
    strata = t.noise(3.0, 4.0, 0.5, stretch=(0.25, 0.25, 6.0))
    c = t.ramp(strata, 'Fac', [(0.35, (*[x * 0.55 for x in col], 1)), (0.5, (*col, 1)), (0.65, (*[x * 1.2 for x in col], 1))])
    cracks = _mask(t, t.noise(9.0, 10.0, 0.8), 'Fac', 0.62, 0.68)
    c = t.mix(c, 'Color', t.rgb(tuple(x * 0.35 for x in col)), 'Color', cracks, 'Color')
    geo = t.node('ShaderNodeNewGeometry')
    sep = t.node('ShaderNodeSeparateXYZ')
    t.link(geo, 'Normal', sep, 'Vector')
    top = t.ramp(sep, 'Z', [(0.7, (0, 0, 0, 1)), (0.95, (0.45, 0.45, 0.45, 1))])
    c = t.mix(c, 'Result', t.rgb((0.62, 0.52, 0.38)), 'Color', top, 'Color')
    t.link(c, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.92
    bump = t.node('ShaderNodeBump', Strength=0.6, Distance=0.03)
    t.link(t.noise(14.0, 8.0, 0.7), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return t.mat


def burnt():
    """Scorched metal for wrecks: soot black, heat-blued and rusted patches."""
    t = Tree('burnt')
    n = t.noise(4.0, 8.0, 0.7)
    c = t.ramp(n, 'Fac', [(0.3, (0.04, 0.035, 0.03, 1)), (0.55, (0.12, 0.1, 0.08, 1)), (0.75, (0.3, 0.14, 0.06, 1))])
    t.link(c, 'Color', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.85
    t.bsdf.inputs['Metallic'].default_value = 0.3
    return t.mat


def mesh_fence():
    """Chain-link mesh: a diamond lattice cut out with alpha."""
    t = Tree('fence_mesh')
    tc = t.coords()
    mp = t.node('ShaderNodeMapping')
    mp.inputs['Rotation'].default_value = (1.5708, 0.0, 0.7854)
    t.link(tc, 'Object', mp, 'Vector')
    br = t.node('ShaderNodeTexBrick', offset=0.0, squash=1.0)
    br.inputs['Scale'].default_value = 22.0
    br.inputs['Mortar Size'].default_value = 0.07
    br.inputs['Brick Width'].default_value = 0.5
    br.inputs['Row Height'].default_value = 0.5
    t.link(mp, 'Vector', br, 'Vector')
    t.link(br, 'Fac', t.bsdf, 'Alpha')
    t.bsdf.inputs['Base Color'].default_value = (0.3, 0.29, 0.27, 1)
    t.bsdf.inputs['Metallic'].default_value = 0.8
    t.bsdf.inputs['Roughness'].default_value = 0.5
    return t.mat


# Dust low down (doc 151): every material on a model that does not carry the paint's own dust is mixed toward the
# sand's dust by height above the model's ground — full at the ground, none above DUST_HEIGHT, broken up by noise.
DUST = (0.5, 0.36, 0.22)
DUST_HEIGHT = 0.35
DRIFT_TONE = ((0.52, 0.32, 0.155), (0.6, 0.375, 0.185))  # the ground's mid sand after its ripple and grain shading
SAND_TONES = [(0.3, (0.46, 0.25, 0.11, 1)), (0.55, (0.6, 0.37, 0.18, 1)), (0.78, (0.68, 0.48, 0.28, 1))]


def _principled(mat):
    if mat is None or not mat.use_nodes:
        return None
    return next((n for n in mat.node_tree.nodes if n.bl_idname == 'ShaderNodeBsdfPrincipled'), None)


def _top(obj):
    while obj.parent is not None:
        obj = obj.parent
    return obj


def dust_low(mat, ref):
    """Mixes the material's base colour toward DUST near the ground of `ref` (once per material)."""
    bsdf = _principled(mat)
    if bsdf is None or mat.get('dusted') or mat.get('nodust'):
        return
    nt, sock = mat.node_tree, bsdf.inputs['Base Color']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    tc.object = ref
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    low = nt.nodes.new('ShaderNodeMapRange')
    low.inputs['From Min'].default_value, low.inputs['From Max'].default_value = 0.0, DUST_HEIGHT
    low.inputs['To Min'].default_value, low.inputs['To Max'].default_value = 0.8, 0.0
    nt.links.new(sep.outputs['Z'], low.inputs['Value'])
    nz = nt.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 9.0
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    fac = nt.nodes.new('ShaderNodeMath')
    fac.operation = 'MULTIPLY'
    nt.links.new(low.outputs[0], fac.inputs[0])
    nt.links.new(nz.outputs['Fac'], fac.inputs[1])
    boost = nt.nodes.new('ShaderNodeMath')
    boost.operation, boost.use_clamp = 'MULTIPLY', True
    nt.links.new(fac.outputs[0], boost.inputs[0])
    boost.inputs[1].default_value = 1.6
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    nt.links.new(boost.outputs[0], mix.inputs[0])
    if sock.is_linked:
        nt.links.new(sock.links[0].from_socket, mix.inputs[6])
    else:
        mix.inputs[6].default_value = sock.default_value
    mix.inputs[7].default_value = (*DUST, 1.0)
    nt.links.new(mix.outputs[2], sock)
    mat['dusted'] = True


def dust_low_all():
    """Dust low down on every model in the scene (lights, camera and the catcher aside)."""
    for obj in bpy.data.objects:
        if obj.name in ('sun', 'fill', 'shadow_catcher') or obj.type not in ('MESH', 'CURVE', 'FONT'):
            continue
        for slot in obj.material_slots:
            dust_low(slot.material, _top(obj))


def sand_drift(name, half):
    """Drifted sand over a pad's edges (doc 151): the ground's sand tones, opaque round the pad's edge (`half` cells from
    the middle) and fading out over the ground and onto the pad, heavier on the windward west side."""
    t = Tree(name)
    tc = t.node('ShaderNodeTexCoord')
    sep = t.node('ShaderNodeSeparateXYZ')
    t.link(tc, 'Object', sep, 'Vector')
    ax, ay = t.node('ShaderNodeMath', operation='ABSOLUTE'), t.node('ShaderNodeMath', operation='ABSOLUTE')
    t.link(sep, 'X', ax, 0)
    t.link(sep, 'Y', ay, 0)
    edge = t.node('ShaderNodeMath', operation='MAXIMUM')
    t.link(ax, 'Value', edge, 0)
    t.link(ay, 'Value', edge, 1)
    out = t.node('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP')
    out.inputs['From Min'].default_value, out.inputs['From Max'].default_value = half - 0.06, half + 0.5
    out.inputs['To Min'].default_value, out.inputs['To Max'].default_value = 1.0, 0.0
    t.link(edge, 'Value', out, 'Value')
    inn = t.node('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP')
    inn.inputs['From Min'].default_value, inn.inputs['From Max'].default_value = half - 0.5, half - 0.14
    t.link(edge, 'Value', inn, 'Value')
    ring = t.node('ShaderNodeMath', operation='MULTIPLY')
    t.link(out, 'Result', ring, 0)
    t.link(inn, 'Result', ring, 1)
    west = t.node('ShaderNodeMapRange')
    west.inputs['From Min'].default_value, west.inputs['From Max'].default_value = half, -half
    west.inputs['To Min'].default_value, west.inputs['To Max'].default_value = 0.8, 1.5
    t.link(sep, 'X', west, 'Value')
    grain = t.node('ShaderNodeTexNoise', Scale=3.2, Detail=4.0, Roughness=0.6)
    t.link(tc, 'Object', grain, 'Vector')
    lumpy = t.node('ShaderNodeMapRange')
    lumpy.inputs['From Min'].default_value, lumpy.inputs['From Max'].default_value = 0.25, 0.6
    lumpy.inputs['To Min'].default_value = 0.6
    t.link(grain, 'Fac', lumpy, 'Value')
    a = t.node('ShaderNodeMath', operation='MULTIPLY')
    t.link(ring, 'Value', a, 0)
    t.link(west, 'Result', a, 1)
    alpha = t.node('ShaderNodeMath', operation='MULTIPLY', use_clamp=True)
    t.link(a, 'Value', alpha, 0)
    t.link(lumpy, 'Result', alpha, 1)
    t.link(alpha, 'Value', t.bsdf, 'Alpha')
    col = t.ramp(t.noise(1.1, 3.0, 0.5), 'Fac', [(0.3, (*DRIFT_TONE[0], 1)), (0.7, (*DRIFT_TONE[1], 1))])
    t.link(col, 'Color', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 1.0
    t.mat['dusted'] = True
    return t.mat
