# Ролик для первого экрана: грузовик въезжает, тормозит, в кузов падают товары.
# blender -b --factory-startup -P tools/truck.py -- <pc|phone> <ширина> <качество> [кадры через запятую]
# Модель: node tools/export3d.mjs truck. Кадры: .story-frames/truck-<pc|phone>, потом node tools/truck.mjs
import bpy, sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *
A = sys.argv[sys.argv.index("--") + 1:]
PHONE = A[0] == "phone"; W = int(A[1]); FPS = 30; STOP = 2.1; DROP = 2.2; STEP = .36; FALL = .8; END = 6.5; NF = int(END * FPS)
sc = start(W, W * 2 // 3 if PHONE else W // 2, int(A[2]), "AgX - Medium High Contrast", "AgX")
sc.cycles.max_bounces = 8; sc.frame_start = 0; sc.frame_end = NF; sc.render.fps = FPS
sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = .45
WHEEL = .46
T0 = time.time(); root, objs = load("truck", .6); print("модель", time.time() - T0, flush=True); by = {o.name.split(".")[0]: o for o in objs}
body = by["body"]; wheels = [by["wheel%d" % i] for i in range(6)]; items = [by["item%d" % i] for i in range(8)]

cabx = cab(objs, body)
for m in bpy.data.materials:
    if m.name.startswith("lamp"): b = N(m).b; b.inputs["Emission Color"].default_value = (1, .9, .74, 1); b.inputs["Emission Strength"].default_value = 45
l = bpy.data.lights.new("in", "POINT"); l.energy = 14; l.color = (1, .8, .58); l.shadow_soft_size = .15; o = link(bpy.data.objects.new("in", l)); o.location = (cabx + .9, 0, 2.7); o.parent = body; o.matrix_parent_inverse = body.matrix_world.inverted()
brake = next((m for m in bpy.data.materials if m.name == "red"), None)
for y in (-.8, .8):  # свет фар на дороге
    l = bpy.data.lights.new("h", "SPOT"); l.energy = 900; l.color = (1, .86, .66); l.spot_size = rad(62); l.spot_blend = .9; l.shadow_soft_size = .06; o = link(bpy.data.objects.new("h", l)); o.location = (cabx + 2.3, y, 1.25); o.rotation_euler = Vector((1, y * .08, -.13)).to_track_quat("-Z", "Y").to_euler(); o.parent = body; o.matrix_parent_inverse = body.matrix_world.inverted()

# ---------- площадка вечером после дождя ----------
bpy.ops.mesh.primitive_plane_add(size=260); g = bpy.context.object; m = bpy.data.materials.new("road"); m.use_nodes = True; g.data.materials.append(m); s = N(m)
wet = s.rng(s.noise(.23, 5, .55), .47, .6, 0, 1); grit = s.noise(38, 9, .75); s.set("Base Color", s.mix(wet, s.mix(s.rng(grit, .3, .7, 0, 1), lin("#26282b"), lin("#4a4b4d")), lin("#141619")))
s.set("Roughness", s.mix(wet, s.mix(s.rng(s.noise(2.4), .3, .7, 0, 1), (.62,) * 3, (.8,) * 3), (.07,) * 3)); b = s.new("ShaderNodeBump", Strength=.9, Distance=.012); q = s.new("ShaderNodeMath", operation="MULTIPLY"); s.link(s.noise(55, 8, .8), q.inputs[0]); s.link(s.rng(wet, 0, 1, 1, .04), q.inputs[1]); s.link(q.outputs[0], b.inputs["Height"]); s.link(b.outputs[0], s.b.inputs["Normal"])
paintm = simple("#b9bab6", .7)
for i in range(-14, 12): cube((i * 5.2, -3.3, .004), (2.6, .14, .006), paintm, 0)
dark = simple("#3a3f46", .55, 0, .3); s = N(dark); wv = s.new("ShaderNodeTexWave", Scale=1.1); tc = s.new("ShaderNodeTexCoord"); s.link(tc.outputs["Object"], wv.inputs["Vector"]); bb = s.new("ShaderNodeBump", Strength=1, Distance=.08); s.link(wv.outputs[1], bb.inputs["Height"]); s.link(bb.outputs[0], s.b.inputs["Normal"])
glow = simple("#ffa552", .5, 5); cold = simple("#cfe0ff", .5, 7)
random.seed(4)
for i in range(14):  # склад вдалеке: ворота и лампы
    x = -112 + i * 12; cube((x, 34, 4), (11.9, 8, 8 + (i % 3) * .9), dark, 0)
    if i % 2 == 0: cube((x, 29.9, 2.2), (4.2, .1, 4), glow, 0)
    cube((x + 5, 29.7, 6.4), (.5, .3, .16), cold, 0); area((x + 5, 28.6, 6.6), (x + 5, 30.2, 0), .8, 260, (.8, .88, 1))
stack = [simple("#c4470f", .4), simple("#7d8288", .35, 0, 1), simple("#8c5b33", .3, 0, 1)]
for x, y, n in ((-9.5, 9.5, 5), (-3.5, 12, 6), (12.5, 9.5, 5), (17, 13, 6)):  # пачки труб
    for row in range(n):
        for i in range(n - row): bpy.ops.mesh.primitive_cylinder_add(radius=.42, depth=6.5, end_fill_type="NOTHING", location=(x + (i - (n - row) / 2) * .86, y, .42 + row * .74), rotation=(rad(90), 0, 0)); o = bpy.context.object; o.data.materials.append(stack[(row + i + int(x)) % 3]); q = o.modifiers.new("s", "SOLIDIFY"); q.thickness = .04; bpy.ops.object.shade_smooth()
wn = sc.world.node_tree; n, l = wn.nodes, wn.links; tc = n.new("ShaderNodeTexCoord"); sp = n.new("ShaderNodeSeparateXYZ"); l.new(tc.outputs["Generated"], sp.inputs[0]); ra = n.new("ShaderNodeValToRGB"); l.new(sp.outputs[2], ra.inputs[0]); e = ra.color_ramp.elements
e[0].position = 0; e[0].color = (.12, .046, .02, 1); e[1].position = .55; e[1].color = (.012, .016, .026, 1); x = e.new(.09); x.color = (.05, .026, .02, 1); x = e.new(.24); x.color = (.016, .016, .023, 1); l.new(ra.outputs[0], n["Background"].inputs[0]); n["Background"].inputs[1].default_value = 1.0
area((7, -9, 8.5), (.5, 0, 1), 5, 1700, (1, .95, .88), 3).visible_glossy = False; area((-3, -11, 5), (0, 0, 1.4), 16, 420, (.72, .82, 1), 2.6); area((-7, 7, 6), (0, 0, 1.6), 3, 1900, (1, .62, .32), 5).visible_glossy = False; area((1, 1, 9), (0, 0, 0), 9, 420, (.8, .88, 1), 3)

# ---------- движение по законам физики, шаг 1/300 секунды ----------
V0 = 9.5; BR = V0 / 1.75; T1 = STOP - 1.75; SUB = 10; dt = 1 / FPS / SUB
def speed(t): return V0 if t < T1 else max(0, V0 - BR * (t - T1))
sx = [0.0]
for i in range((NF + 2) * SUB): sx.append(sx[-1] + speed(i * dt) * dt)
total = sx[-1]; pitch = vp = heave = vh = roll = vr = 0; land = [DROP + i * STEP + FALL for i in range(8)]; hit = [False] * 8
z0 = [o.location.z if False else o.location.copy() for o in items]; rest = body.location.copy()
MASS = (1.0, .8, .7, .4, .3, .5, 1.0, .35)
for f in range(NF + 1):
    for j in range(SUB):
        t = f / FPS + j * dt; acc = -BR if T1 <= t < STOP else 0
        bump = .02 * math.sin(t * 31) * math.sin(t * 17.3) * speed(t) / V0
        vp += (-(9.2 ** 2) * pitch - 2 * .22 * 9.2 * vp + acc * .36) * dt; pitch += vp * dt
        vh += (-(11 ** 2) * (heave - bump) - 2 * .2 * 11 * vh) * dt; heave += vh * dt
        vr += (-(10 ** 2) * roll - 2 * .22 * 10 * vr) * dt; roll += vr * dt
        for i in range(8):
            if not hit[i] and t >= land[i]: hit[i] = True; vh -= .42 * MASS[i]; vp += items[i].location.x * -.035 * MASS[i]; vr += .16 * MASS[i] * (1 if items[i].location.y > 0 else -1)
    t = f / FPS; x = sx[f * SUB] - total
    root.location.x = x; root.keyframe_insert("location", index=0, frame=f)
    body.location = rest; body.rotation_mode = "XYZ"
    # модель внутри повёрнута из осей браузера (y вверх): x вперёд, y вверх, z к нам
    body.location.z = rest.z + heave; body.rotation_euler = (roll, -pitch, 0) if body.parent == root else body.rotation_euler
    body.keyframe_insert("location", frame=f); body.keyframe_insert("rotation_euler", frame=f)
    for w in wheels: w.rotation_mode = "XYZ"; w.rotation_euler.y = x / WHEEL; w.keyframe_insert("rotation_euler", frame=f)
    for i, o in enumerate(items):
        u = t - (land[i] - FALL); h = 0
        if u < FALL: h = 7.5 * (1 - (max(0, u) / FALL) ** 2)
        elif u < FALL + .2: k = (u - FALL) / .2; h = .1 * 4 * k * (1 - k)
        o.location = z0[i]; o.location.z = z0[i].z + h; o.rotation_mode = "XYZ"; o.rotation_euler.z = .5 * (1 - min(1, max(0, u) / FALL)); o.keyframe_insert("location", frame=f); o.keyframe_insert("rotation_euler", frame=f)
        for c in [o, *o.children_recursive]: c.hide_render = u < 0; c.keyframe_insert("hide_render", frame=f)
for ac in bpy.data.actions:
    for fc in ac.fcurves:
        for kp in fc.keyframe_points: kp.interpolation = "LINEAR"
if brake: b = N(brake).b.inputs["Emission Strength"]; b.default_value = 1.2

# ---------- камера ----------
cd = bpy.data.cameras.new("c"); cam = link(bpy.data.objects.new("c", cd)); sc.camera = cam
tg = Vector((.55, 0, 1.45)); an, pt, ds = (.62, .13, 15.5 if PHONE else 18.2)
cd.sensor_fit = "HORIZONTAL"; cd.angle = rad(34 if PHONE else 50)
if not PHONE: cd.shift_x = -.2; cd.shift_y = .035
else: cd.shift_y = .02
cd.dof.use_dof = True; cd.dof.aperture_fstop = .9
for f in range(0, NF + 1, 15):
    k = f / NF; k = k * k * (3 - 2 * k); a = an + .07 * (1 - k); d = ds + 1.1 * (1 - k)
    cam.location = tg + Vector((math.sin(a) * math.cos(pt), -math.cos(a) * math.cos(pt), math.sin(pt))) * d; cam.rotation_euler = (tg - cam.location).to_track_quat("-Z", "Y").to_euler(); cd.dof.focus_distance = d - 1.2
    cam.keyframe_insert("location", frame=f); cam.keyframe_insert("rotation_euler", frame=f); cd.dof.keyframe_insert("focus_distance", frame=f)
print("сборка", time.time() - T0, "body parent", body.parent, body.rotation_euler[:], rest[:], "cab", cabx, "items", [tuple(round(v, 2) for v in q) for q in z0][:3], flush=True)
out = os.path.join(ROOT, ".story-frames", "truck-" + A[0]); os.makedirs(out, exist_ok=True)
for f in ([int(x) for x in A[3].split(",")] if len(A) > 3 else range(NF + 1)):
    p = os.path.join(out, "%04d.png" % f)
    if len(A) <= 3 and os.path.exists(p): continue
    sc.frame_set(f); sc.render.filepath = p; bpy.ops.render.render(write_still=True); print("КАДР", f, flush=True)
