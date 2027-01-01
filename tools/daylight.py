# Дневная стройплощадка: небо, земля, здание, кран, грузовик, офис. Общее для tools/flight.py и tools/truck.py.
# Параметры запуска: <сцена> <pc|phone> <ширина> <качество> [номера кадров через запятую]
# blender -b --factory-startup -P tools/flight.py -- flight <pc|phone> <ширина> <качество> [номера кадров через запятую]
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *
from mathutils import Matrix
A = sys.argv[sys.argv.index("--") + 1:]
STAGE, PHONE, W, SPP, ONLY = A[0], A[1] == "phone", int(A[2]), int(A[3]), [int(x) for x in A[4].split(",")] if len(A) > 4 else None
NF = 120
sc = start(W, (W * 2 // 3 if PHONE else W // 2) if STAGE == "hero" else W * 5 // 4 if PHONE else W * 9 // 16, SPP, "AgX - Medium High Contrast", "AgX")
sc.cycles.max_bounces = 7; sc.cycles.transparent_max_bounces = 16
sc.render.fps = 30; sc.frame_start = 0; sc.frame_end = NF - 1; sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = .4
random.seed(11); R = random.uniform; pi = math.pi
OFFICE = STAGE == "office"

# ---------- небо и солнце ----------
wn = sc.world.node_tree; sky = wn.nodes.new("ShaderNodeTexSky"); sky.sky_type = "NISHITA"
sky.sun_elevation = rad(44 if not OFFICE else 34); sky.sun_rotation = rad(215 if not OFFICE else 200); sky.sun_size = rad(1.2); sky.air_density = 1.1; sky.dust_density = .5; sky.ozone_density = 1.4
wn.links.new(sky.outputs[0], wn.nodes["Background"].inputs[0]); wn.nodes["Background"].inputs[1].default_value = .062 if not OFFICE else .085
# небо, которое видно в кадре и в стёклах: светлое, с лёгкими облаками. Освещает сцену настоящее солнце выше
n, l = wn.nodes, wn.links; tc = n.new("ShaderNodeTexCoord"); sp = n.new("ShaderNodeSeparateXYZ"); l.new(tc.outputs["Generated"], sp.inputs[0]); ra = n.new("ShaderNodeValToRGB"); l.new(sp.outputs[2], ra.inputs[0]); e = ra.color_ramp.elements
e[0].position = 0; e[0].color = (.80, .885, .95, 1); e[1].position = .75; e[1].color = (.17, .40, .76, 1); x = e.new(.16); x.color = (.55, .74, .93, 1)
dv = n.new("ShaderNodeVectorMath"); dv.operation = "DIVIDE"; l.new(tc.outputs["Generated"], dv.inputs[0]); ad = n.new("ShaderNodeMath"); ad.inputs[1].default_value = .12; l.new(sp.outputs[2], ad.inputs[0]); cx = n.new("ShaderNodeCombineXYZ"); [l.new(ad.outputs[0], cx.inputs[i]) for i in range(3)]; l.new(cx.outputs[0], dv.inputs[1])
no = n.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = .85; no.inputs["Detail"].default_value = 9; no.inputs["Roughness"].default_value = .58; no.inputs["Distortion"].default_value = .35; l.new(dv.outputs[0], no.inputs["Vector"]); mr = n.new("ShaderNodeMapRange"); l.new(no.outputs[0], mr.inputs[0]); mr.interpolation_type = "SMOOTHSTEP"; [setattr(mr.inputs[i + 1], "default_value", v) for i, v in enumerate((.5, .74, 0, .85))]
mx = n.new("ShaderNodeMix"); mx.data_type = "RGBA"; l.new(mr.outputs[0], mx.inputs[0]); l.new(ra.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (.93, .95, .97, 1)
b2 = n.new("ShaderNodeBackground"); l.new(mx.outputs[2], b2.inputs[0]); b2.inputs[1].default_value = 1.25; lp = n.new("ShaderNodeLightPath"); mm = n.new("ShaderNodeMath"); mm.operation = "MAXIMUM"; l.new(lp.outputs["Is Camera Ray"], mm.inputs[0]); l.new(lp.outputs["Is Glossy Ray"], mm.inputs[1]); ms = n.new("ShaderNodeMixShader"); l.new(mm.outputs[0], ms.inputs[0]); l.new(n["Background"].outputs[0], ms.inputs[1]); l.new(b2.outputs[0], ms.inputs[2]); l.new(ms.outputs[0], n["World Output"].inputs[0])

# ---------- материалы ----------
def tex(name, a, b, rough, scale=2., metal=0, bump=.3, bscale=30, coat=0, stretch=(1, 1, 1), dist=.01):
    m = bpy.data.materials.new(name); m.use_nodes = True; m["done"] = 1; s = N(m)
    s.set("Base Color", s.mix(s.rng(s.noise(scale, 8, .62, stretch), .32, .68, 0, 1), lin(a), lin(b))); s.set("Roughness", s.rng(s.noise(scale * 2.7), .3, .7, max(.03, rough - .1), min(1, rough + .1)))
    s.set("Metallic", float(metal)); s.set("Coat Weight", float(coat)); s.set("Coat Roughness", .06)
    if bump: s.bump((s.noise(bscale, 7, .65, stretch), bump, dist))
    return m
concrete = tex("conc", "#96948d", "#c3c1b9", .9, .5, bump=.35, bscale=9)
orange = tex("orange", "#e23f00", "#f24c02", .36, .8, bump=.03, coat=.5)
white = tex("wht", "#e4e6e6", "#f4f5f4", .42, .7, bump=.03, coat=.2)
steel = tex("steel", "#8b9096", "#b9bec3", .38, 2, .9, .06)
dark = tex("dark", "#23272c", "#343a41", .5, 2, bump=.05)
brick = tex("brick", "#83503f", "#ab7a63", .92, 1.3, bump=.6, bscale=22)
rebar = tex("rebar", "#6b4126", "#94603a", .7, 8, .5, .3)
plank = tex("plank", "#b98d56", "#dfbb85", .75, 3, bump=.3, stretch=(.3, 5, 5))
sandm = tex("sand", "#c9a669", "#e2c48c", 1, 2, bump=.7, bscale=26)
yellow = tex("yellow", "#f0ab12", "#ffc22e", .45, 2, bump=.05)
fabric = tex("fabric", "#3c4650", "#56636f", .95, 5, bump=.4, bscale=120, dist=.002)

def glassm(tint=(.78, .88, .9), ior=1.5):
    m = bpy.data.materials.new("gl"); m.use_nodes = True; m["done"] = 1; s = N(m); t = s.new("ShaderNodeBsdfTransparent"); t.inputs[0].default_value = (*tint, 1); g = s.new("ShaderNodeBsdfGlossy", Roughness=.012)
    f = s.new("ShaderNodeFresnel", IOR=ior); x = s.new("ShaderNodeMixShader"); s.link(f.outputs[0], x.inputs[0]); s.link(t.outputs[0], x.inputs[1]); s.link(g.outputs[0], x.inputs[2]); s.link(x.outputs[0], next(q for q in s.n if q.type == "OUTPUT_MATERIAL").inputs[0]); return m

# ---------- формы ----------
def mesh(v, f, m, smooth=False, angle=40):
    me = bpy.data.meshes.new("m"); me.from_pydata(v, [], f); me.materials.append(m); me.validate()
    if smooth: me.shade_smooth(); me.set_sharp_from_angle(angle=rad(angle))
    return link(bpy.data.objects.new("m", me))
class Boxes:
    """Много брусков одним объектом: быстро считается"""
    def __init__(s, m): s.m, s.v, s.f = m, [], []
    def add(s, c, d, rz=0, rx=0):
        k = len(s.v); cz, sz, cx, sx = math.cos(rz), math.sin(rz), math.cos(rx), math.sin(rx)
        for x, y, z in ((-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1), (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)):
            x, y, z = x * d[0] / 2, y * d[1] / 2, z * d[2] / 2; y, z = y * cx - z * sx, y * sx + z * cx; s.v.append((c[0] + x * cz - y * sz, c[1] + x * sz + y * cz, c[2] + z))
        s.f += [tuple(k + i for i in q) for q in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))]
    def beam(s, a, b, t, t2=None):
        a, b = Vector(a), Vector(b); d = b - a; L = d.length; z = d / L; x = z.cross(Vector((0, 0, 1)) if abs(z.z) < .95 else Vector((1, 0, 0))).normalized(); y = z.cross(x); k = len(s.v); t2 = t2 or t
        for e in (a, b):
            for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1)): s.v.append(tuple(e + x * i * t / 2 + y * j * t2 / 2))
        s.f += [tuple(k + i for i in q) for q in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))]
    def done(s, bevel=0, parent=None):
        if not s.v: return None
        o = mesh(s.v, s.f, s.m)
        if bevel: q = o.modifiers.new("b", "BEVEL"); q.width = bevel; q.segments = 2; q.limit_method = "ANGLE"; o.data.shade_smooth()
        if parent: o.parent = parent
        return o
