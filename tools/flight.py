# История на главной: один непрерывный полёт. Грузовик приехал, кран снял груз, здание выросло, камера влетела в окно, собрался офис.
# blender -b --factory-startup -P tools/flight.py -- flight <pc|phone> <ширина> <качество> [номера кадров через запятую]
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from daylight import *
END = 640; sc.frame_end = END - 1

# ---------- помощники ----------
def made(fn, *a, **k):
    had = set(bpy.data.objects); out = fn(*a, **k); return [o for o in bpy.data.objects if o not in had], out
def shift(objs, off, k):
    """Переносит движение деталей на общую ленту времени: с кадра off, растянув в k раз"""
    done = set()
    for o in objs:
        a = o.animation_data and o.animation_data.action
        if a and a not in done:
            done.add(a)
            for fc in a.fcurves:
                for q in fc.keyframe_points: q.co.x = off + q.co.x * k; q.handle_left.x = q.co.x - 1; q.handle_right.x = q.co.x + 1
        for m in o.modifiers:
            if m.type == "BUILD": m.frame_start = off + m.frame_start * k; m.frame_duration *= k
def tree(o): return [o, *o.children_recursive]
def show(o, f, on):
    """С кадра f деталь видна или спрятана"""
    f = round(f)
    for c in tree(o):
        if f > 0 and not (c.animation_data and c.animation_data.action and c.animation_data.action.fcurves.find("hide_render")): c.hide_render = on; c.keyframe_insert("hide_render", frame=0)
        c.hide_render = not on; c.keyframe_insert("hide_render", frame=f)
def box(o):
    p = [c.matrix_world @ Vector(v) for c in tree(o) if c.type in ("MESH", "CURVE") for v in c.bound_box]
    return [(min(q[i] for q in p), max(q[i] for q in p)) for i in range(3)] if p else None
def track(o, path, i, vals):
    """Значение на каждый кадр"""
    for f, v in enumerate(vals): getattr(o, path)[i] = v; o.keyframe_insert(path, index=i, frame=f)
    for k in o.animation_data.action.fcurves.find(path, index=i).keyframe_points: k.interpolation = "LINEAR"
soft = lambda f, a, b: (lambda u: u * u * (3 - 2 * u))(max(0, min(1, (f - a) / (b - a))))

# ---------- площадка ----------
FIN, K, GROW, UP, UK = 395, .85, (402, 486), 205, 1.6  # фасад, его темп, газон, рост этажей, его темп
ROOM = 3; facade = lambda k: FIN + K * (8 + 10 * k)
world(False, GROW); stock, _ = made(yard); bpy.context.view_layer.update()
for o in [o for o in stock if not o.parent]:  # склад уходит, когда до него дошёл газон
    b = box(o)
    if not b: continue
    far = b[0][1] - b[0][0] > 60; d = 24 if far else math.hypot(sum(b[0]) / 2 - BX, sum(b[1]) / 2 - BY); f0 = next(f for f in range(*GROW) if wave(f, GROW) > d) - 4
    ease(o, "delta_location", [(f0, 0), (f0 + 16, -b[2][1] - .4)], 2, "CUBIC", "EASE_IN"); show(o, f0 + 17, False)

# грузовик: приехал полный, уехал, вернулся к готовому зданию
truck, by = lorry(5, -5, 0)
def tx(f):
    if f < 405: u = min(1, f / 92); return -34 + 39 * (1 - (1 - u) ** 2.2) + 120 * max(0, (f - 312) / 90) ** 2.1
    u = min(1, max(0, (f - 414) / 84)); return -80 + 84 * (1 - (1 - u) ** 2.2)
X = [tx(f) for f in range(END)]; track(truck, "location", 0, X)
for i in range(6): w = by["wheel%d" % i]; w.rotation_mode = "XYZ"; track(w, "rotation_euler", 1, [x / (.46 * 1.35) for x in X])
show(truck, 395, False); show(truck, 412, True)
for i in range(8):  # при первом рейсе середину кузова занимают два поддона
    for c in tree(by["item%d" % i]):
        c.animation_data_clear()
        for f, v in ((0, i not in (3, 7)), (395, True), (412, False)): c.hide_render = v; c.keyframe_insert("hide_render", frame=f)

