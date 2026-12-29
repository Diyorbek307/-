# Снимает товары в «студии»: blender -b --factory-startup -P tools/goods.py -- <размер> <качество> [имена]
# Модели: node tools/export3d.mjs. Готовые PNG: .story-frames/goods, потом node tools/goods.mjs
import bpy, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *
from scenes import SCENES
A = sys.argv[sys.argv.index("--") + 1:]
NAMES = A[2:] or [f[:-4] for f in sorted(os.listdir(GLB)) if f.endswith(".glb") and f != "one.glb"] + list(SCENES)
for name in NAMES:
    sc = start(int(A[0]), int(A[0]), int(A[1]), view="Standard"); sc.render.film_transparent = True
    if name.startswith("orgtehnika"): sc.view_settings.exposure = -.55  # белый принтер не должен сливаться с белой карточкой
    bg = sc.world.node_tree.nodes["Background"]; bg.inputs[0].default_value = (.8, .87, 1, 1); bg.inputs[1].default_value = .55
    build, high = SCENES.get(name, (None, .5)); objs = build() if build else load(name)[1]
    for o in objs:
        if o.type == "MESH" and any(s.material and s.material.name == "film" for s in o.material_slots): o.visible_shadow = False
    if name == "truck": cab(objs, next(o for o in objs if o.name.startswith("body")))  # этот снимок идёт в подвал сайта и в шаг «Доставка»
    lo, hi = bounds(objs); c = (lo + hi) / 2; R = (hi - lo).length / 2
    bpy.ops.mesh.primitive_plane_add(size=60); f = bpy.context.object; f.is_shadow_catcher = True
    m = bpy.data.materials.new("floor"); m.use_nodes = True; m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 1; f.data.materials.append(m)
    # большой мягкий свет слева сверху, узкая полоса сзади для кромок, слабая подсветка справа
    area(c + Vector((-1.6, -2.0, 4.0)) * R, c, R * 2.2, 165 * R * R, (1, .965, .91)); area(c + Vector((2.6, 2.4, 2.4)) * R, c, R * .7, 150 * R * R, (1, .9, .78), R * 3); area(c + Vector((3.4, -2.6, .9)) * R, c, R * 2.4, 60 * R * R, (.82, .9, 1))
    cam = link(bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))); sc.camera = cam; cam.data.angle = rad(24)
    d = Vector((.62, -1, high)).normalized(); cam.location = c + d * (R / math.sin(rad(12)) * (1.02 if name == "truck" else .92)); cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = os.path.join(ROOT, ".story-frames", "goods", name + ".png"); bpy.ops.render.render(write_still=True); print("ГОТОВО", name, flush=True)