def rope(pts, r, m, parent=None, res=3):
    cu = bpy.data.curves.new("r", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = res; cu.use_fill_caps = True
    for p in pts:
        s = cu.splines.new("POLY"); s.points.add(len(p) - 1); s.use_smooth = True
        for a, x in zip(s.points, p): a.co = (*x, 1)
    cu.materials.append(m); o = link(bpy.data.objects.new("r", cu)); o.parent = parent; return o
def lathe(prof, m, seg=48, parent=None, loc=(0, 0, 0)):
    v = [(q * math.cos(2 * pi * i / seg), q * math.sin(2 * pi * i / seg), z) for i in range(seg) for q, z in prof]; k = len(prof)
    f = [(i * k + j, ((i + 1) % seg) * k + j, ((i + 1) % seg) * k + j + 1, i * k + j + 1) for i in range(seg) for j in range(k - 1)]
    o = mesh(v, f, m, True); o.location = loc; o.parent = parent; return o
def put(name, loc, rz=0, s=1, keep=None):
    r, o = load(name); r.location = loc; r.rotation_euler.z = rz; r.scale = (s,) * 3
    return r, o
def copy(root, loc, rz=0, s=None):
    """Копия модели без повторной загрузки"""
    m = {root: root.copy()}
    for c in root.children_recursive: m[c] = c.copy()
    for a, b in m.items():
        link(b)
        if a.parent in m: b.parent = m[a.parent]; b.matrix_parent_inverse = a.matrix_parent_inverse
    q = m[root]; q.location = loc; q.rotation_euler.z = rz
    if s: q.scale = (s,) * 3
    return q

# ---------- движение ----------
def ease(o, path, keys, i=-1, how="SINE", side="EASE_IN_OUT"):
    """keys: (кадр, значение). how: форма разгона"""
    for f, v in keys:
        if i < 0: setattr(o, path, v)
        else: q = getattr(o, path); q[i] = v
        o.keyframe_insert(path, index=i, frame=f)
    for fc in o.animation_data.action.fcurves:
        if fc.data_path == path and i in (-1, fc.array_index):
            for k in fc.keyframe_points: k.interpolation = how; k.easing = side
def appear(objs, f0, dz=1.1, dur=13):
    """Деталь появляется в кадре f0 и мягко опускается на место"""
    for o in [o for o in (objs if isinstance(objs, list) else [objs]) if o]:
        for c in [o, *o.children_recursive]:
            for f, v in ((0, f0 > 0), (max(0, f0 - 1), f0 > 0), (f0, False)): c.hide_render = v; c.keyframe_insert("hide_render", frame=f)
        if dz: ease(o, "delta_location", [(f0, dz), (f0 + dur, 0)], 2, "QUART", "EASE_OUT")
def lay(o, f0, dur):
    """Кладка: бруски появляются по порядку"""
    q = o.modifiers.new("build", "BUILD"); q.frame_start = f0; q.frame_duration = dur; o.modifiers.move(len(o.modifiers) - 1, 0); return o

# ---------- камера ----------
def camera(loc, to, lens, lensp, shift=(-.12, 0), shiftp=(0, .12), f=0, focus=None, start=(0, 0, 0), start_to=(0, 0, 0)):
    cd = bpy.data.cameras.new("c"); c = link(bpy.data.objects.new("c", cd)); c.location = loc; c.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); sc.camera = c
    cd.sensor_fit = "HORIZONTAL"; cd.lens = lensp if PHONE else lens; cd.shift_x, cd.shift_y = shiftp if PHONE else shift; cd.clip_end = 2000
    if f: cd.dof.use_dof = True; cd.dof.aperture_fstop = f; cd.dof.focus_distance = focus or (Vector(to) - Vector(loc)).length
    a0, b0, a1, b1 = Vector(loc) + Vector(start), Vector(to) + Vector(start_to), Vector(loc), Vector(to)  # плавный подъезд
    c.rotation_mode = "QUATERNION"; last = None
    for k in range(-1, NF + 1):
        u = max(0, min(1, k / (NF - 1))); u = u * u * (3 - 2 * u); p, q = a0.lerp(a1, u), b0.lerp(b1, u); c.location = p; g = (q - p).to_track_quat("-Z", "Y")
        if last and last.dot(g) < 0: g.negate()
        last = g; c.rotation_quaternion = g; c.keyframe_insert("location", frame=k); c.keyframe_insert("rotation_quaternion", frame=k)

# ---------- здание: скруглённый план ----------
BX, BY, HW, HD, RC, FH, FL = 3, 24, 14.5, 9, 4.5, 3.5, 7
def plan(inset=0, n=12):
    """Точки контура с нормалями: прямые стороны и круглые углы"""
    r = RC - inset; p = []
    for (cx, cy, a0) in ((HW - RC, HD - RC, 0), (-HW + RC, HD - RC, 90), (-HW + RC, -HD + RC, 180), (HW - RC, -HD + RC, 270)):
        for i in range(n + 1): a = rad(a0 + 90 * i / n); p.append((BX + cx + r * math.cos(a), BY + cy + r * math.sin(a), math.cos(a), math.sin(a)))
    return p
def slab(z0, z1, m, inset=0, hole=None):
    p = plan(inset); n = len(p); v = [(x, y, z0) for x, y, _, _ in p] + [(x, y, z1) for x, y, _, _ in p]
    f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(reversed(range(n))), tuple(range(n, 2 * n))]; o = mesh(v, f, m, True); q = o.modifiers.new("b", "BEVEL"); q.width = .03; q.segments = 2; q.limit_method = "ANGLE"; return o
def shell(z0, z1, m, inset=0, u0=0, u1=1):
    """Стена по контуру: доля периметра от u0 до u1"""
    p = walk(inset, .4); a, b = int(u0 * len(p)), int(u1 * len(p)); q = p[a:b] + ([p[0]] if u1 >= 1 else [])
    v = [(x, y, z0) for x, y, _, _ in q] + [(x, y, z1) for x, y, _, _ in q]; n = len(q); return mesh(v, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], m, True, 60)
def walk(inset, step):
    """Точки по контуру через равные промежутки"""
    p = plan(inset, 16); L = [0]
    for i in range(len(p)): a, b = p[i], p[(i + 1) % len(p)]; L.append(L[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    n = max(4, round(L[-1] / step)); out = []; j = 0
    for i in range(n):
        d = L[-1] * i / n
        while L[j + 1] < d: j += 1
        a, b = p[j], p[(j + 1) % len(p)]; t = (d - L[j]) / max(1e-6, L[j + 1] - L[j]); nx, ny = a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t; k = math.hypot(nx, ny); out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, nx / k, ny / k))
    return out

