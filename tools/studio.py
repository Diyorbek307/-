# Общее для tools/goods.py и tools/truck.py: настройки Cycles, материалы, загрузка моделей из .story-frames/glb
import bpy, math, os, random
from mathutils import Vector
import addon_utils
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
GLB = os.path.join(ROOT, ".story-frames", "glb")
rad = math.radians

def start(w, h, spp, look="None", view="Khronos PBR Neutral"):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; addon_utils.enable("cycles")
    cp = bpy.context.preferences.addons["cycles"].preferences; cp.compute_device_type = "OPTIX"; cp.get_devices()
    for d in cp.devices: d.use = d.type == "OPTIX"
    sc.render.engine = "CYCLES"; c = sc.cycles; c.device = "GPU"; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .02
    c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"; c.denoising_use_gpu = True
    c.max_bounces = 10; c.diffuse_bounces = 3; c.glossy_bounces = 6; c.transmission_bounces = 8; c.transparent_max_bounces = 12; c.sample_clamp_indirect = 6; c.caustics_reflective = c.caustics_refractive = False
    r = sc.render; r.resolution_x = w; r.resolution_y = h; r.use_persistent_data = True; r.image_settings.file_format = "PNG"
    sc.view_settings.view_transform = view; sc.view_settings.look = look
    sc.world = bpy.data.worlds.new("w"); sc.world.use_nodes = True
    return sc

def link(o): bpy.context.scene.collection.objects.link(o); return o
def area(loc, to, size, power, col=(1, 1, 1), size_y=None, spread=180, camera=False):
    l = bpy.data.lights.new("a", "AREA"); l.energy = power; l.color = col; l.size = size; l.spread = rad(spread)
    if size_y: l.shape = "RECTANGLE"; l.size_y = size_y
    o = link(bpy.data.objects.new("a", l)); o.location = loc; o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); o.visible_camera = camera; return o

class N:
    """Короткая запись узлов материала"""
    def __init__(s, m): s.m = m; s.n = m.node_tree.nodes; s.l = m.node_tree.links; s.b = next(x for x in s.n if x.type == "BSDF_PRINCIPLED"); s.vec = None
    def new(s, t, **v):
        x = s.n.new(t)
        for k, val in v.items():
            if hasattr(x, k): setattr(x, k, val)
            else: x.inputs[k.replace("_", " ")].default_value = val
        return x
    def link(s, a, b): s.l.new(a, b)
    def src(s, name): i = s.b.inputs[name]; return i.links[0].from_socket if i.is_linked else None
    def cut(s, name):
        for k in list(s.b.inputs[name].links): s.l.remove(k)
    def pos(s, stretch=(1, 1, 1)):
        t = s.new("ShaderNodeTexCoord"); i = s.new("ShaderNodeObjectInfo"); a = s.new("ShaderNodeVectorMath", operation="MULTIPLY_ADD"); a.inputs[1].default_value = stretch
        c = s.new("ShaderNodeCombineXYZ")
        for k, q in enumerate((53, 91, 37)):
            z = s.new("ShaderNodeMath", operation="MULTIPLY"); z.inputs[1].default_value = q; s.link(i.outputs["Random"], z.inputs[0]); s.link(z.outputs[0], c.inputs[k])
        s.link(t.outputs["Object"], a.inputs[0]); s.link(c.outputs[0], a.inputs[2]); return a.outputs[0]
    def noise(s, scale, detail=6, rough=.6, stretch=(1, 1, 1)):
        x = s.new("ShaderNodeTexNoise", Scale=scale, Detail=detail, Roughness=rough); s.link(s.pos(stretch), x.inputs["Vector"]); return x.outputs[0]
    def pores(s, scale, size):
        v = s.new("ShaderNodeTexVoronoi", Scale=scale); s.link(s.pos(), v.inputs["Vector"]); return s.rng(v.outputs["Distance"], size * .4, size, 0, 1)
    def rng(s, f, a, b, c, d):
        m = s.new("ShaderNodeMapRange")
        for i, v in enumerate((a, b, c, d)): m.inputs[i + 1].default_value = v
        s.link(f, m.inputs[0]); return m.outputs[0]
    def mix(s, f, a, b, mode="MIX"):
        m = s.new("ShaderNodeMix", data_type="RGBA", blend_type=mode)
        for i, v in ((0, f), (6, a), (7, b)):
            if hasattr(v, "node"): s.link(v, m.inputs[i])
            else: m.inputs[i].default_value = v if i == 0 else (*v[:3], 1)
        return m.outputs[2]
    def set(s, name, v):
        if hasattr(v, "node"): s.cut(name); s.link(v, s.b.inputs[name])
        else: s.cut(name); s.b.inputs[name].default_value = (*v, 1) if isinstance(v, tuple) else v
    def bump(s, *layers, bevel=0):
        last = None
        if bevel: q = s.new("ShaderNodeBevel", samples=4); q.inputs[0].default_value = bevel; last = q.outputs[0]
        for h, strength, dist in layers:
            b = s.new("ShaderNodeBump"); b.inputs["Strength"].default_value = strength; b.inputs["Distance"].default_value = dist; s.link(h, b.inputs["Height"])
            if last: s.link(last, b.inputs["Normal"])
            last = b.outputs[0]
        if last: s.cut("Normal"); s.link(last, s.b.inputs["Normal"])

