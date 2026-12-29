# Сцены, собранные прямо в Blender: открытая коробка с товарами и три предмета для карточек «Один поставщик». Снимает tools/goods.py
from studio import *
from mathutils import Matrix

def mat(k, col="#808080"):
    m = bpy.data.materials.get("s_" + k)
    if not m: m = bpy.data.materials.new(k); m.use_nodes = True; m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*lin(col), 1); improve(m); m.name = "s_" + k
    return m

def put(objs, loc, rot=(0, 0, 0), k=1):
    """Собирает предмет вокруг точки в центре его низа и ставит на место"""
    bpy.context.view_layer.update(); lo, hi = bounds(objs); e = link(bpy.data.objects.new("e", None)); e.location = ((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z); bpy.context.view_layer.update()
    for o in objs: w = o.matrix_world.copy(); o.parent = e; o.matrix_parent_inverse = e.matrix_world.inverted(); o.matrix_world = w
    e.location = loc; e.rotation_euler = [rad(a) for a in rot]; e.scale = (k, k, k); bpy.context.view_layer.update(); return objs

def take(glb, want, loc, rot=(0, 0, 0), k=1):
    """Достаёт из готовой модели нужные детали: want(имя объекта, имена материалов)"""
    root, new = load(glb); keep = [o for o in new if o.type == "MESH" and want(o.name.split(".")[0], {s.material.name.split(".")[0] for s in o.material_slots if s.material})]
    w = {o: o.matrix_world.copy() for o in keep}
    for o in keep: o.parent = None; o.matrix_world = w[o]
    for o in [o for o in new if o not in keep] + [root]: bpy.data.objects.remove(o)
    return put(keep, loc, rot, k)

def flute():
    """Торец гофрокартона: волна между двумя слоями"""
    m = bpy.data.materials.get("flute")
    if m: return m
    m = bpy.data.materials.new("flute"); m.use_nodes = True; s = N(m); w = s.new("ShaderNodeTexWave", Scale=20, Distortion=.4, bands_direction="DIAGONAL"); t = s.new("ShaderNodeTexCoord"); s.link(t.outputs["Object"], w.inputs["Vector"])
    s.set("Base Color", s.mix(w.outputs[1], lin("#8d6640"), lin("#c79c69"))); s.set("Roughness", .95); s.bump((w.outputs[1], .6, .01)); return m

def sheet(loc, size, rot=(0, 0, 0), hinge=None):
    """Лист картона. hinge: сторона сгиба (ось, знак), вокруг неё лист повёрнут"""
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = size; bpy.ops.object.transform_apply(location=False); thin = min(range(3), key=lambda i: size[i])
    o.data.materials.append(mat("kraft")); o.data.materials.append(flute())
    for p in o.data.polygons: p.material_index = 0 if abs(p.normal[thin]) > .5 else 1
    if hinge: a, z = hinge; v = Vector((0, 0, 0)); v[a] = -z * size[a] / 2; o.data.transform(Matrix.Translation(-v))
    o.location = loc; o.rotation_euler = [rad(a) for a in rot]; q = o.modifiers.new("b", "BEVEL"); q.width = .006; q.segments = 2; return o

def lathe(profile, m, loc=(0, 0, 0), steps=96):
    """Точёная деталь: профиль (радиус, высота) вокруг вертикальной оси"""
    v, f, n = [], [], len(profile)
    for i in range(steps):
        a = i / steps * math.tau; v += [(r * math.cos(a), r * math.sin(a), z) for r, z in profile]
        f += [(i * n + j, (i + 1) % steps * n + j, (i + 1) % steps * n + j + 1, i * n + j + 1) for j in range(n - 1)]
    d = bpy.data.meshes.new("l"); d.from_pydata(v, [], f); d.materials.append(m); o = link(bpy.data.objects.new("l", d)); o.location = loc
    for p in d.polygons: p.use_smooth = True
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=rad(40)); o.select_set(False); return o

def one():
    W, D, H, T = 2.3, 1.7, 1.05, .04; o = []
    o += [sheet((0, 0, T / 2), (W, D, T)), sheet((0, -D / 2, H / 2), (W, T, H)), sheet((0, D / 2, H / 2), (W, T, H)), sheet((-W / 2, 0, H / 2), (T, D, H)), sheet((W / 2, 0, H / 2), (T, D, H))]
    F = .62  # отогнутые клапаны
    o += [sheet((0, -D / 2 - .02, H), (W - .03, F, T), (62, 0, 0), (1, -1)), sheet((0, D / 2 + .02, H), (W - .03, F, T), (38, 0, 0), (1, 1)), sheet((-W / 2 - .02, 0, H), (F, D - .03, T), (0, -40, 0), (0, -1)), sheet((W / 2 + .02, 0, H), (F, D - .03, T), (0, 56, 0), (0, 1))]
    o += take("one", lambda n, m: "sticker" in m, (-.45, -1.137, .6), (-28, 0, 0), .8)  # наклейка на переднем клапане
    pipe = lambda c: (lambda n, m: n == {"o": "Mesh_11", "g": "Mesh_15", "w": "Mesh_16"}[c])
    for c, x, y, a, b in (("o", -.86, .5, 82, -14), ("w", -.5, .56, 80, -4), ("g", -.68, .2, 84, -8)): o += take("inzhenernye-sistemy", pipe(c), (x, y, .3), (a, b, 0), .92)
    o += take("elektrika-i-osveschenie", lambda n, m: n not in ("Mesh_31", "Mesh_32", "Mesh_33"), (.62, .4, .62), (0, 0, 8), .5)
    n = {"i": 0}
    def first(_, m):
        if "cement_bag" not in m: return False
        n["i"] += 1; return n["i"] == 1
    o += take("suhie-smesi-i-himiya", first, (0, .5, .4), (80, 0, 10), 1.0)
    o += take("instrument-i-specodezhda", lambda _, m: m & {"abs", "plastic"}, (-.55, -.4, .9), (0, 0, 14), .56)
    o += take("otdelka", lambda _, m: m & {"steel", "print"}, (.14, -.42, .74), (0, 0, 4), .74)
    o += take("instrument-i-specodezhda", lambda _, m: "Drill_01" in m, (.72, -.42, .68), (0, 0, -8), .72)
    return o