# кран: два подъёма, потом разбирают
CR = (22, 20, 0); had = set(bpy.data.objects); go, hk = crane(CR, 33, 0); parts = [o for o in bpy.data.objects if o not in had and not o.parent]
aim = lambda x, y: (math.degrees(math.atan2(y - CR[1], x - CR[0])) % 360, math.hypot(x - CR[0], y - CR[1])); (ta, ra), (tb, rb), (tc, rc) = aim(1.7, -5), aim(4.5, -5), aim(6.2, 20.4); td, rd = aim(7.5, 21)
TOP = 35.4; low = lambda z: TOP - z - 3.9  # сколько троса, чтобы низ груза встал на высоту z
go([(0, 206), (88, ta), (134, ta), (196, tc), (226, tc), (276, tb), (308, tb), (362, td), (392, td), (440, 90)],
   [(0, 24), (88, ra), (134, ra), (196, rc), (226, rc), (276, rb), (308, rb), (362, rd), (392, rd)],
   [(0, 16), (60, 17), (106, low(1.47)), (118, low(1.47)), (166, low(12.5)), (192, low(12.5)), (213, low(7.28)), (220, low(7.28)), (240, 15), (284, low(1.47)), (292, low(1.47)), (338, low(28.2)), (362, low(28.2)), (380, low(24.8)), (388, low(24.8)), (404, 6)])
for o in parts: ease(o, "delta_location", [(424, 0), (492, -52)], 2); show(o, 493, False)
way = []
for f in range(END): sc.frame_set(f); way.append(hk.matrix_world.translation.copy())
for name, x0, pick, drop, gone, dy in (("steny-i-kladka", 1.7, 114, 216, 240, .25), ("uteplenie-i-gidroizolyaciya", 4.5, 288, 384, round(facade(7)), 0)):
    p, _ = put(name, (0, 0, 0), 0, 1.35); e = link(bpy.data.objects.new("load", None)); p.parent = e; p.location = (0, dy, 0); cen = [Vector((x0 + X[f] - 5, -5, 1.47)) if f <= pick else (way[min(f, drop)] - Vector((0, 0, 3.9))) for f in range(END)]
    for i in range(3): track(e, "location", i, [c[i] for c in cen])
    had = set(bpy.data.objects); sling(e, (1.05, .7), 2.35)
    for o in [o for o in bpy.data.objects if o not in had]: o.location.z = 3.9; show(o, pick - 2, True); show(o, drop + 2, False)
    show(p, gone, False)

# ---------- здание ----------
body, _ = made(structure, 7, 5, 0, 8, 2); raw = {o: [(min(v[i] for v in o.bound_box), max(v[i] for v in o.bound_box)) for i in range(3)] for o in body}; shift(body, UP, UK)
for o, b in raw.items():
    mat, top_ = o.data.materials[0], b[2][1]
    if o.type == "CURVE" or (mat == plank and top_ < 20): show(o, 366 + (8 - round((top_ - (1.1 if o.type == "CURVE" else 0)) / 2)) * 4, False)  # леса снимают сверху вниз
    else: show(o, facade(max(0, min(7, int((sum(b[2]) / 2 - .2) / FH)))) + 11, False)  # фасад закрыл этаж
GAP = 7.7; skin, _ = made(finished, ROOM, GAP)
for o in skin:
    if o.parent or o.animation_data: continue
    b = box(o); z = sum(b[2]) / 2; appear(o, 9 if z < 1.6 or b[2][0] < .1 else 8 + 10 * min(7, int((z + .3) / FH)), .9 if z > 1.6 else .35, 14)
shift(skin, FIN, K)

# ---------- офис на четвёртом этаже ----------
IN = 528; room, _ = made(office, True); base = link(bpy.data.objects.new("room", None)); base.location = (BX, 19.85, .3 + ROOM * FH + .15); base.rotation_euler.z = pi
shift(room, IN, .78); bpy.context.view_layer.update()
for o in room:  # стены и свет появляются вместе с фасадом этажа, мебель по своему расписанию
    a = o.animation_data and o.animation_data.action
    if not (a and a.fcurves.find("hide_render")):
        for f, v in ((0, True), (round(facade(ROOM) + 10), False)): o.hide_render = v; o.keyframe_insert("hide_render", frame=f)
    if not o.parent: o.parent = base