def lin(h): h = h.lstrip("#"); return tuple((lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4))

def improve(m, dirt=0.0):
    """Заменяет простой материал из модели на настоящий: поры, волокна, царапины, лак"""
    if not m.use_nodes or m.get("done"): return
    m["done"] = 1; k = m.name.split(".")[0]; s = N(m); b = s.b.inputs
    def solid(hexs, rough, metal=0, var=.12, bump=.08, scale=60, bevel=.004, coat=0, coat_r=.1, spread=.25, sss=0):
        c = lin(hexs); s.set("Base Color", s.mix(s.rng(s.noise(5), .35, .65, 0, 1), tuple(x * (1 - spread) for x in c), c)); s.set("Metallic", float(metal))
        s.set("Roughness", s.rng(s.noise(11, 8), .3, .7, max(.03, rough - var), min(1, rough + var))); s.set("Coat Weight", float(coat)); s.set("Coat Roughness", float(coat_r))
        if sss: b["Subsurface Weight"].default_value = sss; b["Subsurface Scale"].default_value = .02
        s.bump((s.noise(scale), bump, .002), bevel=bevel)
    if k == "concrete":
        s.set("Base Color", s.mix(s.rng(s.pores(240, .4), 0, 1, .55, 0), s.mix(s.rng(s.noise(3.5, 9), .3, .7, 0, 1), lin("#a9a8a2"), lin("#c9c8c2")), lin("#77766f"))); s.set("Roughness", .95)
        s.bump((s.noise(18, 9), .4, .008), (s.pores(240, .4), .7, .003), (s.noise(200, 3), .4, .002), bevel=.01)
    elif k.startswith("bricks"):
        i = s.new("ShaderNodeObjectInfo"); r = s.new("ShaderNodeValToRGB"); s.link(i.outputs["Random"], r.inputs[0]); e = r.color_ramp.elements
        e[0].color = (*lin("#7d3120"), 1); e[1].color = (*lin("#b3553a"), 1); x = e.new(.5); x.color = (*lin("#9b4229"), 1)
        s.set("Base Color", s.mix(s.rng(s.noise(30, 9), .6, .8, 0, .3), s.mix(s.rng(s.noise(7, 9), .35, .68, 0, .55), r.outputs[0], lin("#5a2418")), lin("#c9a58d"))); s.set("Roughness", .93)
        s.bump((s.noise(14, 9), .6, .008), (s.noise(90, 5), .5, .003), (s.pores(55, .3), .7, .006), bevel=.008)
    elif k in ("pallet", "drum", "deck", "oak"):
        c = {"pallet": ("#a98256", "#dcb98a"), "drum": ("#a98259", "#d6b283"), "deck": ("#5d4730", "#96754c"), "oak": ("#9c7044", "#cfa06c")}[k]; img = s.src("Base Color")
        grain = s.noise(9, 9, .7, (.35, 6, 6)); base = s.mix(s.rng(grain, .3, .7, 0, 1), lin(c[0]), lin(c[1])); i = s.new("ShaderNodeObjectInfo"); base = s.mix(s.rng(i.outputs["Random"], 0, 1, 0, .3), base, lin("#8a7257"))
        s.set("Base Color", s.mix(.4, base, img, "MULTIPLY") if img else base); s.set("Roughness", s.rng(grain, .3, .7, .82, .6) if k != "oak" else s.rng(grain, .3, .7, .45, .3))
        s.bump((grain, .5, .004), (s.noise(60, 5, .6, (.3, 8, 8)), .35, .002), bevel=.005)
    elif k == "wool":
        f = s.noise(26, 10, .75, (.5, .5, 5)); s.set("Base Color", s.mix(s.rng(f, .3, .7, 0, 1), lin("#c79a45"), lin("#f4d588"))); s.set("Roughness", 1.0); b["Sheen Weight"].default_value = .4
        s.bump((s.noise(9, 9), .7, .03), (f, 1, .02), (s.noise(120, 4), .8, .006), bevel=.02)
    elif k == "fluff": s.set("Base Color", s.mix(s.rng(s.noise(70), .3, .7, 0, 1), lin("#c99a2a"), lin("#f3cf66"))); s.set("Roughness", 1.0); b["Sheen Weight"].default_value = .6; s.bump((s.noise(130, 6), 1, .02), (s.noise(60, 6), .8, .02))
    elif k == "film":
        # тонкая плёнка: сама прозрачная, видны только блики на складках
        t = s.new("ShaderNodeBsdfTransparent"); g = s.new("ShaderNodeBsdfGlossy", Roughness=.07); u = s.new("ShaderNodeBump", Strength=.8, Distance=.05); s.link(s.noise(3.2, 6, .65, (1, 2.5, .6)), u.inputs["Height"]); s.link(u.outputs[0], g.inputs["Normal"])
        f = s.new("ShaderNodeFresnel", IOR=1.55); s.link(u.outputs[0], f.inputs["Normal"]); x = s.new("ShaderNodeMixShader"); s.link(f.outputs[0], x.inputs[0]); s.link(t.outputs[0], x.inputs[1]); s.link(g.outputs[0], x.inputs[2])
        s.link(x.outputs[0], next(q for q in s.n if q.type == "OUTPUT_MATERIAL").inputs[0])
    elif k == "membrane": solid("#202225", .8, var=.1, bump=.9, scale=140, spread=.4); 
    elif k == "zinc":
        v = s.new("ShaderNodeTexVoronoi", Scale=26); s.link(s.pos(), v.inputs["Vector"]); h = s.new("ShaderNodeSeparateColor"); s.link(v.outputs["Color"], h.inputs[0])
        s.set("Base Color", s.mix(h.outputs[0], lin("#9aa0a6"), lin("#d3d8dc"))); s.set("Metallic", 1.0); s.set("Roughness", s.rng(h.outputs[1], 0, 1, .28, .5)); s.bump((s.noise(50), .06, .002))
    elif k == "orangePipe": solid("#c4470f", .42, var=.08, bump=.05, spread=.12, bevel=0, coat=.15, sss=.05)
    elif k == "greyPipe": solid("#83888e", .42, var=.08, bump=.05, spread=.12, bevel=0, sss=.05)
    elif k == "whitePipe": solid("#eceded", .33, var=.07, bump=.04, spread=.06, bevel=0, sss=.1)
    elif k == "cable": solid("#121315", .42, var=.1, bump=.12, scale=90, bevel=0)
    elif k == "tile": s.set("Roughness", .1); s.set("Coat Weight", 1.0); s.set("Coat Roughness", .02); s.bump((s.noise(3), .04, .01), bevel=.004)
    elif k == "tileBody": solid("#b7a288", .95, bump=.6, scale=70)
    elif k == "abs": solid("#f25a08", .28, var=.05, bump=.05, scale=160, bevel=0, coat=.7, coat_r=.08, spread=.05, sss=.08)
    elif k == "kraft":
        fibre = s.noise(70, 8, .7, (1, 1, 3)); s.set("Base Color", s.mix(s.rng(fibre, .35, .7, 0, 1), s.mix(s.rng(s.noise(1.1, 3), .3, .7, 0, 1), lin("#b48652"), lin("#be9160")), lin("#cda574"))); s.set("Roughness", .88)
        w = s.new("ShaderNodeTexWave", Scale=11, Distortion=.2); s.link(s.pos((1, 1, 0)), w.inputs["Vector"]); s.bump((s.noise(1.6, 3), .12, .03), (w.outputs[1], .07, .003), (fibre, .15, .001), bevel=.012)
    elif k == "tape": solid("#b98a4e", .22, var=.05, bump=.25, scale=14, coat=.6, spread=.1)
    elif k in ("sticker", "print", "sheet"): s.set("Roughness", .5 if k != "print" else .32); s.bump((s.noise(5, 4), .1, .004))
    elif k == "screen": b["Emission Strength"].default_value = .75; s.set("Roughness", .1)
    elif k == "white": solid("#e9ebec", .38, var=.06, bump=.12, scale=220, spread=.04)
    elif k == "light": solid("#c2c7cc", .5, spread=.08)
    elif k == "grey": solid("#757c85", .5)
    elif k == "steel": solid("#b9bec4", .26, 1, var=.12, bump=.08, spread=.15)
    elif k == "chrome": solid("#e4e7ea", .07, 1, var=.04, bump=.01, spread=.04)
    elif k == "alu": solid("#b6bbc1", .36, 1, var=.03, bump=.03, scale=180, spread=.05)
    elif k == "rim": solid("#c4c9ce", .3, .85, var=.12, bump=.05, spread=.22, coat=.3)
    elif k == "dark": solid("#1d2024", .45, var=.12, bump=.1, spread=.2)
    elif k == "plastic": solid("#141618", .55, var=.1, bump=.25, scale=260, spread=.15)
    elif k == "rubber": solid("#141516", .85, var=.08, bump=.3, scale=120)
    elif k == "chassis": solid("#101214", .5, .2, var=.15, bump=.15, spread=.35)
    elif k == "accent": solid("#f55200", .3, var=.06, bump=.05, coat=.4, spread=.08)
    elif k == "accentDark": solid("#c84200", .4)
    elif k == "paper": solid("#f3f1eb", .85, bump=.2, scale=40, spread=.05)
    elif k == "tyre":  # протектор рисуется рельефом по длине окружности
        s.set("Base Color", s.mix(s.rng(s.noise(7, 9), .4, .72, 0, 1), lin("#131415"), lin("#26241f"))); s.set("Roughness", s.rng(s.noise(9), .3, .7, .72, .95)); s.bump((s.noise(80), .3, .003))
    elif k == "board":
        c = lin("#ea4a02"); s.set("Base Color", s.mix(s.rng(s.noise(3, 9), .58, .8, 0, .5 * dirt), s.mix(s.rng(s.noise(2), .3, .7, 0, 1), tuple(x * .86 for x in c), c), lin("#5b4636")))
        s.set("Roughness", s.rng(s.noise(9, 9), .3, .75, .24, .46)); s.set("Coat Weight", .6); s.set("Coat Roughness", .12); s.bump((s.noise(180, 3), .06, .001), bevel=.006)
    elif k == "paint": s.set("Roughness", .35); s.set("Coat Weight", 1.0); s.set("Coat Roughness", .03)
    elif k == "red": s.set("Emission Color", (1., .02, .01)); b["Emission Strength"].default_value = 1
    elif not s.src("Normal") and s.b.inputs["Roughness"].default_value > .1: s.bump((s.noise(80), .1, .002), bevel=.003)