def structure(floors, walls, glazed, scaffold, first=None):
    """first: с какого этажа начинается ролик. None: здание стоит"""
    T = lambda k: 0 if first is None or k <= first else round((k - first) * (NF - 26) / (floors - first))  # кадр, в котором готов этаж k
    slab(-.3, .25, concrete, -.5); grid = [(x, y) for x in (-12, -6, 0, 6, 12) for y in (-6.8, 0, 6.8)]; top_ = []
    for k in range(floors + 1):
        z = .25 + k * FH; cols, props = Boxes(concrete), Boxes(rebar); fl = []
        if k: fl.append(slab(z - .28, z, concrete))
        if k < floors:
            for x, y in grid: cols.add((BX + x, BY + y, z + (FH - .28) / 2), (.5, .5, FH - .28))
            if k >= floors - 2:
                for i in range(9):
                    for j in range(5): props.beam((BX - 12.8 + i * 3.2, BY - 7.6 + j * 3.8, z), (BX - 12.8 + i * 3.2, BY - 7.6 + j * 3.8, z + FH - .3), .07)
            cols.add((BX - 3, BY + 2, z + FH / 2), (5, 5, FH)); q = cols.done(.02); appear([o for o in fl if o], T(k)); appear(q, T(k) + (4 if T(k + 1) else 0), .9) if T(k + 1) or T(k) else None
            q = props.done(); appear(q, T(k) + 6, 0) if q and T(k + 1) else None
        else: appear(fl, T(k))
    # верхний ярус: арматура, стойки и ограждение поднимаются вместе с этажом
    z = .25 + floors * FH; cols, bars, forms = Boxes(concrete), Boxes(rebar), Boxes(plank); cols.add((BX - 3, BY + 2, z + 1.2), (5, 5, 2.4))
    for x, y in grid:
        h = 1.5 if (x + y) % 5 > 2 else 0
        if h: cols.add((BX + x, BY + y, z + h / 2), (.5, .5, h))
        for i in (-1, 1):
            for j in (-1, 1): bars.beam((BX + x + i * .17, BY + y + j * .17, z), (BX + x + i * .17 + R(-.04, .04), BY + y + j * .17 + R(-.04, .04), z + h + 1.3), .035)
    q = walk(.15, 2.2)
    for i, (x, y, _, _) in enumerate(q):
        forms.add((x, y, z + .55), (.06, .06, 1.1)); a = q[(i + 1) % len(q)]
        for h in (.55, 1.05): forms.beam((x, y, z + h), (a[0], a[1], z + h), .1, .03)
    for o in (cols.done(.02), bars.done(), forms.done()):
        if first is not None:
            for k in range(first, floors + 1): ease(o, "delta_location", [(T(k) - (0 if k > first else 0), (k - floors) * FH)] if k == first else [(T(k) - 7, (k - 1 - floors) * FH), (T(k) + 3, (k - floors) * FH)], 2)
    gl = glassm()
    for k in range(walls):  # каждый кирпич отдельный, с проёмами под окна
        wall = Boxes(brick); z = .25 + k * FH; pts = walk(.32, .31); n = len(pts); part = 1 if k < walls - 1 else .55
        for c in range(20):
            zz = z + .08 + c * .163
            if zz > z + FH - .3: break
            for i in range(n):
                if i / n < 1 - part or (i % 12 in range(4, 10) and 4 <= c < 16) or (k == walls - 1 and c > 9 + 8 * math.sin((i // 2) * .5)): continue
                a = walk_shift(pts, i, .5 * (c % 2)); wall.add((a[0], a[1], zz), (.296, .26, .15), math.atan2(a[3], a[2]) + pi / 2)
        o = wall.done()
        if first is not None and k >= first - 1: s = round(6 + (k - first + 1) * (NF - 40) / (walls - first + 1)); lay(o, s, 34)
    for k in range(glazed): z = .25 + k * FH; appear(shell(z + .75, z + 2.95, gl, .42), 0 if first is None else 45 + k * 14, 0)
    q = [p for p in walk(-1.5, 2.4) if p[0] < BX + 1 and p[1] < BY + 4]; q.sort(key=lambda p: math.atan2(p[1] - BY, p[0] - BX) % (2 * pi))
    for l in range(1, scaffold + 1):  # леса ярус за ярусом
        pipe, deck = [], Boxes(plank); z = l * 2.0
        for i, (x, y, nx, ny) in enumerate(q):
            for d in (0, -1): pipe.append([(x + nx * d, y + ny * d, z - 2), (x + nx * d, y + ny * d, z + 1.1)])
            pipe.append([(x, y, z), (x - nx, y - ny, z)])
            if i + 1 < len(q):
                a = q[i + 1]; deck.beam(((x - nx * .5), (y - ny * .5), z), ((a[0] - a[2] * .5), (a[1] - a[3] * .5), z), .05, .9)
                for h in (.55, 1.05): pipe.append([(x, y, z + h), (a[0], a[1], z + h)])
                if (i + l) % 3 == 0: pipe.append([(x, y, z - 2), (a[0], a[1], z)])
        f0 = 0 if first is None or l <= 2 else round((l - 2) * (NF - 34) / (scaffold - 2)); o, d = rope(pipe, .028, steel, None, 2), deck.done()
        if f0: appear(o, f0, .7); appear(d, f0 + 3, .7)
def walk_shift(p, i, t): a, b = p[i], p[(i + 1) % len(p)]; return tuple(a[k] + (b[k] - a[k]) * t for k in range(4))

def finished(skip=None, gap=0):
    """Готовый офис: стекло по кругу, белые пояса, тёплые деревянные рёбра. Этаж skip пустой: туда встаёт office(), напротив x=gap нет стоек"""
    hole = lambda k, x, y: k == skip and y < BY and abs(x - gap) < 1.0
    gl = glassm((.62, .76, .8), 1.75); oakf, lampm = tex("oakfin", "#a8713f", "#d29b62", .45, 1.2, bump=.1, stretch=(4, 4, .4), coat=.3), simple("#fff0d6", .5, 9); inner = tex("bare", "#a5a29b", "#c1beb6", .9, .5)
    slab(-.2, .3, tex("plinth", "#bfc1c0", "#d8dad8", .5, .6, bump=.05), -2.4); slab(-.3, .15, concrete, -3.0)
    floorm, wallm = tex("fl", "#9b7a58", "#b7946d", .4, .6, bump=.03), tex("wl", "#d9d5cc", "#ece9e2", .8, .6, bump=.03)
    for k in range(FL + 1):
        fins, mul, desk, mon, lampb = Boxes(oakf), Boxes(dark), Boxes(white), Boxes(dark), Boxes(lampm); f0 = 8 + k * 10
        z = .3 + k * FH; slab(z - .42 if k else z - .1, z + .1, white, -.55 if k else 0)
        if k == FL: slab(z + .1, z + 1.0, white, .4); slab(z + .1, z + .9, tex("roof", "#6d7276", "#8a8f92", .9), .7); break
        slab(z + .1, z + .13, floorm, .5); G = [shell(z + .1, z + FH - .4, gl, .25)]; cc = Boxes(inner)
        for x in (-12, -6, 0, 6, 12): [cc.add((BX + x, BY + y, z + FH / 2 - .1), (.45, .45, FH - .4)) for y in (-6.8, 6.8) if k != skip or y > 0]
        cc.done(.02)
        for i, (x, y, nx, ny) in enumerate(walk(.22, 1.55)): hole(k, x, y) or mul.add((x, y, z + FH / 2 - .1), (.06, .14, FH - .45), math.atan2(ny, nx) + pi / 2)
        if k:
            for i, (x, y, nx, ny) in enumerate(walk(-.3, .775)):
                if (math.sin(i * .21 + k * 1.1) + math.sin(i * .083 - k * .7)) > .15 and not hole(k, x, y): fins.add((x, y, z + FH / 2 - .1), (.07, .36, FH - .45), math.atan2(ny, nx) + pi / 2)
        c = Boxes(wallm); c.add((BX - 1, BY + 1.5, z + FH / 2), (15, 7, FH - .3)) if k != skip else c.add((BX, BY + 4, z + FH / 2), (24, 2, FH - .3)); c.done()
        for i in range(14 if k != skip else 0):
            x = BX - 12 + i * 1.9
            for y in (BY - 6.2, BY + 6.6):
                desk.add((x, y, z + .85), (1.5, .75, .05)); mon.add((x, y + .15, z + 1.2), (.62, .04, .38)); lampb.add((x, y, z + FH - .45), (1.2, .2, .04))
        appear(G + [mul.done()], f0, 1.0, 16); o = fins.done()
        if o: lay(o, f0 + 8, 26)
        for o in (desk.done(), mon.done()): appear(o, max(1, f0 - 4), .5)
        appear(lampb.done(), f0 + 16 + k % 3 * 3, 0)
    can = Boxes(orange); can.add((BX, BY - HD - 1.9, 3.35), (7.5, 3.6, .22)); can.done(.08); p = Boxes(dark)
    for x in (-3.3, 3.3): p.add((BX + x, BY - HD - 3.4, 1.7), (.14, .14, 3.2))
    p.done(); t = tex("pave", "#b3aea4", "#cfcac0", .8, 1.2, bump=.2); b = Boxes(t)
    for i in range(38):
        for j in range(12):
            x, y = BX - 13.7 + i * .74, 2.0 - 4.2 + j * .74
            b.add((x, y, .02), (.72, .72, .1))
    for i in range(10):
        for j in range(8): b.add((BX - 3.3 + i * .74, 6.6 + j * .74, .02), (.72, .72, .1))
    b.done(.008); sh = Boxes(tex("shrub", "#47702f", "#7ba047", .8, 3)); v = []
    for x0, x1 in ((-14, -5), (5, 14)):
        pl = Boxes(white); pl.add((BX + (x0 + x1) / 2, 8.2, .3), (x1 - x0, 1.2, .5)); pl.done(.03)
        for i in range(9000): sh.add((BX + R(x0 + .1, x1 - .1), 8.2 + R(-.5, .5), .55 + R(0, .55) * (1 + .3 * math.sin(i))), (.09, .05, .012), R(0, 6), R(-1.2, 1.2))
    sh.done(); be, bl = Boxes(plank), Boxes(dark)
    for x in (-9, 9): [be.add((BX + x, 3.6 + k * .13, .48), (2.2, .1, .05)) for k in range(4)]; [bl.add((BX + x + a, 3.8, .25), (.08, .45, .45)) for a in (-.8, .8)]
    be.done(.01); bl.done(.01)

# ---------- башенный кран ----------
def crane(loc, H, turn, jib=36, reach=20, drop=20, load_name=None):
    o = Boxes(orange); hw = .9; st = 1.9; x0, y0, _ = loc; base = Boxes(concrete); base.add((x0, y0, .5), (5.2, 5.2, 1.0)); base.done(.06)
    n = int(H / st)
    for i, (a, b) in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1))):
        o.beam((x0 + a * hw, y0 + b * hw, 1), (x0 + a * hw, y0 + b * hw, 1 + n * st), .17); c, d = ((1, -1), (1, 1), (-1, 1), (-1, -1))[i]
        for k in range(n):
            z = 1 + k * st; o.beam((x0 + a * hw, y0 + b * hw, z), (x0 + c * hw, y0 + d * hw, z), .08); p, q = ((a, b), (c, d)) if k % 2 else ((c, d), (a, b)); o.beam((x0 + p[0] * hw, y0 + p[1] * hw, z), (x0 + q[0] * hw, y0 + q[1] * hw, z + st), .075)
    o.done(); top = 1 + n * st; r = link(bpy.data.objects.new("jib", None)); r.location = (x0, y0, top); r.rotation_euler.z = turn
    lathe([(0, 0), (1.35, 0), (1.35, .35), (1.15, .4), (1.15, .75), (0, .75)], dark, 40, r)
    j = Boxes(orange); j.add((0, 0, 1.5), (1.7, 1.7, 1.5)); A0 = 2.1; apex = (0, 0, 8.6)
    for a, b in ((-.7, -.7), (.7, -.7), (.7, .7), (-.7, .7)): j.beam((a, b, 2.2), (a * .15, b * .15, 8.6), .15)
    for z in (3.6, 5.2, 6.8): k = 1 - (z - 2.2) / 6.4 * .85; q = .7 * k; [j.beam((a * q, b * q, z), (c * q, d * q, z), .07) for a, b, c, d in ((-1, -1, 1, -1), (1, -1, 1, 1), (1, 1, -1, 1), (-1, 1, -1, -1))]
    ns = int(jib / 1.5)
    for y in (-.65, .65): j.beam((.8, y, A0), (jib, y, A0), .13)
    j.beam((.8, 0, A0 + 1.25), (jib - .8, 0, A0 + 1.25), .14)
    for k in range(ns):
        x = .8 + k * 1.5; m = min(x + .75, jib)
        for y in (-.65, .65): j.beam((x, y, A0), (m, 0, A0 + 1.25), .065); j.beam((m, 0, A0 + 1.25), (min(x + 1.5, jib), y, A0), .065)
        j.beam((x, -.65, A0), (x, .65, A0), .06); j.beam((x, -.65, A0), (min(x + 1.5, jib), .65, A0), .05)
    for y in (-.75, .75): j.beam((-.8, y, A0), (-12.5, y, A0), .2); [j.beam((-x, y, A0 + 1.05), (-x - 1.9, y, A0 + 1.05), .045) for x in range(1, 11, 2)]; [j.beam((-x, y, A0), (-x, y, A0 + 1.05), .045) for x in range(1, 13, 2)]
    for k in range(8): j.beam((-1 - k * 1.5, -.75, A0), (-2.5 - k * 1.5, .75, A0), .07)
    j.done(0, r); w = Boxes(concrete)
    for k in range(5): w.add((-9.7 - k * .6, 0, A0 - .55), (.52, 2.0, 2.7))
    w.done(.04, r); w = Boxes(dark); w.add((-6.3, 0, A0 + .65), (1.9, 1.2, 1.1)); w.done(.06, r)
    rope([[apex, (jib * .42, 0, A0 + 1.3)], [apex, (jib * .82, 0, A0 + 1.3)], [apex, (-11.6, -.75, A0)], [apex, (-11.6, .75, A0)]], .04, dark, r)
    c = Boxes(white); c.add((1.35, -1.75, 1.35), (1.7, 1.35, .75)); c.add((1.35, -1.75, 2.95), (1.75, 1.4, .12)); c.done(.07, r); g = Boxes(glassm((.5, .62, .66), 1.6)); g.add((1.35, -1.75, 2.3), (1.62, 1.28, 1.2)); g.done(0, r)
    tr = link(bpy.data.objects.new("trolley", None)); tr.parent = r; tr.location = (reach, 0, A0); t = Boxes(dark); t.add((0, 0, -.18), (1.5, 1.5, .22)); t.done(.03, tr)
    hk = link(bpy.data.objects.new("hook", None)); hk.parent = tr; hk.location = (0, 0, -drop); t = Boxes(dark); t.add((0, 0, .35), (.5, .3, .8)); t.done(.03, hk)
    rope([[(0, 0, 0), (0, 0, -.15), (.1, 0, -.3), (.02, 0, -.42), (-.1, 0, -.34)]], .045, yellow, hk)
    ln = Boxes(dark); [ln.add((a, b, -.5), (.035, .035, 1)) for a in (-.2, .2) for b in (-.14, .14)]; ln = ln.done(0, tr); ln.location.z = -.2; ln.scale.z = drop - .85
    def move(turns=None, reaches=None, drops=None):
        if turns: ease(r, "rotation_euler", [(f, rad(v)) for f, v in turns], 2)
        if reaches: ease(tr, "location", reaches, 0)
        if drops: ease(hk, "location", [(f, -v) for f, v in drops], 2); ease(ln, "scale", [(f, v - .85) for f, v in drops], 2)
    return move, hk
