# Полёт камеры для истории на главной. Запускает tools/story.mjs, вручную:
# blender -b --factory-startup -P tools/story.py -- <pc|phone> <папка> <ширина> <кадров всего> <качество> [номера кадров через запятую]
import bpy, sys, math, random, os
from mathutils import Vector
import addon_utils
A = sys.argv[sys.argv.index("--") + 1:]
KIND, OUT, W, N, SPP = A[0], A[1], int(A[2]), int(A[3]), int(A[4])
ONLY = [int(x) for x in A[5].split(",")] if len(A) > 5 else None
PHONE = KIND == "phone"
MODELS = os.environ.get("STORY_MODELS", "")  # папка с исходными моделями Poly Haven (cement_bag, Drill_01, modular_pipes_plastic_01), без неё сцена соберётся без них
random.seed(7); R = random.uniform; rad = math.radians
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
addon_utils.enable("cycles")
cp = bpy.context.preferences.addons["cycles"].preferences; cp.compute_device_type = "OPTIX"; cp.get_devices()
for d in cp.devices: d.use = d.type == "OPTIX"
sc.render.engine = "CYCLES"; c = sc.cycles
c.device = "GPU"; c.samples = SPP; c.use_adaptive_sampling = True; c.adaptive_threshold = .03
c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"; c.denoising_use_gpu = True
c.max_bounces = 7; c.diffuse_bounces = 2; c.glossy_bounces = 6; c.volume_bounces = 0; c.sample_clamp_indirect = 5; c.sample_clamp_direct = 30; c.blur_glossy = 1
c.caustics_reflective = False; c.caustics_refractive = False
r = sc.render; r.resolution_x = W; r.resolution_y = W * 2 if PHONE else W * 9 // 16
r.use_persistent_data = True; r.use_motion_blur = False  # каждый кадр должен быть чётким: на нём могут остановиться
r.image_settings.file_format = "PNG"; r.image_settings.compression = 30
sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"
sc.frame_start = 0; sc.frame_end = N - 1
F = lambda p: p * (N - 1) / 100  # процент прокрутки -> кадр

# ---------- материалы ----------
def mat(col, rough, metal=0, col2=None, scale=8, bump=.1, bscale=60, stretch=(1, 1, 1), rvar=.15, coat=0, sss=0):
    m = bpy.data.materials.new("m"); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n["Principled BSDF"]
    b.inputs["Metallic"].default_value = metal; b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = .12
    if sss: b.inputs["Subsurface Weight"].default_value = sss; b.inputs["Subsurface Scale"].default_value = .05
    tc = n.new("ShaderNodeTexCoord"); mp = n.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = stretch; l.new(tc.outputs["Object"], mp.inputs[0])
    oi = n.new("ShaderNodeObjectInfo"); vm = n.new("ShaderNodeVectorMath"); l.new(mp.outputs[0], vm.inputs[0])
    mul = n.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = 50; l.new(oi.outputs["Random"], mul.inputs[0]); l.new(mul.outputs[0], vm.inputs[1])
    def noise(s):
        t = n.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = s; t.inputs["Detail"].default_value = 7; t.inputs["Roughness"].default_value = .62; l.new(vm.outputs[0], t.inputs["Vector"]); return t.outputs[0]
    ra = n.new("ShaderNodeValToRGB"); e = ra.color_ramp.elements; e[0].position = .36; e[1].position = .66
    e[0].color = (*(col2 or [x * .55 for x in col]), 1); e[1].color = (*col, 1); l.new(noise(scale), ra.inputs[0]); l.new(ra.outputs[0], b.inputs["Base Color"])
    mr = n.new("ShaderNodeMapRange")
    for i, v in enumerate((.3, .7, min(1, rough + rvar), max(.04, rough - rvar))): mr.inputs[i + 1].default_value = v
    l.new(noise(scale * 2.3), mr.inputs[0]); l.new(mr.outputs[0], b.inputs["Roughness"])
    bm = n.new("ShaderNodeBump"); bm.inputs["Strength"].default_value = bump; bm.inputs["Distance"].default_value = .02; l.new(noise(bscale), bm.inputs["Height"]); l.new(bm.outputs[0], b.inputs["Normal"])
    return m
def emis(col, s):
    m = bpy.data.materials.new("e"); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Emission Color"].default_value = (*col, 1); b.inputs["Emission Strength"].default_value = s; return m
