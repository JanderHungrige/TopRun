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