def sling(hk, half, h): rope([[(0, 0, -.4), (a * half[0], b * half[1], -.4 - h)] for a in (-1, 1) for b in (-1, 1)], .022, yellow, hk)

# ---------- площадка ----------
def haze(m, col=(.62, .72, .82), a=70, b=900, k=.85):
    """Дальние предметы растворяются в воздухе"""
    s = N(m); out = next(q for q in s.n if q.type == "OUTPUT_MATERIAL"); last = out.inputs[0].links[0].from_socket; d = s.new("ShaderNodeCameraData"); e = s.new("ShaderNodeEmission"); e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = .62
    x = s.new("ShaderNodeMixShader"); s.link(s.rng(d.outputs["View Distance"], a, b, 0, k), x.inputs[0]); s.link(last, x.inputs[1]); s.link(e.outputs[0], x.inputs[2]); s.link(x.outputs[0], out.inputs[0]); return m
def wave(f, grow): u = max(0, min(1, (f - grow[0]) / (grow[1] - grow[0]))); return 6 + 230 * u ** 1.7
def world(ready, grow=None):
    """grow: кадры, за которые площадка зарастает газоном от здания к краям"""
    n = 90; v, f = [], []
    for j in range(n + 1):
        for i in range(n + 1):
            x, y = -160 + 320 * i / n, -90 + 320 * j / n; v.append((x, y, -.02))
    g = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)]
    if ready: gm = haze(tex("lawn", "#4b6a2a", "#6c8a3c", 1, .35, bump=1, bscale=16, dist=.06))
    else:
        gm = tex("soil", "#8f8676", "#b3a998", 1, .16, bump=.9, bscale=3, dist=.09); s = N(gm); old = s.src("Base Color"); stones = s.rng(s.pores(2.6, .5), 0, 1, .35, 0); s.set("Base Color", s.mix(stones, old, lin("#7d776d"))); old = s.src("Base Color")
        # следы колёс вдоль здания: темнее и плотнее
        g_ = s.new("ShaderNodeNewGeometry"); q = s.new("ShaderNodeSeparateXYZ"); s.link(g_.outputs["Position"], q.inputs[0]); wv = s.new("ShaderNodeMath", operation="ADD"); s.link(q.outputs[1], wv.inputs[0]); s.link(s.rng(s.noise(.05, 3), .3, .7, -3, 3), wv.inputs[1]); pp = s.new("ShaderNodeMath", operation="PINGPONG"); pp.inputs[1].default_value = 1.05; s.link(wv.outputs[0], pp.inputs[0])
        s.set("Base Color", s.mix(s.mix(s.rng(s.noise(.09, 4), .45, .6, 0, 1), (0, 0, 0), s.rng(pp.outputs[0], .12, .3, .6, 0)), old, lin("#6f685d"))); haze(gm)
    mesh(v, g, gm)
    if grow:
        gm = tex("lawn2", "#4b6a2a", "#6c8a3c", 1, .35, bump=1, bscale=16, dist=.06); haze(gm); s = N(gm); out = next(q for q in s.n if q.type == "OUTPUT_MATERIAL"); last = out.inputs[0].links[0].from_socket
        g_ = s.new("ShaderNodeNewGeometry"); d = s.new("ShaderNodeVectorMath", operation="DISTANCE"); d.inputs[1].default_value = (BX, BY, 0); s.link(g_.outputs["Position"], d.inputs[0]); front = s.new("ShaderNodeValue"); front.outputs[0].default_value = 0
        a = s.new("ShaderNodeMath", operation="SUBTRACT"); s.link(front.outputs[0], a.inputs[0]); s.link(d.outputs["Value"], a.inputs[1]); b = s.new("ShaderNodeMath", operation="ADD"); s.link(a.outputs[0], b.inputs[0]); s.link(s.rng(s.noise(.5, 6), .3, .7, -5, 5), b.inputs[1])
        x = s.new("ShaderNodeMixShader"); s.link(s.rng(b.outputs[0], 0, 2.5, 0, 1), x.inputs[0]); s.link(s.new("ShaderNodeBsdfTransparent").outputs[0], x.inputs[1]); s.link(last, x.inputs[2]); s.link(x.outputs[0], out.inputs[0])
        for f in range(grow[0], grow[1] + 1): front.outputs[0].default_value = wave(f, grow); front.outputs[0].keyframe_insert("default_value", frame=f)
        o = mesh([(x, y, -.006) for x, y in ((-160, -90), (160, -90), (160, 230), (-160, 230))], [(0, 1, 2, 3)], gm)
        for f, h in ((0, True), (grow[0] - 1, True), (grow[0], False)): o.hide_render = h; o.keyframe_insert("hide_render", frame=f)
        bk, wb = Boxes(haze(simple("#d9d2c6", .8), a=40, b=330)), Boxes(haze(simple("#5b6b78", .3), a=40, b=330)); bpy.ops.mesh.primitive_plane_add(size=1400, location=(0, 0, -.3)); bpy.context.object.data.materials.append(haze(simple("#6d7d5a", 1), a=70, b=420, k=.95))
        for i in range(34):
            x, y, h = R(-330, 60), R(-260, -115), random.choice((9, 12, 16, 21)); w = R(14, 28); bk.add((x, y, h / 2), (w, 12, h)); [wb.add((x - w / 2 + 1.5 + q * 2.6, y + 6.02, 1.9 + l * 3.2), (1.3, .08, 1.5)) for l in range(int(h / 3.2)) for q in range(int(w / 2.6))]
        bk.done(); wb.done()
    rd = haze(tex("asph", "#56595c", "#74777a", .85, .3, bump=.5, bscale=28)); b = Boxes(rd); b.add((0, -7, -.01), (320, 9, .06)); b.done(); b = Boxes(haze(simple("#f1f1ec", .7)))
    for i in range(-20, 21): b.add((i * 7, -7, .025), (3.2, .14, .01))
    b.done(); b = Boxes(haze(tex("kerb", "#b8b8b2", "#d2d2cc", .85, 1)))
    for y in (-2.4, -11.6): b.add((0, y, .06), (320, .25, .2))
    b.done()
    # горы и город вдали
    v, f = [], []; m = 140
    for i in range(m + 1):
        x = -900 + 1800 * i / m; h = 62 + 30 * math.sin(i * .11) + 18 * math.sin(i * .29 + 1) + 9 * math.sin(i * .71) + R(-4, 4); v += [(x, 760, -5), (x, 820, h)]
    mesh(v, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(m)], haze(simple("#7d8b8e", 1), (.6, .72, .85), 100, 900, .9), True, 80)
    town = [Boxes(haze(simple(c, .8), a=60, b=420)) for c in ("#e3ddd2", "#d2c3ad", "#c9ced1")]; win = Boxes(haze(simple("#5b6b78", .3), a=60, b=420))
    for i in range(60):
        x, y, h = R(-240, 240), R(110, 280), random.choice((7, 10, 13, 16, 28)); w, d = R(12, 26), R(10, 14); town[i % 3].add((x, y, h / 2), (w, d, h))
        for l in range(int(h / 3.2)):
            for q in range(int(w / 2.6)): win.add((x - w / 2 + 1.5 + q * 2.6, y - d / 2 - .02, 1.9 + l * 3.2), (1.3, .08, 1.5))
    [t.done() for t in town]; win.done()
    # деревья
    leaf = haze(tex("leaf", "#35561f", "#5f8335", .6, 2, bump=0)); bark = tex("bark", "#6d5641", "#8d7259", .95, 4, bump=.6); v, f = [], []
    for i in range(26000):
        a, z = R(0, 2 * pi), R(-1, 1); q = (.55 + .45 * R(0, 1) ** .5) * (1 + .22 * math.sin(a * 3 + z * 4)); c = Vector((math.cos(a) * math.sqrt(1 - z * z) * 1.7 * q, math.sin(a) * math.sqrt(1 - z * z) * 1.7 * q, 4.1 + z * 2.0 * q)); u = Vector((R(-1, 1), R(-1, 1), R(-1, 1))).normalized() * .085; w = u.cross(Vector((R(-1, 1), R(-1, 1), R(-1, 1)))).normalized() * .05; k = len(v); v += [tuple(c - u), tuple(c + w), tuple(c + u), tuple(c - w)]; f.append((k, k + 1, k + 2, k + 3))
    t0 = mesh(v, f, leaf); t1 = rope([[(0, 0, 0), (.05, .02, 1.4), (0, 0, 3.8)], [(0, 0, 2), (.7, .2, 3.9)], [(0, 0, 2.2), (-.6, -.3, 4.0)]], .09, bark)
    spots = [(R(-120, 120), R(58, 100)) for _ in range(46)] + ([(x, -13.4) for x in range(-90, 91, 9) if not (-34 < x < 22)] if not ready else [])
    if ready: spots += [(-19, 12), (-17, 20), (-20, 29), (24, 13), (23, 22), (25, 31), (-26, 8), (31, 8), (-33, 15), (38, 18)] + [(x, -13.6) for x in (-52, -43, -34, 34, 43, 52)]
    new = [(-19, 12), (-17, 20), (-20, 29), (24, 13), (23, 22), (25, 31), (-26, 8), (31, 8), (-33, 15), (38, 18)] if grow else []
    for x, y in spots + new:
        s, a = R(.9, 1.5), R(0, 6)
        for q in (t0, t1):
            c = q.copy(); link(c); c.location = (x, y, 0); c.scale = (s,) * 3; c.rotation_euler.z = a
            if (x, y) in new:  # молодые деревья вырастают вслед за газоном
                f0 = next(f for f in range(*grow) if wave(f, grow) > math.hypot(x - BX, y - BY)) + 4; appear(c, f0, 0); ease(c, "scale", [(f0, (.02,) * 3), (f0 + 26, (s,) * 3)], -1, "QUART", "EASE_OUT")
    t0.location.z = t1.location.z = -50