# ---------- полёт камеры ----------
KEYS = [  # кадр, где камера, куда смотрит, объектив: компьютер, телефон
    (0, (-15.5, -29, 3.3), (1, 3.5, 12.3), 22, 31), (95, (-12.5, -26.8, 2.7), (3.6, 5, 11.3), 22, 30), (200, (-10.5, -28, 5), (4, 9, 11.5), 23, 29), (300, (-10, -41, 13.5), (4, 18, 13), 25, 33),
    (385, (5, -47, 20), (4, 20, 14.5), 27, 35), (460, (23, -34, 19), (3, 20, 13), 27, 34), (515, (16.5, -7, 14.3), (3.2, 19, 12.3), 24, 30), (556, (8.0, 13.4, 12.72), (2, 22.3, 12.15), 21, 27),
    (600, (8.9, 16.5, 12.75), (2.4, 21.9, 11.85), 21, 26), (639, (8.6, 16.8, 12.72), (2.3, 21.9, 11.8), 21, 26)]
def curve(t, v):
    """Гладкая кривая через точки: в начале и в конце камера стоит"""
    t, v = np.array(t, float), np.array(v, float); n = len(t); h = np.diff(t); A_, b = np.zeros((n, n)), np.zeros(n); A_[0, 0] = A_[-1, -1] = 1
    for i in range(1, n - 1): A_[i, i - 1], A_[i, i], A_[i, i + 1] = 1 / h[i - 1], 2 / h[i - 1] + 2 / h[i], 1 / h[i]; b[i] = 3 * ((v[i] - v[i - 1]) / h[i - 1] ** 2 + (v[i + 1] - v[i]) / h[i] ** 2)
    m = np.linalg.solve(A_, b); out = []
    for f in range(END): i = min(n - 2, max(0, int(np.searchsorted(t, f, "right")) - 1)); u = (f - t[i]) / h[i]; out.append((2 * u ** 3 - 3 * u ** 2 + 1) * v[i] + (u ** 3 - 2 * u ** 2 + u) * h[i] * m[i] + (3 * u ** 2 - 2 * u ** 3) * v[i + 1] + (u ** 3 - u ** 2) * h[i] * m[i + 1])
    return out
T_ = [k[0] for k in KEYS]; P, Q = [[curve(T_, [k[j][i] for k in KEYS]) for i in range(3)] for j in (1, 2)]; L_ = curve(T_, [k[4 if PHONE else 3] for k in KEYS])
cd = bpy.data.cameras.new("c"); cam = link(bpy.data.objects.new("c", cd)); sc.camera = cam; cd.sensor_fit = "HORIZONTAL"; cd.clip_end = 2000; cd.clip_start = .05; cd.shift_x = 0 if PHONE else -.05; cam.rotation_mode = "QUATERNION"; last = None
for f in range(END):
    p, q = Vector([a[f] for a in P]), Vector([a[f] for a in Q]); g = (q - p).to_track_quat("-Z", "Y")
    if last and last.dot(g) < 0: g.negate()
    last = g; cam.location = p; cam.rotation_quaternion = g; cd.lens = L_[f]; cam.keyframe_insert("location", frame=f); cam.keyframe_insert("rotation_quaternion", frame=f); cd.keyframe_insert("lens", frame=f)
print("объектов", len(bpy.data.objects), flush=True)
D = os.path.join(ROOT, ".story-frames", "flight-" + A[1]); D += "" if ONLY is None else "-test"; os.makedirs(D, exist_ok=True)
for f in ONLY if ONLY is not None else range(END):
    q = os.path.join(D, f"{f:04d}.png")
    if ONLY is None and os.path.exists(q): continue
    sc.frame_set(f); sc.view_settings.exposure = .95 * soft(f, 538, 575); sc.render.filepath = q; bpy.ops.render.render(write_still=True)