copper = mat((.95, .46, .27), .24, 1, (.72, .27, .13), 6, .1, 90, (1, 1, .15))
wire = mat((.97, .5, .3), .22, 1, (.86, .38, .2), 3, .03, 60, rvar=.06)
steel = mat((.62, .63, .65), .3, 1, (.36, .36, .38), 5, .1, 70, (1, 1, .12))
black = mat((.022, .023, .026), .42, 0, (.012, .013, .015), 9, .2, 120)
orange = mat((.95, .17, .015), .36, 0, (.78, .11, .008), 4, .1, 110, sss=.1, coat=.15)
white = mat((.78, .77, .74), .38, 0, (.62, .61, .58), 5, .1, 110, sss=.1)
grey = mat((.2, .21, .23), .4, 0, (.13, .14, .15), 5, .15, 110)
conc = mat((.46, .44, .41), .88, 0, (.27, .26, .245), 3.2, .55, 34, rvar=.08)
block = mat((.72, .71, .68), .93, 0, (.55, .54, .51), 4, .7, 26, rvar=.05)
brick = mat((.5, .15, .07), .9, 0, (.27, .065, .03), 5, .8, 40, rvar=.06)
wool = mat((.85, .56, .16), .95, 0, (.6, .34, .07), 6, 1, 22, (1, 1, 3), rvar=.03)
wood = mat((.5, .25, .1), .3, 0, (.26, .11, .04), 2.2, .12, 30, (9, .8, 9), rvar=.1, coat=.5)
rebar = mat((.34, .2, .13), .6, 1, (.2, .08, .04), 5, .3, 40)
paper = mat((.86, .84, .79), .8, 0, (.8, .78, .73), 1.2, .12, 40, rvar=.05, sss=.05)
ink = mat((.02, .03, .07), .5); line = mat((.5, .5, .5), .8); red = mat((.95, .17, .01), .45)
alu = mat((.6, .61, .63), .33, 1, (.5, .51, .53), 3, .03, 200, rvar=.05)
warm, lampm = emis((1, .55, .2), 20), emis((1, .5, .17), 150)

# ---------- формы ----------
def link(o): sc.collection.objects.link(o); return o
def mesh(v, f, m, smooth=True):
    me = bpy.data.meshes.new("x"); me.from_pydata(v, [], f); me.materials.append(m); me.validate()
    if smooth: me.shade_smooth(); me.set_sharp_from_angle(angle=rad(50))
    return link(bpy.data.objects.new("x", me))
def lathe(prof, m, seg=72, closed=True):
    v = []; f = []; k = len(prof)
    for i in range(seg):
        t = 2 * math.pi * i / seg; v += [(q * math.cos(t), q * math.sin(t), z) for q, z in prof]
    for i in range(seg):
        for j in range(k if closed else k - 1): f.append((i * k + j, ((i + 1) % seg) * k + j, ((i + 1) % seg) * k + (j + 1) % k, i * k + (j + 1) % k))
    return mesh(v, f, m)
def tube(ro, ri, L, m, seg=72, b=None):
    b = b or (ro - ri) * .22
    return lathe([(ro, b), (ro, L - b), (ro - b * .35, L - b * .35), (ro - b, L), (ri + b, L), (ri + b * .35, L - b * .35), (ri, L - b), (ri, b), (ri + b, 0), (ro - b, 0)], m, seg)
def box(x, y, z, m, b=.02, seg=2):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0)); o = bpy.context.object; o.data.materials.append(m); o.scale = (x, y, z)
    bpy.ops.object.transform_apply(location=False, scale=True); q = o.modifiers.new("b", "BEVEL"); q.width = b; q.segments = seg; bpy.ops.object.modifier_apply(modifier="b"); return o
def ball(m, s=16):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=s, ring_count=s // 2); o = bpy.context.object; o.data.materials.append(m); o.data.shade_smooth(); return o
def curve(pts, q, m, res=6, smooth=False, obj=None):
    cu = bpy.data.curves.new("c", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = q; cu.bevel_resolution = res; cu.use_fill_caps = True
    for p in pts:
        s = cu.splines.new("POLY"); s.points.add(len(p) - 1); s.use_smooth = True
        for a, x in zip(s.points, p): a.co = (*x, 1)
    cu.materials.append(m); return link(bpy.data.objects.new("c", cu))
def inst(o, loc, rot=(0, 0, 0), s=1):
    k = bpy.data.objects.new("i", o.data); k.location = loc; k.rotation_euler = rot; k.scale = (s,) * 3 if not isinstance(s, tuple) else s; return link(k)
def hide(*os):
    for o in os: o.location = (0, 0, -900)
def area(loc, to, size, power, col=(1, 1, 1), sy=None, seen=True, fog=False):
    d = bpy.data.lights.new("a", "AREA"); d.energy = power; d.color = col; d.size = size
    if sy: d.shape = "RECTANGLE"; d.size_y = sy
    o = link(bpy.data.objects.new("a", d)); o.location = loc; o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); o.visible_camera = False; o.visible_glossy = seen; o.visible_volume_scatter = fog; return o
def text(s, x, y, size, m, font):
    t = bpy.data.curves.new("t", "FONT"); t.body = s; t.size = size; t.font = font; t.extrude = .0008; t.materials.append(m); o = link(bpy.data.objects.new("t", t)); o.location = (x, y, .012); return o
def grow(o, p0, p1, drop=None):
    """появляется между p0 и p1 %: из точки или падая сверху"""
    s = o.scale.copy(); o.scale = (0, 0, 0); o.keyframe_insert("scale", frame=F(p0) - .01); o.scale = s; o.keyframe_insert("scale", frame=F(p0) + (.01 if drop else 0) if drop else F(p1))
    if drop:
        z = o.location.z; e = o.rotation_euler.copy(); o.location.z = z + drop; o.rotation_euler = (e.x + R(-.5, .5), e.y + R(-.5, .5), e.z + R(-.6, .6))
        o.keyframe_insert("location", frame=F(p0)); o.keyframe_insert("rotation_euler", frame=F(p0)); o.location.z = z; o.rotation_euler = e
        o.keyframe_insert("location", frame=F(p1)); o.keyframe_insert("rotation_euler", frame=F(p1))