def load(name, dirt=0.0):
    """Модель из .story-frames/glb. Возвращает пустышку, к которой всё прикреплено."""
    before = set(bpy.data.objects); mats = set(bpy.data.materials)
    bpy.ops.import_scene.gltf(filepath=os.path.join(GLB, name + ".glb"))
    new = [o for o in bpy.data.objects if o not in before]; root = link(bpy.data.objects.new(name, None))
    for o in new:
        if not o.parent: o.parent = root
    for m in set(bpy.data.materials) - mats: improve(m, dirt)
    bpy.context.view_layer.update(); return root, new

def bounds(objs):
    p = [o.matrix_world @ Vector(v) for o in objs if o.type == "MESH" for v in o.bound_box]
    return Vector([min(q[i] for q in p) for i in range(3)]), Vector([max(q[i] for q in p) for i in range(3)])

def simple(hexs, rough, emit=0, metal=0):
    m = bpy.data.materials.new("own"); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*lin(hexs), 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if emit: b.inputs["Emission Color"].default_value = (*lin(hexs), 1); b.inputs["Emission Strength"].default_value = emit
    return m
def cube(loc, size, mat, bevel=.05, parent=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = size; bpy.ops.object.transform_apply(location=False); o.location = loc; o.rotation_euler = rot; o.data.materials.append(mat)
    if bevel: q = o.modifiers.new("b", "BEVEL"); q.width = bevel; q.segments = 3
    if parent: o.parent = parent; o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o

def cab(objs, body, CAB=2.42):
    """Кабина грузовика: лак, настоящие стёкла, сиденья и руль"""
    for m in {s.material for o in objs if o.type == "MESH" for s in o.material_slots if s.material and s.material.name.startswith("cab")}:
        s = N(m); h = s.src("Emission Color"); r = s.src("Roughness"); a = s.src("Alpha"); col = s.src("Base Color")
        s.cut("Emission Color"); s.cut("Alpha"); s.b.inputs["Emission Strength"].default_value = 0; s.set("Roughness", .32); s.set("Coat Weight", 1.0); s.set("Coat Roughness", .025); s.set("Base Color", s.mix(s.rng(s.noise(2.5, 9), .55, .8, 0, .12), col, lin("#8d8475")))
        s.bump((h, .55, .006)) if h else None
        out = next(q for q in s.n if q.type == "OUTPUT_MATERIAL"); t = s.new("ShaderNodeBsdfTransparent"); t.inputs[0].default_value = (.42, .5, .52, 1); g = s.new("ShaderNodeBsdfGlossy", Roughness=.015); f = s.new("ShaderNodeFresnel", IOR=1.6)
        x = s.new("ShaderNodeMixShader"); s.link(f.outputs[0], x.inputs[0]); s.link(t.outputs[0], x.inputs[1]); s.link(g.outputs[0], x.inputs[2])
        k = s.new("ShaderNodeMixShader"); s.link(s.rng(r, .1, .2, 1, 0), k.inputs[0]); s.link(s.b.outputs[0], k.inputs[1]); s.link(x.outputs[0], k.inputs[2]); last = k.outputs[0]
        if a: hole = s.new("ShaderNodeBsdfTransparent"); z = s.new("ShaderNodeMixShader"); s.link(a, z.inputs[0]); s.link(hole.outputs[0], z.inputs[1]); s.link(last, z.inputs[2]); last = z.outputs[0]
        s.link(last, out.inputs[0])
    seat, trim = simple("#2a2d31", .8), simple("#17191c", .6); cabx = CAB; bpy.context.view_layer.update()
    for y in (-.55, .55):
        cube((cabx + .75, y, 1.5), (.55, .55, .16), seat, .06, body); cube((cabx + .46, y, 1.88), (.16, .52, .72), seat, .07, body, (0, -.14, 0)); cube((cabx + .42, y, 2.34), (.12, .28, .2), seat, .05, body)
    cube((cabx + 1.72, 0, 1.52), (.4, 2.0, .26), trim, .08, body)
    bpy.ops.mesh.primitive_torus_add(major_radius=.23, minor_radius=.018, location=(cabx + 1.38, .55, 1.72), rotation=(0, -.95, 0)); w = bpy.context.object; w.data.materials.append(trim); w.parent = body; w.matrix_parent_inverse = body.matrix_world.inverted()
    return cabx