def paper(loc, rot=(0, 0, 0), k=1): return take("step-3", lambda n, m: m & {"print", "paper", "sheet"}, loc, rot, k)

def why1():  # договор, печать и ручка
    o = [cube((0, 0, .02), (1.75, 2.2, .04), mat("dark"), .015)]
    p = paper((0, 0, 0)); e = p[0].parent; e.rotation_euler = (rad(-90 + 23.9), 0, 0); bpy.context.view_layer.update(); lo, hi = bounds(p); e.location += Vector((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, .045 - lo.z)); o += p
    x, y = .42, -.5
    o += [lathe([(0, 0), (.3, 0), (.31, .02), (.31, .13), (.29, .15), (0, .15)], mat("accent"), (x, y, .07)), lathe([(0, .15), (.13, .15), (.13, .2), (.1, .23), (0, .23)], mat("chrome"), (x, y, .07)),
          lathe([(0, .22), (.09, .22), (.075, .3), (.07, .42), (.1, .56), (.15, .68), (.17, .8), (.155, .92), (.1, 1.0), (.03, 1.03), (0, 1.03)], mat("oak"), (x, y, .07))]
    return o + take("step-3", lambda n, m: m & {"chrome", "paint"}, (-.35, -.35, .09), (92, 0, 52), .95)

def why2():  # счёт и калькулятор
    o = []
    for i, a in enumerate((-7, 4)):
        p = paper((0, 0, 0)); e = p[0].parent; e.rotation_euler = (rad(-90 + 23.9), 0, rad(a)); bpy.context.view_layer.update(); lo, hi = bounds(p); e.location += Vector((-.28 - (lo.x + hi.x) / 2, .15 - (lo.y + hi.y) / 2, .005 + i * .02 - lo.z)); o += p
    c = [cube((0, 0, .09), (.95, 1.4, .18), mat("dark"), .05), cube((0, .47, .185), (.78, .28, .02), mat("plastic"), .01), cube((0, .47, .196), (.7, .2, .006), simple("#9fb5a4", .15), .004)]
    seg = simple("#1c231e", .5)
    for i, d in enumerate("306889"[:6]):  # цифры на экране: семь палочек
        on = {"0": "abcdef", "3": "abgcd", "6": "afgedc", "8": "abcdefg", "9": "abcdfg"}[d]; x = -.25 + i * .1
        for s, (sx, sy, w, h) in {"a": (0, .06, .05, .011), "g": (0, 0, .05, .011), "d": (0, -.06, .05, .011), "b": (.028, .03, .011, .05), "c": (.028, -.03, .011, .05), "f": (-.028, .03, .011, .05), "e": (-.028, -.03, .011, .05)}.items():
            if s in on: c.append(cube((x + sx, .47 + sy, .2), (w, h, .004), seg, 0))
    for r in range(5):
        for q in range(4): c.append(cube((-.3 + q * .2, .22 - r * .19, .195), (.155, .135, .07), mat("accent" if q == 3 else "white" if r else "grey"), .025))
    return o + put(c, (.5, -.45, .05), (0, 0, -14), 1.05)

def why3():  # коробка и метка места доставки
    o = take("one", lambda n, m: m & {"kraft", "tape", "sticker"}, (-.3, .1, 0), (0, 0, 6), .92)
    r, z = .4, 1.32; prof = [(0, 0)] + [(.02 + (.355 - .02) * (t / 12) ** .8, t / 12 * (z - .18)) for t in range(1, 13)] + [(r * math.cos(rad(a)), z + r * math.sin(rad(a))) for a in range(-24, 91, 6)]
    pin = lathe(prof, mat("abs")); face = lathe([(0, 0), (.19, 0), (.2, .02), (.19, .04), (0, .05)], mat("white")); face.rotation_euler = (rad(90), 0, rad(32)); d = Vector((math.sin(rad(32)), -math.cos(rad(32)), 0)); face.location = Vector((0, 0, z)) + d * .375
    return o + put([pin, face], (.98, -.72, 0), k=.95)

SCENES = {"one": (one, .74), "why-1": (why1, .85), "why-2": (why2, .95), "why-3": (why3, .5)}