# ---------- 1. список на столе ----------
YP = -30
ground = mesh([(-90, -60, 0), (90, -60, 0), (90, 230, 0), (-90, 230, 0)], [(0, 1, 2, 3)], mat((.075, .076, .08), .3, 0, (.035, .036, .04), .35, .3, 9, rvar=.22), False)
g = 40; pv = [((i / g - .5) * 7, (j / g - .5) * 9.6, .006 + .25 * max(0, i / g - .8) ** 2 * (1 + j / g) * 6 + .18 * max(0, j / g - .85) ** 2 * 9) for j in range(g + 1) for i in range(g + 1)]
sheet = mesh(pv, [(j * (g + 1) + i, j * (g + 1) + i + 1, (j + 1) * (g + 1) + i + 1, (j + 1) * (g + 1) + i) for j in range(g) for i in range(g)], paper); sheet.location = (0, YP, 0); sheet.rotation_euler.z = rad(-5)
hand = bpy.data.fonts.load("C:/Windows/Fonts/segoepr.ttf")
rows = [("ВВГнг 5×95", "300 м"), ("Ø110 ПВХ", "240 м"), ("D500  600×300×200", "64 м³"), ("М-150", "12 000"), ("PIR 100", "480 м²"), ("Cu Ø22", "180 м"), ("ПК i5 / 16", "24")]
top = 3.7
for i, (a, b) in enumerate(rows):
    y = top - i * 1.13
    for o in (text(f"{i + 1}.", -2.62, y, .4, ink, hand), text(a, -2.1, y, .44, ink, hand), text(b, 1.05, y, .44, ink, hand)): o.parent = sheet
    o = curve([[(-3.1, y - .3, .012), (2.55, y - .3, .012)]], .006, line, 1); o.parent = sheet
    o = curve([[(-3.2, y + .16, .03), (-3.07, y - .02, .03), (-2.76, y + .42, .03)]], .035, red, 3); o.parent = sheet; o.data.use_fill_caps = True
    # галочки ставятся по одной
    o.data.bevel_factor_end = 0; o.data.keyframe_insert("bevel_factor_end", frame=F(1 + i * 1.35)); o.data.bevel_factor_end = 1; o.data.keyframe_insert("bevel_factor_end", frame=F(2.1 + i * 1.35))
pen = lathe([(0, 0), (.035, .02), (.05, .12), (.15, .62), (.17, .7), (.17, 1.9), (.18, 1.92), (.18, 2), (.17, 2.02), (.17, 5), (.12, 5.12), (.12, 5.35), (0, 5.4)], alu, 48, False)
pen.location = (4.05, YP - 3.2, .19); pen.rotation_euler = (rad(-90), 0, rad(-14))
grip = tube(.176, .16, 1.15, orange, 48); grip.parent = pen; grip.location.z = .72
area((6, YP + 6, 6), (.5, YP, 0), 1.6, 330, (1, .8, .58), 5); area((-6, YP - 2, 6), (0, YP, 0), 3, 60, (.55, .72, 1))

# ---------- 2. материалы ----------
def cable(at, rot):
    root = link(bpy.data.objects.new("cable", None)); root.location = at; root.rotation_euler = rot
    o = tube(1.62, 1.42, 12, black, 96); o.rotation_euler = (0, rad(90), 0); o.location = (-12.7, 0, 0); o.parent = root
    o = tube(1.415, .05, 12, grey, 96); o.rotation_euler = (0, rad(90), 0); o.location = (-12.95, 0, 0); o.parent = root
    for k, col in enumerate((orange, white, black, orange, grey)):
        ph = 2 * math.pi * k / 5 + .45
        def path(x):
            t = ph + x * .16; q = .83 * (1 + max(0, x + .7) ** 2 * .085); return (x, q * math.cos(t), q * math.sin(t))
        end = (1.1, .55, .9, .7, 1.25)[k]; ps = []
        curve([[path(-3 + i * (end + 3) / 80) for i in range(81)]], .445, col, 16).parent = root
        for ring, n in ((0, 1), (1, 6), (2, 12), (3, 18)):
            for j in range(n):
                q = []; L = end + 1.15 + R(-.015, .015)
                for i in range(41):
                    x = end - .25 + (L - end + .25) * i / 40; p = path(x); t = 2 * math.pi * j / n + x * .95 + ring * .2; fl = 1 + max(0, x - end - .4) ** 2 * .05
                    q.append((p[0], p[1] + ring * .112 * fl * math.cos(t), p[2] + ring * .112 * fl * math.sin(t)))
                ps.append(q)
        curve(ps, .0555, wire, 5).parent = root
cable((2.5, -19.2, 1.66), (0, 0, rad(-118)))
B = box(1.2, .57, .38, brick, .02); K2 = box(1.5, .8, .6, block, .025); K2.location.z = -900; K = box(2.4, 1.2, .8, block, .03)
for k in range(7):
    for i in range(3):
        for j in range(5 if k % 2 else 2):
            if k == 6 and random.random() < .5: continue
            o = inst(B, (-6.2 + i * 1.23 + R(-.02, .02), -16 + j * .6, .19 + k * .385) if k % 2 else (-6.0 + i * .6 * 2 + R(-.02, .02), -15.7 + j * 1.24, .19 + k * .385), (0, 0, R(-.02, .02) + (0 if k % 2 else rad(90))))
for k in range(3):
    for i in range(2): inst(K, (-7.2 + i * 2.45 - k * .1, -10.6 + R(-.05, .05), .4 + k * .81), (0, 0, R(-.02, .02)))
