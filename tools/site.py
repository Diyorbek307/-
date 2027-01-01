# Новая история: стройплощадка днём, башенный кран, грузовик ENTERTRADE, готовое здание, офис внутри.
# blender -b --factory-startup -P tools/site.py -- <arrive|lift|grow|done|office> <pc|phone> <ширина> <качество> [номера кадров через запятую]
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from daylight import *

# ---------- пять сцен ----------
if OFFICE:
    office(); camera((-6.2, -3.3, 1.62), (2.2, 1.2, .98), 21, 28, (0, 0), (0, 0), 5.6, 5.5, (-.75, -.35, .25), (-.6, .5, .1)); sc.view_settings.exposure = .5
elif STAGE == "done":
    world(True); finished(); lorry(1.5, -9.2, pi, way=(32, 88)); camera((-22, -32, 3.4), (3, 16, 11), 27, 34, (-.08, 0), (0, 0), start=(-7, 1, 2.5))
else:
    world(False); yard(); CR = (22, 20, 0)
    if STAGE == "arrive":
        structure(2, 1, 0, 0); go, hk = crane(CR, 33, rad(199), reach=20, drop=17); go([(0, 216), (NF, 199)], [(0, 25), (NF, 20)], [(0, 12), (NF, 17)]); lorry(5, -5, 0, way=(-34, 104))
        camera((-13, -26.5, 2.2), (3.6, 6, 12.6), 22, 31, (-.04, 0), (0, 0), start=(-3, -3, 1.2))
    elif STAGE == "lift":
        structure(3, 2, 0, 3); go, hk = crane(CR, 33, rad(212), reach=24, drop=19); go([(0, 233.4), (30, 233.4), (NF, 212)], [(0, 31.2), (30, 31.2), (NF, 24)], [(0, 26.4), (NF - 14, 16.5), (NF, 16.3)])
        p, o = put("steny-i-kladka", (0, .25, -3.9), 0, 1.35); p.parent = hk; sling(hk, (1.05, .7), 2.35); lorry(5, -5, 0); camera((-9, -25, 3.0), (4.5, 6, 11.5), 23, 27, (-.05, 0), (0, 0), start=(4, 3.5, -.6), start_to=(0, 0, -3))
    else:
        structure(7, 5, 3, 8, 3); go, hk = crane(CR, 33, rad(196), reach=18, drop=5); go([(0, 228), (NF, 196)], [(0, 27), (NF, 18)], [(0, 17), (70, 5.2), (NF, 5)])
        p, o = put("uteplenie-i-gidroizolyaciya", (0, .25, -3.9), 0, 1.35); p.parent = hk; sling(hk, (1.05, .7), 2.35); lorry(4, -5, 0, cargo=False)
        camera((-34, -31, 21), (5, 20, 18.5), 27, 35, (-.05, 0), (0, 0), start=(12, -9, -9), start_to=(0, 0, -5))
print("объектов", len(bpy.data.objects), flush=True)
D = os.path.join(ROOT, ".story-frames", "site", STAGE + "-" + A[1]); os.makedirs(D, exist_ok=True)
for f in ONLY if ONLY is not None else range(NF):
    q = os.path.join(D, f"{f:03d}.png")
    if ONLY is None and os.path.exists(q): continue
    sc.frame_set(f); sc.render.filepath = q; bpy.ops.render.render(write_still=True)