def yard():
    """Склад материалов, бытовки и забор"""
    p, _ = put("steny-i-kladka", (-9, 8.4, 0), .1, 1.25)
    for x, y, a in ((-6.4, 8.2, -.05), (-9.2, 10.8, .03), (-3.8, 8.6, .12), (10.4, 8.2, 1.6)): copy(p, (x, y, 0), a)
    q, _ = put("suhie-smesi-i-himiya", (13, 8.6, 0), -.1, 1.3); copy(q, (15.8, 8.4, 0), .2)
    for x0, y0, m, r0 in ((18.5, 11, orange, .3), (22.5, 11.5, tex("gpipe", "#7f868c", "#9aa1a7", .45, 2), .24), (-15.5, 9, steel, .17)):
        for row in range(4):
            for i in range(5 - row):
                bpy.ops.mesh.primitive_cylinder_add(radius=r0, depth=6, vertices=48, end_fill_type="NOTHING", location=(x0 + (i - (5 - row) / 2) * r0 * 2.04, y0, r0 + row * r0 * 1.76), rotation=(rad(90), 0, 0)); o = bpy.context.object; o.data.materials.append(m); s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = r0 * .1; bpy.ops.object.shade_smooth()
    for x, y, r0, h, m in ((-24, 13, 4.2, 2.3, sandm), (-30, 17, 3.4, 1.9, tex("gravel", "#8d8a84", "#b7b3ab", 1, 3, bump=1, bscale=14, dist=.05))):
        n, k = 72, 24; v = [(x, y, h)] + [(x + r0 * j / k * (1 + .08 * math.sin(3 * a + 1) + .03 * math.sin(9 * a)) * math.cos(a), y + r0 * j / k * (1 + .08 * math.sin(3 * a + 1) + .03 * math.sin(9 * a)) * math.sin(a), h * (1 - (j / k) ** 1.15) + R(-.025, .025)) for j in range(1, k + 1) for a in [2 * pi * i / n for i in range(n)]]
        mesh(v, [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [(1 + (j - 1) * n + i, 1 + j * n + i, 1 + j * n + (i + 1) % n, 1 + (j - 1) * n + (i + 1) % n) for j in range(1, k) for i in range(n)], m, True, 80)
    cab_, rib, wn_ = Boxes(white), Boxes(orange), Boxes(glassm((.3, .4, .45), 1.6))
    for i, z in ((0, 0), (1, 0), (0, 2.75)):
        x = 29 + i * 6.4; cab_.add((x, 17, 1.45 + z), (6.1, 2.5, 2.6)); rib.add((x, 17, .12 + z), (6.2, 2.6, .16)); rib.add((x, 17, 2.8 + z), (6.2, 2.6, .12))
        for d in (-1.7, .1): wn_.add((x + d, 15.72, 1.7 + z), (1.1, .06, 1.0))
        rib.add((x + 2.1, 15.72, 1.2 + z), (.9, .07, 2.0))
    cab_.done(.03); rib.done(.02); wn_.done()
    fence, mesh_ = Boxes(steel), []
    for i in range(44):
        x = -76 + i * 3.5
        if -13 < x < 15: continue
        fence.add((x, 1.2, 1.05), (.06, .06, 2.1)); fence.add((x + 1.75, 1.2, .1), (3.4, .05, .05)); fence.add((x + 1.75, 1.2, 2.05), (3.4, .05, .05)); mesh_ += [[(x + j * .25, 1.2, .1), (x + j * .25, 1.2, 2.05)] for j in range(14)] + [[(x, 1.2, .1 + j * .39), (x + 3.5, 1.2, .1 + j * .39)] for j in range(1, 5)]
    fence.done(); rope(mesh_, .008, steel, None, 1)
    for x, y in ((-12.4, .6), (-11.2, -1.4), (14.8, .7), (13.8, -1.4), (8.5, 3.6)):  # конусы
        lathe([(0, .7), (.035, .7), (.09, .47)], orange, 32, None, (x, y, 0)); lathe([(.09, .47), (.135, .28)], white, 32, None, (x, y, 0)); lathe([(.135, .28), (.19, .04), (.24, .04), (.24, 0), (0, 0)], orange, 32, None, (x, y, 0))
def lettering(r):
    """Надпись на борту с двух сторон"""
    ft = bpy.data.fonts.load("C:/Windows/Fonts/arialbd.ttf")
    for side in (-1, 1):
        for word, x, al in (("ENTER", -.74 + side * .13, "RIGHT"), ("TRADE", -.74 - side * .13, "LEFT")):  # стойка борта остаётся между словами
            t = bpy.data.curves.new("t", "FONT"); t.body = word; t.font = ft; t.size = .43; t.space_character = 1.2; t.align_x = al; t.align_y = "CENTER"; t.extrude = .004; t.materials.append(simple("#ffffff", .35)); q = link(bpy.data.objects.new("t", t)); q.parent = r; q.rotation_euler = (rad(90), 0, 0 if side < 0 else pi); q.location = (x, side * TEXT_Y, TEXT_Z)
def lorry(x, y, rz, s=1.35, cargo=True, way=None):
    r, o = load("truck", .15); by = {q.name.split(".")[0]: q for q in o}; cab(o, by["body"]); bpy.context.view_layer.update()
    for i in range(8):
        for q in [by["item%d" % i], *by["item%d" % i].children_recursive]: q.hide_render = not cargo
    lettering(r)
    r.location = (x, y, 0); r.rotation_euler.z = rz; r.scale = (s,) * 3
    if way:
        x0, f1 = way  # равномерно, потом мягко тормозит
        for f in range(-1, NF + 1):
            u = max(0, min(1, f / f1)); v = 1 - (1 - u) ** 2.2; r.location.x = x0 + (x - x0) * v; r.keyframe_insert("location", index=0, frame=f)
            for i in range(6): w = by["wheel%d" % i]; w.rotation_mode = "XYZ"; w.rotation_euler.y = abs(r.location.x - x) / (.46 * s) * -1; w.keyframe_insert("rotation_euler", frame=f)
        for a in [r, *(by["wheel%d" % i] for i in range(6))]:
            for fc in a.animation_data.action.fcurves:
                for k in fc.keyframe_points: k.interpolation = "LINEAR"
    return r, by
TEXT_Y, TEXT_Z = 1.311, 1.283

# ---------- офис ----------
def office(built=False):
    """built: комната внутри готового здания. Окна даёт фасад, экраны смотрят на окно, откуда влетает камера"""
    X, Y, H = 15, 9, 2.93 if built else 3.3; oak = tex("floor", "#a98e70", "#cdb697", .5, .9, bump=.12, bscale=4, coat=.25, stretch=(.5, 6, 1)); wl = tex("wall", "#eceae4", "#f7f5f0", .85, .5, bump=.05, bscale=60); f = Boxes(oak)
    for j in range(46):
        x = -X / 2 - R(0, 2)
        while x < X / 2: L = R(1.4, 2.2); f.add((x + L / 2, -Y / 2 + .1 + j * .2, -.01), (L - .004, .196, .03)); x += L
    f.done(.003); u = Boxes(dark); u.add((0, 0, -.08), (X + .4, Y + .4, .1)); u.done(); w = Boxes(wl); w.add((0, -Y / 2 - .1, H / 2), (X, .2, H)); w.add((-X / 2 - .1, 0, H / 2), (.2, Y, H)); w.add((X / 2 + .1, 0, H / 2), (.2, Y, H)); w.add((0, 0, H + .1), (X + .4, Y + .4, .2)); w.done()
    acc = Boxes(orange); acc.add((X / 2 - .01, 1.6, H / 2), (.04, 4.4, H)); acc.done(); sl = Boxes(tex("slat", "#a87342", "#cf9a63", .5, 2, bump=.1, stretch=(4, 4, .4)))
    for i in range(34): sl.add((X / 2 - .06, -Y / 2 + .1 + i * .11, H / 2), (.07, .05, H))
    sl.done(.004); fr = Boxes(dark)  # окна во всю стену
    for i in range(0 if built else 9): fr.add((-X / 2 + i * X / 8, Y / 2, H / 2), (.07, .12, H))
    for z in () if built else (.05, 2.55, H - .05): fr.add((0, Y / 2, z), (X, .1, .07))
    fr.done(.008); g = Boxes(glassm((.97, .98, .98), 1.12)); built or g.add((0, Y / 2 + .02, H / 2), (X, .012, H)); g.done()
    lm = simple("#fff6e8", .5, 5); L = Boxes(lm); hang = []
    for x in (-4.4, 0, 4.4): L.add((x, .3, 2.62), (3.4, .09, .03)); hang += [[(x + d, .3, 2.64), (x + d, .3, H)] for d in (-1.5, 1.5)]; q = Boxes(dark); q.add((x, .3, 2.665), (3.42, .11, .06)); q.done(.01); area((x, .3, 2.58), (x, .3, 0), 3.2, 55, (1, .93, .82), .1)
    L.done(); rope(hang, .004, dark, None, 1)
    top, leg = Boxes(tex("desktop", "#e9e5dc", "#f6f3ec", .4, .8, bump=.04, coat=.2)), Boxes(white); scr = scene_screen(); keys = Boxes(dark); alu = tex("alu", "#aeb3b8", "#c6cacd", .32, 1, .95, .02)
    ST = []
    rows = [(-4.4, 1.6), (-2.7, 1.6), (1.0, 1.6), (2.7, 1.6), (-4.4, -1.4), (-2.7, -1.4), (1.0, -1.4), (2.7, -1.4)]
    for n, (x, y) in enumerate(rows):
        had = set(bpy.data.objects); top, leg, keys = Boxes(top.m), Boxes(leg.m), Boxes(keys.m)
        top.add((x, y, .74), (1.66, .8, .035))
        for a in (-.76, .76): leg.add((x + a, y, .36), (.05, .6, .72)); leg.add((x + a, y, .02), (.06, .74, .04))
        chair(x + R(-.12, .12), y - .72, R(-.45, .45) + pi)
        if n % 3 == 1: monitor(x - .1, y + .16, .76, R(-.12, .12), alu, scr); keys.add((x - .1, y - .16, .765), (.44, .14, .014)); keys.add((x + .24, y - .16, .77), (.06, .1, .025))
        else: laptop(x + R(-.1, .1), y - .02, .76, R(-.2, .2), alu, scr)
        lathe([(0, 0), (.035, 0), (.04, .09), (.034, .09), (.03, .01), (0, .01)], orange if n % 2 else white, 32, None, (x + .58, y + .1, .76))
        pp = Boxes(white); [pp.add((x - .58, y - .02, .76 + i * .003), (.21, .297, .002), R(-.12, .12)) for i in range(6)]; pp.done(); ch = [o for o in bpy.data.objects if o not in had and not o.parent]
        appear([top.done(.008), leg.done(.006)], 4 + n * 7, .7, 14); keys.done(.004)
        for q, o in enumerate(o for o in bpy.data.objects if o not in had and not o.parent and not o.animation_data): appear(o, 14 + n * 7 + q * 2, .6, 14)
        if built:
            e = empty((x, y, 0), pi)
            for o in [o for o in bpy.data.objects if o not in had and o != e and not o.parent]: o.parent = e; o.matrix_parent_inverse = Matrix.Translation((-x, -y, 0))
    # шкафы с папками, принтер, диван, растения
    had = set(bpy.data.objects); box_ = Boxes(white); cols = [Boxes(m) for m in (orange, dark, tex("bl", "#5d7f95", "#7796a9", .6, 3), white)]
    for x in (-6.2, -4.9, -3.6):
        for z in (0, .42, .84, 1.26, 1.68, 2.1): box_.add((x, -Y / 2 + .2, z + .02), (1.28, .38, .03))
        for a in (-.64, .64): box_.add((x + a, -Y / 2 + .2, 1.07), (.03, .38, 2.12))
        for z in (.45, .87, 1.29, 1.71):
            u = x - .58
            while u < x + .45:
                if R(0, 1) < .82: random.choice(cols).add((u + .035, -Y / 2 + .22, z + .15), (.064, .27, .29))
                u += .07
    box_.add((-.6, -Y / 2 + .32, .38), (3.6, .55, .76)); box_.done(.006); [c.done(.004) for c in cols]
    printer(-1.5, -Y / 2 + .32, .76, 1.0); printer(.15, -Y / 2 + .32, .76, .8)
    sofa(5.6, -2.9); plant(6.7, 3.6, 1.25); built or plant(-6.8, 3.5, 1.35); plant(3.6, -4.0, .95)
    for q, o in enumerate(sorted((o for o in bpy.data.objects if o not in had and not o.parent), key=lambda o: o.type == "EMPTY")): appear(o, 6 + q * 6, .8, 15)
    if built: area((0, Y / 2 - .1, 1.8), (0, 0, 1.2), X - 1, 130, (.86, .93, 1), 2.2); return
    # город за окном
    b = Boxes(haze(simple("#c4c2bc", .8), (.72, .82, .92), 20, 260, .8)); wb = Boxes(haze(simple("#647684", .3), (.72, .82, .92), 20, 260, .8))
    for i in range(46):
        x, y, h, w_ = R(-150, 150), R(70, 230), R(-14, 8), R(12, 26); b.add((x, y, h - 20), (w_, 12, 40))
        for l in range(6): [wb.add((x - w_ / 2 + 1.4 + q * 2.6, y - 6.03, h - 2 - l * 3.2), (1.3, .08, 1.5)) for q in range(int(w_ / 2.6))]
    b.done(); wb.done(); bpy.ops.mesh.primitive_plane_add(size=1600, location=(0, 700, -24)); bpy.context.object.data.materials.append(haze(simple("#6d7d5a", 1), (.72, .82, .92), 20, 400, .92))
    area((0, Y / 2 - .1, 1.8), (0, 0, 1.2), X - 1, 130, (.86, .93, 1), 2.6)
def scene_screen():
    im = bpy.data.images.new("ui", 512, 320, float_buffer=True); px = []
    for j in range(320):
        for i in range(512):
            y = 319 - j; c = (.93, .95, .97)
            if y < 34: c = (1, .28, .0)
            elif i < 96: c = (.09, .11, .14) if not (56 < y % 40 + 40 < 60 and 14 < i < 80) else (.5, .55, .6)
            elif 52 < y < 120 and (i - 112) % 132 < 116 and i < 505: c = (1, 1, 1) if (i - 112) % 132 > 6 else (1, .35, .02)
            elif 136 < y < 304 and 112 < i < 500:
                q = (i - 120) // 26; h = 40 + (q * 37 % 100); c = (1, 1, 1)
                if (i - 120) % 26 < 15 and i > 120 and y > 292 - h and y < 292: c = (.12, .45, .75) if q % 3 else (1, .35, .02)
            px += [c[0] ** 2.2, c[1] ** 2.2, c[2] ** 2.2, 1]
    im.pixels = px; m = bpy.data.materials.new("scr"); m.use_nodes = True; s = N(m); t = s.new("ShaderNodeTexImage"); t.image = im; s.link(t.outputs[0], s.b.inputs["Emission Color"]); s.b.inputs["Emission Strength"].default_value = 1.1; s.set("Base Color", (.01, .01, .01)); s.set("Roughness", .15); return m
def panel(w, h, m, parent, loc):
    me = bpy.data.meshes.new("p"); me.from_pydata([(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [], [(0, 1, 2, 3)]); u = me.uv_layers.new()
    for l, c in zip(u.data, ((0, 0), (1, 0), (1, 1), (0, 1))): l.uv = c
    me.materials.append(m); o = link(bpy.data.objects.new("p", me)); o.parent = parent; o.location = loc; return o
def empty(loc, rz=0, parent=None, rx=0): e = link(bpy.data.objects.new("e", None)); e.location = loc; e.rotation_euler = (rx, 0, rz); e.parent = parent; return e
def laptop(x, y, z, rz, m, scr):
    e = empty((x, y, z), rz); b = Boxes(m); b.add((0, 0, .009), (.345, .24, .014)); b.done(.005, e); k = Boxes(dark); [k.add((-.143 + i * .022, .072 - j * .021, .0168), (.019, .018, .003)) for i in range(14) for j in range(5)]; k.done(.001, e); p = Boxes(steel); p.add((0, -.066, .0165), (.115, .07, .001)); p.done(0, e)
    h = empty((0, .118, .014), 0, e, rad(-17)); b = Boxes(m); b.add((0, .004, .113), (.345, .006, .226)); b.done(.002, h); b = Boxes(dark); b.add((0, .0005, .113), (.337, .002, .218)); b.done(0, h); panel(.322, .2, scr, h, (0, -.0012, .115))
def monitor(x, y, z, rz, m, scr):
    e = empty((x, y, z), rz); b = Boxes(m); b.add((0, .03, .006), (.24, .18, .012)); b.add((0, .07, .17), (.05, .02, .33)); b.done(.004, e); b = Boxes(dark); b.add((0, .04, .33), (.62, .025, .37)); b.done(.006, e); panel(.605, .345, scr, e, (0, .0265, .333))
def chair(x, y, rz):
    e = empty((x, y, 0), rz); b = Boxes(dark); v = []
    for i in range(5): a = 2 * pi * i / 5; b.beam((0, 0, .09), (.29 * math.cos(a), .29 * math.sin(a), .065), .045, .03); v.append((.3 * math.cos(a), .3 * math.sin(a), .03))
    b.done(.008, e); lathe([(0, .08), (.032, .08), (.032, .28), (.02, .28), (.02, .43), (0, .43)], steel, 24, e)
    for q in v: bpy.ops.mesh.primitive_uv_sphere_add(radius=.03, segments=20, ring_count=12, location=q); o = bpy.context.object; o.data.materials.append(dark); o.data.shade_smooth(); o.parent = e
    def pad(fn, m, n=20, t=.05):
        vs = [fn(i / n * 2 - 1, j / n * 2 - 1) for j in range(n + 1) for i in range(n + 1)]; o = mesh(vs, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)], m, True, 80); o.parent = e; q = o.modifiers.new("s", "SOLIDIFY"); q.thickness = t; q = o.modifiers.new("b", "SUBSURF"); q.levels = q.render_levels = 2
    sq = lambda u, w, a, b: (u * a * math.sqrt(1 - w * w * .28), w * b * math.sqrt(1 - u * u * .28))
    pad(lambda u, w: (*sq(u, w, .27, .27), .49 + .02 * u * u - .035 * max(0, -w) ** 2), fabric); pad(lambda u, w: (sq(u, w, .25, .32)[0], .25 + .05 * w - .05 * u * u + .03 * (1 - w * w), .92 + sq(u, w, .25, .32)[1]), fabric, t=.035)
    b = Boxes(dark); b.beam((0, .1, .45), (0, .3, .5), .06, .02); b.beam((0, .3, .5), (0, .32, .85), .06, .02)
    for s in (-.3, .3): b.beam((s, .05, .46), (s, .05, .68), .035, .02); b.add((s, .02, .69), (.07, .26, .03))
    b.done(.008, e)
def printer(x, y, z, s):
    e = empty((x, y, z)); e.scale = (s,) * 3; b = Boxes(white); b.add((0, 0, .15), (.5, .42, .3)); b.add((0, .02, .36), (.48, .38, .1)); b.done(.025, e); d = Boxes(dark); d.add((0, -.17, .29), (.42, .1, .05)); d.add((.12, -.2, .37), (.17, .02, .07)); d.add((0, -.212, .07), (.44, .008, .1)); d.done(.006, e); p = Boxes(simple("#ffffff", .8)); p.add((0, -.27, .275), (.21, .22, .006)); p.done(0, e); o = Boxes(orange); o.add((-.19, -.212, .22), (.06, .006, .012)); o.done(0, e)
def sofa(x, y):
    m = tex("sofa", "#d86a2c", "#ee8446", .95, 6, bump=.4, bscale=110, dist=.002); e = empty((x, y, 0), pi / 2 * 3)
    for c, d in (((0, 0, .27), (1.9, .85, .22)), ((-.46, -.03, .45), (.9, .76, .17)), ((.46, -.03, .45), (.9, .76, .17)), ((0, .36, .6), (1.9, .2, .5)), ((-.98, 0, .42), (.17, .85, .46)), ((.98, 0, .42), (.17, .85, .46))): b = Boxes(m); b.add(c, d); o = b.done(.065, e); o.modifiers["b"].segments = 5
    b = Boxes(dark); [b.add((a, c, .08), (.04, .04, .16)) for a in (-.85, .85) for c in (-.32, .32)]; b.done(0, e)
def plant(x, y, s):
    e = empty((x, y, 0), R(0, 6)); e.scale = (s,) * 3; lathe([(0, 0), (.15, 0), (.19, .36), (.17, .36), (.16, .3), (0, .3)], white, 40, e); g = tex("pl", "#2f6b34", "#5d9a48", .42, 3, bump=.1, coat=.2); v, f = [], []
    for i in range(34):
        a = i * 2.4; q = R(.35, .75); h = R(.75, 1.5); pts = [Vector((math.cos(a) * q * t ** 1.5, math.sin(a) * q * t ** 1.5, .3 + (h - .3) * (t ** .75) - .28 * t ** 3)) for t in [j / 9 for j in range(10)]]; d = Vector((-math.sin(a), math.cos(a), 0)); k = len(v)
        for j, p in enumerate(pts): t = j / 9; w = .075 * math.sin(pi * min(1, .06 + t ** 1.6 * .94)) + .006; v += [tuple(p - d * w), tuple(p + Vector((0, 0, -.014))), tuple(p + d * w)]
        for j in range(9): b = k + j * 3; f += [(b, b + 1, b + 4, b + 3), (b + 1, b + 2, b + 5, b + 4)]
    o = mesh(v, f, g, True, 80); o.parent = e