roll = lathe([(.25 + i * .012, (.0 if i % 8 < 4 else .05)) for i in range(100)] + [(1.45, .1), (1.45, 3.2), (.25, 3.2)], wool, 72); roll.location = (-3.2, -9.6, 0)
for i in range(16):
    a = i * 2.4; q = .12 * math.sqrt(i) * 1.55
    curve([[(6.4 + q * math.cos(a), -26 + R(0, .4), .75 + q * math.sin(a)), (6.9 + q * math.cos(a), -9, .75 + q * math.sin(a))]], .115, rebar, 4)
for i, (x, y, q) in enumerate(((5.2, -12.3, .8), (4.0, -9.6, 1.1), (6.7, -8.8, .9))):
    o = tube(q, q * .86, 1.9 + i * .5, (orange, copper, steel)[i]); o.location = (x, y, 0)
def glb(name, size, loc, rz):
    try:
        before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS, name, name + ".gltf")); new = [o for o in bpy.data.objects if o not in before]
        ms = [o for o in new if o.type == "MESH"]; bpy.context.view_layer.update(); pts = [o.matrix_world @ Vector(v) for o in ms for v in o.bound_box]
        lo = Vector([min(p[i] for p in pts) for i in range(3)]); hi = Vector([max(p[i] for p in pts) for i in range(3)]); k = size / max(hi - lo)
        e = link(bpy.data.objects.new("g", None)); e.scale = (k,) * 3; e.rotation_euler.z = rz; mid = (lo + hi) / 2; mid.z = lo.z
        for o in new:
            if not o.parent: o.parent = e; o.location = o.location - mid
        e.location = loc; print("GLB", name, len(ms))
    except Exception as x: print("GLB нет", name, str(x)[:120])
for q in ((-5.4, -19.6, 0, .4), (-5.6, -19.7, .95, .7)): glb("cement_bag", 3.2, q[:3], q[3])
glb("Drill_01", 2.6, (-2.7, -21.6, 0), 2.4); glb("modular_pipes_plastic_01", 3.4, (3.9, -14.3, 0), .5)
area((-7, -24, 8), (0, -17, 1), 2, 520, (1, .9, .8), 6); area((7, -21, 5), (2.5, -20, 1.6), 1.6, 330, (1, .75, .5)); area((0, -12, 11), (-4, -13, 1), 5, 380, (.6, .75, 1)); area((3, -27, 3.5), (2.6, -21, 1.6), 1.5, 170, (1, .95, .9))

# ---------- 3. стена труб, влетаем внутрь ----------
Y0, PL = -3, 16
base = {m: tube(1, .92 if m in (steel, copper) else .86, PL, m, 128) for m in (steel, copper, orange, white, black)}; hide(*base.values())
for q in range(11):
    for i in range(-14, 15):
        x = (i + (q % 2) * .5) * 2.012; m = copper if (i, q) == (0, 2) else random.choices(list(base), (.48, .22, .15, .08, .07))[0]
        inst(base[m], (x, Y0 + (0 if (i, q) == (0, 2) else R(-.45, .4)), 1 + q * 1.743), (rad(-90), R(0, 6), 0))
ZP = 1 + 2 * 1.743
area((-10, -14, 12), (0, -3, 4), 2.5, 1500, (.8, .9, 1), 9); area((9, -11, 3), (2, -3, 4), 3, 420, (1, .6, .35))
area((0, 19, ZP + 1.5), (0, 10, ZP), 5, 170, (1, .62, .34), 5)

# ---------- улица: фонари ----------
S = lambda y: math.sin((y - 13) * .1) * .9
glow, lamp = ball(warm, 40), ball(lampm, 24); hide(glow, lamp)
for y in range(15, 116, 4):
    for s in (-1, 1): inst(lamp, (S(y) + s * 1.7, y, .09), s=.075)
taken = [(S(y), y, 2.15) for y in range(12, 100)]
def free(x, y, q):
    if any((x - a) ** 2 + (y - b) ** 2 < (q + d + .12) ** 2 for a, b, d in taken): return False
    taken.append((x, y, q)); return True

# ---------- 4. башни из кирпича и блока, кладка идёт на глазах ----------
def tower(x, y, q, courses, big=False, t0=None):
    bl, h, src = (1.5, .61, K2) if big else (1.2, .392, B); n = int(2 * math.pi * (q + .12) / (bl + .015)); st = .4 if t0 else 1; core = tube(q + .08, q - .3, courses * h * st - .05, conc, 64); core.location = (x, y, 0); taken.append((x, y, q + bl * .3))
    for k in range(courses):
        for i in range(n):
            a = 2 * math.pi * (i + (k % 2) * .5) / n + R(-.004, .004); o = inst(src, (x + q * math.cos(a), y + q * math.sin(a), h * (k + .49)), (0, 0, a + rad(90)))
            f = (k / courses - .4) / .6
            if t0 and f > 0: p = t0 + f * 11 + i / n * 1.6; grow(o, p, p + 1.5, R(1.6, 2.6))
for x, y, q, n, big, t0 in ((-4.9, 20, 2.1, 20, 0, 40), (5.3, 22.5, 2.3, 26, 0, 42), (-5.4, 28, 2.5, 30, 0, 43), (6.2, 30.5, 3, 14, 1, 43.5), (-6.4, 36.5, 3, 15, 1, 46), (5.4, 38, 2.2, 32, 0, 46), (-12, 24, 3.4, 18, 1, None), (12.5, 25, 3, 40, 0, None), (-12.5, 33, 3, 44, 0, None), (13, 35, 3.6, 20, 1, None)): tower(x, y, q, n, big, t0)
for i in range(46):
    x, y = R(-3.4, 3.4), R(15, 40)
    if abs(x - S(y)) > 1.9: inst(B, (x, y, .19), (0, 0, R(0, 6)))
area((-3, 15, 13), (4, 27, 4), 3, 620, (1, .78, .55)); area((3, 44, 14), (-4, 31, 4), 4, 1000, (1, .5, .22)); area((0, 29, 20), (0, 29, 0), 9, 900, (.42, .62, 1))

# ---------- 5. трубы, арки и лампы ----------
tb = {m: tube(1, .86, 1, m, 80, .02) for m in (steel, copper, orange, white, conc)}; hide(*tb.values())
def pipes(y0, y1, n, hmax, x1=26):
    for _ in range(n):
        x, y, q = R(-x1, x1), R(y0, y1), random.choice([.35, .5, .7, .9, 1.2, 1.5])
        if not free(x, y, q): continue
        h = R(1.6, hmax) * (.75 + q * .45); inst(tb[random.choices(list(tb), (.36, .24, .13, .1, .17))[0]], (x, y, 0), (0, 0, R(0, 6)), (q, q, h))
        if random.random() < .45: inst(glow, (x, y, h - q * .9), s=q * .45)
pipes(43, 71, 1500, 6.2)
for i, (y, w, h, q, m) in enumerate(((45, 3.3, 7.6, .42, copper), (48.5, 3.9, 8.4, .55, orange), (52, 3.2, 7.2, .34, steel), (55.5, 3.7, 8.6, .5, copper), (59, 3.3, 7.4, .4, white), (62.5, 3.9, 8.2, .55, steel), (66, 3.2, 7.4, .42, orange), (69, 3.7, 8, .5, copper))):
    x0 = S(y); b = 1.9; p = [(x0 - w, y, 0), (x0 - w, y, h - b)] + [(x0 - w + b - b * math.cos(a), y, h - b + b * math.sin(a)) for a in [j * math.pi / 24 for j in range(1, 12)]] + [(x0 - w + b, y, h)]
    p += [(2 * x0 - a[0], a[1], a[2]) for a in reversed(p)]; curve([p], q, m, 14)
    for s in (-1, 1):
        for z in (1.2, h - b - .3): o = inst(tb[steel], (x0 + s * w, y, z), s=(q * 1.22, q * 1.22, .22))
    # лампы под аркой зажигаются по одной
    for j in (-1, 0, 1):
        L = 1.5 + (j == 0) * .7; curve([[(x0 + j * 1.25, y, h - q), (x0 + j * 1.25, y, h - q - L)]], .025, black, 2)
        o = inst(tb[copper], (x0 + j * 1.25, y, h - q - L), s=(.11, .11, .22)); o = inst(glow, (x0 + j * 1.25, y, h - q - L - .16), s=.21); grow(o, 53 + i * 2 + j * .5, 54.4 + i * 2 + j * .5)
area((0, 74, 15), (0, 57, 3), 5, 1100, (1, .5, .24)); area((9, 46, 14), (0, 58, 2), 6, 900, (.42, .62, 1))

# ---------- 6. отделка и оргтехника ----------
pl = [box(.62, 3.1, .07, wood, .012) for _ in range(1)][0]; hide(pl)
for i in range(-17, 18):
    for j in range(9): inst(pl, (i * .632, 73 + j * 3.12 + (i * 1.37) % 3.12, .036), (0, 0, 0 if (i + j) % 2 else math.pi))
def screenmat():
    m = emis((1, 1, 1), 1); n = m.node_tree.nodes; l = m.node_tree.links; b = n["Principled BSDF"]; b.inputs["Roughness"].default_value = .15
    tc = n.new("ShaderNodeTexCoord"); sp = n.new("ShaderNodeSeparateXYZ"); l.new(tc.outputs["Generated"], sp.inputs[0]); ra = n.new("ShaderNodeValToRGB"); e = ra.color_ramp.elements
    e[0].color = (.95, .1, .008, 1); e[1].color = (.02, .07, .26, 1); q = ra.color_ramp.elements.new(.45); q.color = (.5, .09, .03, 1); no = n.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 1.3; no.inputs["Detail"].default_value = 1; l.new(tc.outputs["Generated"], no.inputs["Vector"])
    ad = n.new("ShaderNodeMath"); ad.operation = "MULTIPLY_ADD"; ad.inputs[1].default_value = .55; l.new(no.outputs[0], ad.inputs[0]); mu = n.new("ShaderNodeMath"); mu.operation = "MULTIPLY"; mu.inputs[1].default_value = .55; l.new(sp.outputs[0], mu.inputs[0]); l.new(mu.outputs[0], ad.inputs[2])
    l.new(ad.outputs[0], ra.inputs[0]); l.new(ra.outputs[0], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = 1.1; b.inputs["Base Color"].default_value = (.01, .01, .01, 1); return m
scr = screenmat(); keym = mat((.03, .03, .035), .5)
LB, LS = box(5, 3.4, .16, alu, .07, 4), box(5, .13, 3.2, alu, .06, 4); KEY = box(.29, .27, .06, keym, .03); PAD = box(1.5, .95, .02, mat((.5, .51, .53), .25, 1), .01)
panel = mesh([(-2.3, 0, .18), (2.3, 0, .18), (2.3, 0, 3), (-2.3, 0, 3)], [(0, 1, 2, 3)], scr, False); bez = mesh([(-2.42, 0, .06), (2.42, 0, .06), (2.42, 0, 3.12), (-2.42, 0, 3.12)], [(0, 1, 2, 3)], black, False)
STAND = box(2.2, 1.3, .08, alu, .04, 3); LEG = box(.5, .12, 1.5, alu, .04, 3); hide(LB, LS, KEY, PAD, panel, bez, STAND, LEG)
def part(o, root, loc, rot=(0, 0, 0), s=1): k = inst(o, loc, rot, s); k.parent = root; return k
def laptop(x, y, rz, s, p):
    e = link(bpy.data.objects.new("lap", None)); e.location = (x, y, .08); e.rotation_euler.z = rz; e.scale = (s,) * 3; part(LB, e, (0, 0, .08)); part(PAD, e, (0, -1.12, .163))
    for i in range(14):
        for j in range(5): part(KEY, e, (-2.14 + i * .33, 1.25 - j * .33, .17))
    h = link(bpy.data.objects.new("lid", None)); h.parent = e; h.location = (0, 1.7, .17); part(LS, h, (0, .07, 1.6)); part(bez, h, (0, -.003, 0)); part(panel, h, (0, -.008, 0))
    h.rotation_euler.x = rad(88); h.keyframe_insert("rotation_euler", frame=F(p)); h.rotation_euler.x = rad(-14); h.keyframe_insert("rotation_euler", frame=F(p + 5))
def monitor(x, y, rz, s):
    e = link(bpy.data.objects.new("mon", None)); e.location = (x, y, .08); e.rotation_euler.z = rz; e.scale = (s,) * 3; part(STAND, e, (0, 0, .04)); part(LEG, e, (0, .2, .8)); part(LS, e, (0, .1, 2.7)); part(bez, e, (0, .03, 1.1)); part(panel, e, (0, .025, 1.1))
laptop(-4.6, 78, rad(38), 1.0, 71); laptop(4.8, 81.5, rad(-36), 1.1, 73); laptop(-4.9, 90.5, rad(36), 1.15, 78); monitor(5.4, 89, rad(-34), 1.15); monitor(-6.2, 84, rad(36), 1.2); monitor(6.2, 95.5, rad(-30), 1.2); monitor(-10.5, 80, rad(40), 1.6); monitor(10.8, 84, rad(-40), 1.7)
can = lathe([(0, 0), (.95, 0), (1, .05), (1, .1), (.97, .14), (.97, 1.95), (1.02, 2), (1.02, 2.08), (.95, 2.1), (.9, 2.04), (.9, 1.8)], alu, 72, False); label = tube(.985, .972, 1.35, white, 72, .003)
pa = {m: lathe([(0, 1.86), (.905, 1.86)], m, 72, False) for m in (orange, white, mat((.03, .1, .2), .15, coat=1))}; hide(can, label, *pa.values()); pk = list(pa.values())
for i, (x, y, s) in enumerate(((3.1, 76, .75), (4.7, 76.7, .95), (-3.0, 82.6, .8), (3.3, 86, .7), (-3.4, 94, .85), (7.5, 78, 1.2), (-8, 88, 1.3), (3.2, 92.3, .75))):
    inst(can, (x, y, .08), s=s); inst(label, (x, y, .08 + .3 * s), s=s); inst(pk[i % 3], (x, y, .08), s=s)
for i in range(9): # рулоны
    x, y = random.choice((-1, 1)) * R(7, 13), R(75, 98); o = inst(tb[random.choice((white, orange, copper))], (x, y, .07), s=(.7, .7, R(3, 6)))
area((-5, 74, 10), (3, 83, 1), 3, 520, (1, .8, .6), None, False); area((4, 98, 11), (-3, 87, 1), 4, 650, (1, .55, .28), None, False); area((0, 86, 17), (0, 86, 0), 8, 620, (.45, .65, 1), None, False)

# ---------- 7. готовое здание ----------
BX, BY, RX, RY, FL, HF = 0, 134, 6.7, 5.5, 12, 1.32
def edge(a, x, y, tw=0, e=2.9):  # скруглённый прямоугольник, повёрнутый на tw
    u, w = math.copysign(abs(math.cos(a)) ** (2 / e), math.cos(a)) * x, math.copysign(abs(math.sin(a)) ** (2 / e), math.sin(a)) * y
    return u * math.cos(tw) - w * math.sin(tw), u * math.sin(tw) + w * math.cos(tw)
def ring(sx, sy, z0, z1, m, n=128, cap=True, tw=0):
    pt = [edge(2 * math.pi * i / n, sx, sy, tw) for i in range(n)]
    v = [(x, y, z0) for x, y in pt] + [(x, y, z1) for x, y in pt]; f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    if cap: f += [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
    o = mesh(v, f, m); o.location = (BX, BY, 0); return o
glass = bpy.data.materials.new("glass"); glass.use_nodes = True; nt = glass.node_tree; nt.nodes.clear(); ou = nt.nodes.new("ShaderNodeOutputMaterial"); mx = nt.nodes.new("ShaderNodeMixShader"); fr = nt.nodes.new("ShaderNodeFresnel"); fr.inputs[0].default_value = 1.9; tr = nt.nodes.new("ShaderNodeBsdfTransparent"); tr.inputs[0].default_value = (.82, .88, .9, 1); gl = nt.nodes.new("ShaderNodeBsdfGlossy"); gl.inputs["Roughness"].default_value = .03
nt.links.new(fr.outputs[0], mx.inputs[0]); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(gl.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], ou.inputs[0])
slab = mat((.5, .5, .5), .35, 0, (.42, .42, .42), 2, .05, 30); wall = mat((.6, .42, .28), .7, 0, (.45, .3, .2), 1, .05); floor = mat((.3, .2, .13), .4)
lights = [emis((1, .52, .2), 14), emis((1, .62, .32), 10), emis((1, .74, .5), 7), emis((1, .5, .2), 4)]
mull = box(.035, .1, 1, black, .005, 1); part_w = box(.05, 1, 1, wall, .005, 1); desk = box(.62, .3, .3, black, .015); mon = box(.26, .025, .17, black, .005, 1); shelf = box(.5, .16, .8, wood, .01, 1); hide(mull, part_w, desk, mon, shelf)
ring(RX + 3, RY + 3, 0, .16, conc); ring(RX + 2.2, RY + 2.2, .16, .32, conc)
z = .32; ROOMS = 18; panes = []; early = [o for o in sc.collection.objects if o.type == "LIGHT"]
for k in range(FL + 1):
    tw = rad(-14 + k * 4.2); q = 1 - .02 * abs(k - 4); x, y = RX * q, RY * q; h = HF * 1.5 if k == 0 else HF
    ring(x + .16, y + .16, z - .07, z + .1, slab, tw=tw)
    if k == FL: ring(x * .5, y * .5, z + .1, z + .8, slab, tw=tw); break
    ring(x - .05, y - .05, z + .1, z + .12, floor, tw=tw); panes.append(ring(x, y, z + .1, z + h - .07, glass, 128, False, tw)); ring(x * .52, y * .52, z + .1, z + h - .07, wall, 64, False, tw)
    c0 = z + .1; hh = h - .17
    for i in range(90): a = 2 * math.pi * i / 90; u, w2 = edge(a, x, y, tw); inst(mull, (BX + u, BY + w2, c0 + hh / 2), (0, 0, a + tw + rad(90)), (1, 1, hh))
    for i in range(ROOMS):
        a = 2 * math.pi * i / ROOMS; u, w2 = edge(a, x * .985, y * .985, tw); u1, w1 = edge(a, x * .52, y * .52, tw); d = math.hypot(u - u1, w2 - w1)
        if random.random() < .7: inst(part_w, (BX + (u + u1) / 2, BY + (w2 + w1) / 2, c0 + hh / 2), (0, 0, math.atan2(w2 - w1, u - u1) - rad(90)), (1, d, hh))
        a += math.pi / ROOMS; u, w2 = edge(a, x * .76, y * .76, tw)
        if random.random() < .16: continue  # в этой комнате темно
        t = .55; o = mesh([(-t, -t, 0), (t, -t, 0), (t, t, 0), (-t, t, 0)], [(0, 3, 2, 1)], random.choice(lights), False); o.location = (BX + u, BY + w2, z + h - .09); o.rotation_euler.z = a + tw; p = 87.5 + k * .5 + R(0, 3.2); grow(o, p, p + .3)
        if random.random() < .6: inst(desk, (BX + u, BY + w2, c0 + .17), (0, 0, a + tw + rad(90))); inst(mon, (BX + u, BY + w2, c0 + .42), (0, 0, a + tw + rad(90)))
        if random.random() < .4: u, w2 = edge(a, x * .57, y * .57, tw); inst(shelf, (BX + u, BY + w2, c0 + .42), (0, 0, a + tw + rad(90)))
    z += h
o = box(3, 2, .1, orange, .04, 4); o.location = (BX, BY - RY - .9, 1.75)
# дальние светильники не должны отражаться пятнами в стекле башни
nolight = bpy.data.collections.new("panes")
for o in panes: nolight.objects.link(o)
for q in nolight.collection_objects: q.light_linking.link_state = "EXCLUDE"
for o in early: o.light_linking.receiver_collection = nolight
taken.append((BX, BY, 11.5)); taken += [(0, y, 5) for y in range(98, 124, 3)]
pipes(100, 176, 1500, 6.5, 44)
for i in range(18):
    a = 2 * math.pi * i / 18; inst(lamp, (BX + math.cos(a) * (RX + 4), BY + math.sin(a) * (RY + 4), .12), s=.12)
sun = area((-46, 196, 7), (0, 125, 6), 13, 15000, (1, .42, .17), None, True, True); sun.data.shape = "DISK"; area((30, 96, 34), (0, 130, 4), 14, 7000, (.42, .62, 1), None, False); area((-20, 104, 12), (0, 130, 6), 5, 1500, (1, .66, .4), None, False)

# ---------- воздух ----------
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes["Background"]; bg.inputs[1].default_value = .55
nt = w.node_tree; tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); ra = nt.nodes.new("ShaderNodeValToRGB"); e = ra.color_ramp.elements; nt.links.new(tc.outputs["Generated"], sp.inputs[0]); nt.links.new(sp.outputs[2], ra.inputs[0]); nt.links.new(ra.outputs[0], bg.inputs[0])
e[0].position = 0; e[0].color = (.42, .13, .045, 1); e[1].position = .6; e[1].color = (.012, .022, .05, 1); q = e.new(.045); q.color = (.2, .085, .06, 1); q = e.new(.15); q.color = (.04, .055, .11, 1)
v = bpy.data.materials.new("fog"); v.use_nodes = True; nt = v.node_tree; nt.nodes.clear(); ou = nt.nodes.new("ShaderNodeOutputMaterial"); vs = nt.nodes.new("ShaderNodeVolumeScatter"); vs.inputs["Density"].default_value = .0032; vs.inputs["Anisotropy"].default_value = .35; nt.links.new(vs.outputs[0], ou.inputs["Volume"])
o = box(190, 260, 46, v, .001, 1); o.location = (0, 90, 22.9)

# ---------- камера: процент, где, куда смотрит, диафрагма, объектив, объектив телефона, сдвиг кадра ----------
KEYS = [
    (0, (-.9, -37, 6.2), (-.7, -30.6, 0), 2.4, 36, 34, 1), (6, (-.8, -34.6, 4.6), (-.4, -28.4, 0), 2, 36, 31, 1), (12, (-.4, -29.8, 3.3), (1.5, -21, 1.6), 2.4, 38, 27, 1),
    (17, (-.8, -26.6, 2.7), (1.9, -20.6, 1.8), 1.3, 40, 27, .9), (22.5, (-1.1, -21, 3.1), (-1.2, -13.5, 2), 1.8, 34, 24, .6), (28, (-.3, -14, 4.3), (0, -3, ZP), 2, 34, 24, .6),
    (33, (0, -4.4, ZP), (0, 3, ZP), 3, 30, 21, .15), (37.5, (0, 5, ZP), (0, 14, ZP), 4, 28, 20, 0), (42, (0, 12.6, ZP), (0, 22, 4.6), 3, 28, 20, .3),
    (50, (S(24), 23, 3.9), (S(35), 35, 5), 2.4, 30, 21, .5), (58, (S(40), 39.5, 3.4), (S(51), 51, 4.6), 2.2, 30, 21, .5), (66, (S(54), 53.5, 3.2), (S(66), 66, 4.4), 2, 30, 21, .5),
    (74, (S(69), 69, 3.2), (.2, 80, 2.4), 2.2, 30, 21, .5), (81, (0, 78.5, 3.3), (0, 90, 2.6), 2.4, 30, 21, .5), (88, (0, 90, 5), (0, 112, 6), 3, 32, 24, .8),
    (95.5, (-2, 97, 7.4), (0, BY, 8.0), 5, 27, 56, 1), (100, (-2.4, 97.6, 7.6), (0, BY, 8.1), 5, 27, 56, 1)]
T = [k[0] for k in KEYS]; V = [[*k[1], *k[2], k[3], k[5] if PHONE else k[4], k[6] + (.5 if not PHONE and k[0] < 10 else 0)] for k in KEYS]  # на компьютере лист правее, слева подпись
def at(p):
    i = max(0, min(len(T) - 2, next((j - 1 for j, t in enumerate(T) if t > p), len(T) - 2))); h = T[i + 1] - T[i]; u = (p - T[i]) / h; o = []
    def slope(j, q):
        if j in (0, len(T) - 1): return 0
        a = (V[j][q] - V[j - 1][q]) / (T[j] - T[j - 1]); b = (V[j + 1][q] - V[j][q]) / (T[j + 1] - T[j]); return 0 if a * b <= 0 else 2 * a * b / (a + b)
    for q in range(len(V[0])):
        a, b = V[i][q], V[i + 1][q]; o.append(a * (2 * u ** 3 - 3 * u * u + 1) + b * (3 * u * u - 2 * u ** 3) + h * ((u ** 3 - 2 * u * u + u) * slope(i, q) + (u ** 3 - u * u) * slope(i + 1, q)))
    return o
cd = bpy.data.cameras.new("c"); cd.sensor_fit = "HORIZONTAL"; cd.clip_start = .02; cd.clip_end = 400; cd.dof.use_dof = True; cd.dof.aperture_blades = 9
cam = link(bpy.data.objects.new("c", cd)); cam.rotation_mode = "QUATERNION"; sc.camera = cam
for f in range(-1, N + 1):
    q = at(max(0, min(100, f * 100 / (N - 1)))); p, l = Vector(q[:3]), Vector(q[3:6]); cam.location = p; cam.rotation_quaternion = (l - p).to_track_quat("-Z", "Y")
    cd.dof.focus_distance = (l - p).length; cd.dof.aperture_fstop = q[6] * 7; cd.lens = q[7]; cd.shift_x = 0 if PHONE else -.13 * q[8]; cd.shift_y = .16 * q[8] if PHONE else 0
    for o, d in ((cam, "location"), (cam, "rotation_quaternion"), (cd, "lens"), (cd, "shift_x"), (cd, "shift_y"), (cd.dof, "focus_distance"), (cd.dof, "aperture_fstop")): o.keyframe_insert(d, frame=f)
print("объектов", len(bpy.data.objects), flush=True)
os.makedirs(OUT, exist_ok=True)
for f in ONLY if ONLY is not None else range(N):
    r.filepath = os.path.join(OUT, f"{f:03d}.png")
    if ONLY is None and os.path.exists(r.filepath): continue
    sc.frame_set(f); bpy.ops.render.render(write_still=True)
