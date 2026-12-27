import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { M, at, bake, block, box, cyl, group, mat, mesh, once, paint, rot, tube, warm } from "./kit.ts";
import { canvas, rnd, rough, wood, wool } from "./textures.ts";
import { addLights, goods, loadModels, truck } from "./models.ts";
import { DECK, WHEEL } from "./truck.ts";

// История «от заявки до здания». Всё положение предметов зависит только от t (0..7, целая часть: номер сцены),
// поэтому при прокрутке вверх она идёт назад, а при остановке стоит.

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const range = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const smooth = (v: number) => v * v * (3 - 2 * v);
const sr = (t: number, a: number, b: number) => smooth(range(t, a, b));
const easeOut = (v: number) => 1 - (1 - v) ** 3;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** Ключевые кадры [t, ...числа] с плавным переходом */
const keys = (t: number, list: number[][]) => {
  let i = 1;
  while (i < list.length - 1 && t > list[i][0]) i++;
  const a = list[i - 1], b = list[i], k = sr(t, a[0], b[0]);
  return a.slice(1).map((v, j) => lerp(v, b[j + 1], k));
};

const T = {
  gas: once(() => mat("#ffffff", 0.95, 0, { ...rough("#dcdcd8", 700, 1.8, 0.14), bumpScale: 2 })),
  concrete: once(() => mat("#ffffff", 0.9, 0, { ...rough("#a9acae", 900, 1.6, 0.18), bumpScale: 1.5 })),
  wool: once(() => mat("#ffffff", 1, 0, { map: wool("#d9ac4a") })),
  plaster: once(() => mat("#f3f1ec", 0.95)),
  facade: once(() => paint("#f1f2f2", { roughness: 0.5, clearcoat: 0.3 })),
  oak: once(() => mat("#ffffff", 0.5, 0, { map: wood("#b98552", 2) })),
  orange: once(() => paint("#e9601a", { roughness: 0.45, clearcoat: 0.4 })),
  crane: once(() => mat("#ff5a00", 0.5)),
  glass: once(() => new THREE.MeshPhysicalMaterial({ color: "#5d7284", roughness: 0.05, metalness: 0.2, clearcoat: 1, transparent: true, opacity: 0.42, depthWrite: false })),
  asphalt: once(() => mat("#ffffff", 0.96, 0, { ...rough("#3b3e42", 900, 1.2, 0.3), bumpScale: 1 })),
};

// --- Контур здания: прямоугольник 12 × 7.5 с радиусом 2.4
const A = 3.6, B = 1.35, R = 2.4, Q = (Math.PI / 2) * R, SEG = [2 * A, Q, 2 * B, Q, 2 * A, Q, 2 * B, Q];
const LEN = SEG.reduce((a, b) => a + b);
const C = [[-A, B], [A, B], [A, -B], [-A, -B]];
const FULL0 = 2 * A + Q + 2 * B + Q, FULL1 = LEN - Q; // задняя и левая стены в полную высоту
/** Точка контура: x, z и угол, off наружу */
function along(s: number, off = 0) {
  s = ((s % LEN) + LEN) % LEN;
  let i = 0;
  while (s > SEG[i] && i < 7) s -= SEG[i++];
  const k = i >> 1, turn = i % 2, a = (k * Math.PI) / 2 + (turn ? s / R : 0), c = C[turn ? (k + 1) % 4 : k], r = R + off, d = turn ? 0 : s;
  return { x: c[0] + r * Math.sin(a) + d * Math.cos(a), z: c[1] + r * Math.cos(a) - d * Math.sin(a), a };
}
/** Лента вдоль контура */
function strip(s0: number, s1: number, y0: number, y1: number, off: number, th: number, m: THREE.Material) {
  const n = Math.max(1, Math.ceil((s1 - s0) / 0.3)), p: number[] = [], uv: number[] = [], ix: number[] = [];
  const corners = [[off, y0], [off, y1], [off - th, y1], [off - th, y0]];
  corners.forEach((c, e) => {
    const d = corners[(e + 1) % 4], o = p.length / 3;
    for (let i = 0; i <= n; i++) { const s = s0 + ((s1 - s0) * i) / n; for (const [f, y] of [c, d]) { const q = along(s, f); p.push(q.x, y, q.z); uv.push(s * 0.6, (y + f) * 0.6); } }
    for (let i = 0; i < n; i++) { const j = o + i * 2; ix.push(j, j + 2, j + 1, j + 1, j + 2, j + 3); }
  });
  for (const [s, flip] of [[s0, 0], [s1, 1]]) { const o = p.length / 3; for (const [f, y] of corners) { const q = along(s, f); p.push(q.x, y, q.z); uv.push(f, y); } ix.push(...(flip ? [o, o + 2, o + 1, o, o + 3, o + 2] : [o, o + 1, o + 2, o, o + 2, o + 3])); }
  const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(p, 3)).setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)).setIndex(ix);
  g.computeVertexNormals();
  return mesh(g, m);
}
const plate = (off: number, h: number, m: THREE.Material, y: number) => {
  const s = new THREE.Shape(Array.from({ length: 96 }, (_, i) => { const q = along((i / 96) * LEN, off); return new THREE.Vector2(q.x, -q.z); }));
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.25, uv.getY(i) * 0.25);
  return at(rot(mesh(g, m), -Math.PI / 2), 0, y, 0);
};

const Y0 = 0.6, FH = 3, floorY = (f: number) => Y0 + f * FH;
const wallRun = (s0: number, s1: number, y: number, off: number, r: number, m: THREE.Material) => tube(Array.from({ length: 40 }, (_, i) => { const q = along(s0 + ((s1 - s0) * i) / 39, off); return [q.x, y, q.z]; }), r, m, 90);

function crane() {
  const mast = group(), top = group();
  let g = mast;
  const bar = (x: number, y: number, z: number, x2: number, y2: number, z2: number, r = 0.035) => { const a = new THREE.Vector3(x, y, z), d = new THREE.Vector3(x2, y2, z2).sub(a), c = mesh(new THREE.CylinderGeometry(r, r, d.length(), 6), T.crane()); c.position.copy(a).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(c); };
  const H = 15, u = 0.38;
  for (const [a, b] of [[-u, -u], [u, -u], [u, u], [-u, u]]) bar(a, 0, b, a, H, b, 0.05);
  for (let y = 0; y < H; y++) { const s = y % 2 ? 1 : -1; bar(-u * s, y, u, u * s, y + 1, u); bar(-u * s, y, -u, u * s, y + 1, -u); bar(u, y, -u * s, u, y + 1, u * s); bar(-u, y, -u * s, -u, y + 1, u * s); }
  g = top;
  for (const z of [-u, u]) bar(-4, H, z, 13, H, z, 0.045);
  bar(-3, H + 0.9, 0, 12.6, H + 0.6, 0, 0.045);
  for (let x = -3; x < 12.5; x += 0.8) for (const z of [-u, u]) { bar(x, H, z, x + 0.4, H + 0.8, 0, 0.025); bar(x + 0.4, H + 0.8, 0, x + 0.8, H, z, 0.025); }
  bar(0, H, 0, 0, H + 2.6, 0, 0.09); bar(0, H + 2.6, 0, 9, H + 0.7, 0, 0.02); bar(0, H + 2.6, 0, -3.6, H, 0, 0.02);
  g.add(box(1.3, 1.1, 1.2, T.concrete(), -3.6, H - 0.5, 0, 0.1), box(1, 1.2, 0.95, M.white, 0.2, H - 0.7, 0.85, 0.2), box(0.06, 0.7, 0.7, M.dark, 0.72, H - 0.6, 0.85, 0.02));
  mast.add(box(2.4, 0.5, 2.4, T.concrete(), 0, 0.25, 0, 0.1));
  bake(mast); bake(top);
  return { g: group(mast, top), top };
}


/** Много мелких деталей одним предметом: появляются по очереди и прилетают на место со стороны from */
function flow(pieces: THREE.Mesh[], from: (i: number) => number[], spread = 0.12) {
  const ends: number[] = [], starts: number[] = [];
  let total = 0;
  const parts = pieces.map((o, i) => {
    o.updateMatrix();
    const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry).applyMatrix4(o.matrix), n = g.attributes.position.count, start = (i / pieces.length) * (1 - spread), f = from(i);
    g.setAttribute("aStart", new THREE.Float32BufferAttribute(new Float32Array(n).fill(start), 1));
    g.setAttribute("aFrom", new THREE.Float32BufferAttribute(Float32Array.from({ length: n * 3 }, (_, j) => f[j % 3]), 3));
    starts.push(start); ends.push((total += n));
    return g;
  });
  const uK = { value: 0 }, m = (pieces[0].material as THREE.Material).clone();
  m.onBeforeCompile = (s) => {
    s.uniforms.uK = uK;
    s.vertexShader = "uniform float uK; attribute float aStart; attribute vec3 aFrom;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      float fe = 1.0 - clamp((uK - aStart) / ${spread.toFixed(3)}, 0.0, 1.0); transformed += aFrom * fe * fe * fe;`);
  };
  m.customProgramCacheKey = () => "flow" + spread;
  const o = mesh(mergeGeometries(parts), m);
  o.frustumCulled = false;
  return { mesh: o, set: (k: number) => { uK.value = k; let i = 0; while (i < starts.length && starts[i] < k) i++; o.visible = i > 0; o.geometry.setDrawRange(0, i ? ends[i - 1] : 0); } };
}
/** Труба, которая бежит вдоль стены */
const runner = (o: THREE.Mesh) => { const n = o.geometry.index!.count; return (k: number) => { o.visible = k > 0; o.geometry.setDrawRange(0, Math.floor((n * k) / 60) * 60); }; };

type Pause = () => Promise<unknown>;

/** Здание. set(t) ставит его в состояние для момента истории */
async function building(pause: Pause) {
  const g = group(), acts: ((t: number) => void)[] = [];
  const base = bake(group(plate(0.7, 0.35, T.concrete(), 0), plate(0.15, 0.26, T.concrete(), 0.34)));
  g.add(base);
  acts.push((t) => { const k = easeOut(range(t, 2.98, 3.14)); base.visible = k > 0; base.position.y = -0.75 * (1 - k); });

  // Кладка: 3.1–3.92, этаж за этажом
  const M0 = 3.1, M1 = 3.92, phase = (t: number) => range(t, M0, M1) * 3;
  const N = 42, step = LEN / N, H = 0.386, rows: { x: number; y: number; z: number; a: number; start: number }[] = [];
  for (let f = 0; f < 3; f++) {
    const list = [];
    for (let r = 0; r < 7; r++) for (let i = 0; i < N; i++) {
      const s = (i + (r % 2) * 0.5) * step + step / 2;
      if (r > 1 && !(s > FULL0 && s < FULL1)) continue;
      list.push({ ...along(s, -0.15), y: floorY(f) + H * (r + 0.5) });
    }
    list.forEach((b, i) => rows.push({ ...b, start: f + 0.1 + (0.6 * i) / list.length }));
  }
  const bricks = new THREE.InstancedMesh(block(step - 0.012, H - 0.012, 0.3, T.gas(), 0, 0, 0, 0.012, 0.8).geometry, T.gas(), rows.length), m = new THREE.Matrix4(), color = new THREE.Color();
  rows.forEach((_, i) => bricks.setColorAt(i, color.setScalar(rnd(0.9, 1))));
  bricks.castShadow = bricks.receiveShadow = true;
  bricks.frustumCulled = false;
  g.add(bricks);
  let laid = -1;
  acts.push((t) => {
    const p = phase(t);
    if (p === laid) return;
    laid = p;
    let n = 0;
    for (const b of rows) { if (b.start >= p && p < 3) break; const e = p >= 3 ? 0 : (1 - range(p, b.start, b.start + 0.13)) ** 2; bricks.setMatrixAt(n++, m.makeRotationY(b.a + e * 0.8).setPosition(b.x, b.y + e * 3.2, b.z)); }
    bricks.count = n;
    bricks.visible = n > 0;
    bricks.instanceMatrix.needsUpdate = true;
  });
  for (let f = 0; f < 3; f++) {
    const cols = at(bake(group(...[-3.7, 0, 3.7].flatMap((x) => [-1.4, 1.7].map((z) => cyl(0.17, FH - 0.27, T.concrete(), x, (FH - 0.27) / 2, z))))), 0, floorY(f), 0);
    const slab = group(plate(0.1, 0.24, T.concrete(), floorY(f + 1) - 0.27));
    g.add(cols, slab);
    acts.push((t) => { const p = phase(t) - f, a = easeOut(range(p, 0, 0.25)), b = range(p, 0.72, 1); cols.visible = a > 0; cols.scale.y = Math.max(0.001, a); slab.visible = b > 0; slab.position.y = 5 * (1 - easeOut(b)); });
  }
  await pause();

  // Инженерные системы: 4.05–4.85
  const A0 = FULL0 + 0.1, A1 = FULL1 - 0.1, woolP: THREE.Mesh[] = [], studs: THREE.Mesh[] = [], wires: THREE.Mesh[] = [], plaster: THREE.Mesh[] = [];
  const risers = group(), ducts = group();
  for (let f = 0; f < 3; f++) {
    const y = floorY(f);
    for (let s = A0; s < A1; s += 1.16) {
      const e = Math.min(s + 1.11, A1);
      studs.push(strip(s, s + 0.05, y, y + 2.7, -0.3, 0.16, M.steel));
      if (e - s > 0.3) woolP.push(strip(s + 0.05, e, y + 0.05, y + 2.62, -0.3, 0.12, T.wool()));
      plaster.push(strip(s, Math.min(s + 1.16, A1), y, y + 2.72, -0.95, 0.05, T.plaster()));
    }
    const lines = [wallRun(A0, A1, y + 0.42, -0.62, 0.085, T.orange()), wallRun(A0, A1, y + 0.72, -0.58, 0.05, M.white), wallRun(A0, A1, y + 0.88, -0.58, 0.05, M.white), ...[0, 1, 2, 3].map((i) => wallRun(A0, A1, y + 2.48 + (i % 2) * 0.03, -0.62 - i * 0.055, 0.022, i === 2 ? T.orange() : M.plastic))];
    lines.forEach((o, i) => { const set = runner(o); o.frustumCulled = false; g.add(o); acts.push((t) => set(t > 5.5 ? 0 : range(t, 4.22 + f * 0.05 + i * 0.03, 4.56 + f * 0.05 + i * 0.03))); });
    for (const s of [A0 + 1.4, A0 + 4.4, A0 + 7.2, A0 + 10]) { const q = along(s, -0.5), w = along(s, -0.44); wires.push(cyl(0.018, 1.45, M.white, q.x, y + 1.7, q.z), at(rot(box(0.24, 0.24, 0.07, M.white, 0, 0, 0, 0.03), 0, q.a), w.x, y + 1, w.z)); }
    for (const [s, r, mt] of [[A0 + 2.9, 0.11, T.orange()], [A0 + 3.25, 0.06, M.white], [A0 + 3.45, 0.06, M.steel]] as const) { const q = along(s, -0.68); risers.add(cyl(r, 2.72, mt, q.x, y + 1.36, q.z)); }
    ducts.add(rot(cyl(0.21, 9.2, M.steel, 0, y + 2.38, 0.5), 0, 0, Math.PI / 2), ...[-3, -1, 1, 3].map((x) => rot(cyl(0.225, 0.05, M.alu, x, y + 2.38, 0.5), 0, 0, Math.PI / 2)));
    await pause();
  }
  bake(risers); bake(ducts);
  g.add(risers, ducts);
  acts.push((t) => { const a = sr(t, 4.12, 4.4), b = sr(t, 4.5, 4.78); risers.visible = a > 0 && t < 5.5; risers.scale.y = Math.max(0.001, a); ducts.visible = b > 0; ducts.scale.x = Math.max(0.001, b); ducts.position.x = -4.6 * (1 - b); });
  const add = (f: ReturnType<typeof flow>, a: number, b: number) => { g.add(f.mesh); acts.push((t) => f.set(range(t, a, b))); return f.mesh; };
  add(flow(studs, () => [0, 0.8, 0]), 4.0, 4.3);
  add(flow(woolP, () => [0.6, 0.4, 2.2]), 4.08, 4.6);
  add(flow(wires, () => [0, 0.9, 0]), 4.55, 4.85);
  await pause();

  // Отделка и оргтехника: 5.0–5.6
  add(flow(plaster, () => [0.4, 0, 2]), 5.0, 5.4);
  const lampMat = new THREE.MeshStandardMaterial({ color: "#fff", emissive: "#ffd9a0", emissiveIntensity: 1 }), lamps = group();
  for (let f = 0; f < 3; f++) {
    const y = floorY(f), oak = plate(-0.36, 0.02, T.oak(), y);
    g.add(oak);
    acts.push((t) => { const k = easeOut(range(t, 5.02 + f * 0.05, 5.22 + f * 0.05)); oak.visible = k > 0; oak.position.y = y + 0.6 * (1 - k); });
    for (const x of [-3, 0, 3]) lamps.add(rot(mesh(new THREE.TorusGeometry(0.48, 0.04, 10, 40), lampMat, x, y + 2.05, 1.5), Math.PI / 2), cyl(0.01, 0.6, M.dark, x, y + 2.4, 1.5));
  }
  bake(lamps); g.add(lamps);
  acts.push((t) => { const k = range(t, 5.3, 5.45); lamps.visible = k > 0; lamps.position.y = 0.5 * (1 - easeOut(k)); lampMat.emissiveIntensity = lerp(1, 4, sr(t, 5.95, 6.3)); });
  await pause();
  const tech = goods["orgtehnika-i-kompyutery"](); tech.scale.setScalar(0.62);
  const desk = bake(group(box(1.9, 0.06, 0.95, T.oak(), 0, 0.74, 0, 0.03), ...[-0.8, 0.8].flatMap((u) => [-0.36, 0.36].map((w) => cyl(0.025, 0.72, M.dark, u, 0.36, w))), at(tech, -0.12, 0.77, 0),
    box(0.52, 0.1, 0.5, M.accent, 0.35, 0.48, -0.95, 0.05), at(rot(box(0.5, 0.56, 0.08, M.accent, 0, 0, 0, 0.04), 0.12), 0.35, 0.86, -1.21), cyl(0.03, 0.4, M.steel, 0.35, 0.25, -0.95), cyl(0.26, 0.04, M.dark, 0.35, 0.04, -0.95)));
  const sets: THREE.InstancedMesh[] = [];
  desk.updateMatrixWorld(true);
  desk.traverse((o) => { if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh)) { const i = new THREE.InstancedMesh(o.geometry.clone().applyMatrix4(o.matrixWorld), o.material, 9); i.castShadow = i.receiveShadow = true; i.frustumCulled = false; sets.push(i); g.add(i); } });
  acts.push((t) => {
    let n = 0;
    for (let i = 0; i < 9; i++) { const k = range(t, 5.15 + i * 0.035, 5.33 + i * 0.035); if (k > 0) { m.makeTranslation([-3.2, -0.4, 2.4][i % 3], floorY(Math.floor(i / 3)) + 0.03 + 1.6 * (1 - easeOut(k)), 1); for (const s of sets) s.setMatrixAt(n, m); n++; } }
    for (const s of sets) { s.count = n; s.visible = n > 0; s.instanceMatrix.needsUpdate = true; }
  });
  await pause();

  // Фасад закрывается слева направо: 5.45–6.0, потом окна загораются по одному
  const bays = 24, w = LEN / bays, panels: THREE.Mesh[] = [], glass: THREE.Mesh[] = [], fins: THREE.Mesh[] = [], glow: THREE.Mesh[] = [], out: number[][] = [], finOut: number[][] = [];
  const far = (s: number) => { const q = along(s); return [Math.sin(q.a) * 2.6, 0.5, Math.cos(q.a) * 2.6]; };
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  for (let j = 0; j < bays; j++) for (let f = 2; f >= 0; f--) {
    const s = ((j - 5 + bays) % bays) * w, y = floorY(f), q = along(s, 0.24);
    panels.push(strip(s + 0.012, s + w - 0.012, y - 0.42, y + 0.74, 0.34, 0.14, T.facade())); glass.push(strip(s, s + w, y + 0.74, y + 2.58, 0.22, 0.03, T.glass())); fins.push(at(rot(box(0.07, 1.86, 0.2, M.dark, 0, 0, 0, 0.02), 0, q.a), q.x, y + 1.66, q.z));
    out.push(far(s + w / 2)); finOut.push(far(s));
    const light = strip(s, s + w, y + 0.74, y + 2.6, 0.02, 0.01, glowMat), v = 0.16 + 0.42 * rnd(), c = new THREE.Color("#ffb061").multiplyScalar(v), n = light.geometry.attributes.position.count;
    light.geometry.setAttribute("color", new THREE.Float32BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3));
    if (rnd() < 0.82) glow.splice(Math.floor(rnd(0, glow.length)), 0, light);
  }
  const F0 = 5.45, F1 = 6.0;
  add(flow(panels, (i) => out[i]), F0, F1);
  const glazing = add(flow(glass, (i) => out[i]), F0 + 0.02, F1), lights = add(flow(glow, () => [0, 0, 0], 0.01), 6.14, 6.6);
  glazing.castShadow = lights.castShadow = lights.receiveShadow = false;
  glazing.renderOrder = 1; lights.renderOrder = 2;
  add(flow(fins, (i) => finOut[i]), F0 + 0.02, F1);
  const roof = bake(group(strip(0, LEN, floorY(3) - 0.42, floorY(3) + 0.55, 0.34, 0.16, T.facade()), strip(2 * A - 1, 2 * A + Q + 0.6, Y0 + 2.36, Y0 + 2.52, 1.5, 1.3, M.accent), box(2.2, 0.8, 1.4, M.light, -1.5, floorY(3) + 0.4, -0.8, 0.12)));
  g.add(roof);
  acts.push((t) => { const k = easeOut(range(t, 5.82, 6.04)); roof.visible = k > 0; roof.position.y = 5 * (1 - k); (glazing.material as THREE.Material).opacity = lerp(0.42, 0.12, sr(t, 5.95, 6.25)); });
  return { g, set: (t: number) => acts.forEach((f) => f(t)) };
}

export type StoryText = { sheet: string; rows: string[] };
const UNITS = ["m³", "m", "m", "m²", ""].map((u) => u.replace("m", "м"));
const curve = (x: number, y: number) => 0.05 * x * x + 0.03 * Math.max(0, -y) ** 2;
function curved(w: number, h: number, cy: number, m: THREE.Material) {
  const g = new THREE.PlaneGeometry(w, h, 24, h > 1 ? 24 : 4), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, curve(p.getX(i), p.getY(i) + cy) - curve(0, cy));
  g.computeVertexNormals();
  return mesh(g, m);
}
const PAPER = "#f8f7f3", px = 341.33;
const rowY = (i: number) => 2 - (396 + i * 178) / px;
function sheet(text: StoryText, font: string) {
  const page = curved(3, 4, 0, mat("#ffffff", 0.8, 0, { side: THREE.DoubleSide, map: canvas(1024, 1366, (c) => {
    c.fillStyle = PAPER; c.fillRect(0, 0, 1024, 1366); c.fillStyle = "#1b1e22"; c.font = `800 128px ${font}`; c.fillText(text.sheet, 84, 200, 850); c.fillStyle = "#ff5a00"; c.fillRect(84, 246, 130, 14);
    c.fillStyle = "#d9dcdf"; for (let i = 0; i < 5; i++) c.fillRect(84, 468 + i * 178, 856, 4);
  }) }));
  const rows = text.rows.map((name, i) => curved(2.6, 0.4, rowY(i), mat("#ffffff", 0.8, 0, { side: THREE.DoubleSide, transparent: true, map: canvas(1024, 158, (c) => {
    c.fillStyle = PAPER; c.fillRect(0, 0, 1024, 158); c.fillStyle = "#ff5a00"; c.beginPath(); c.arc(62, 79, 30, 0, 7); c.fill();
    c.strokeStyle = "#fff"; c.lineWidth = 9; c.beginPath(); c.moveTo(48, 79); c.lineTo(58, 90); c.lineTo(77, 67); c.stroke();
    c.fillStyle = "#1b1e22"; c.font = `800 92px ${font}`; c.fillText(name, 130, 111, 700); c.fillStyle = "#8b929b"; c.fillText(UNITS[i], 870, 111);
  }) })));
  return { page, rows };
}

// Место загрузки грузовика далеко слева, стройка в нуле: дорога между ними настоящая
const START = -46, SITE = 5.2, ROAD = 10.2, LANE = 8.8, UP = 5;
// Порядок товаров как в кузове: стены, трубы, кабель, утеплитель, инструмент, отделка, смеси, оргтехника
const FLOAT = {
  wide: [[-0.75, -1.5, 0.6], [1.85, -1.75, 1], [-0.75, 1.25, -0.6], [4.3, 1.2, -0.9], [2.95, 0.15, -1.6], [0.55, -0.15, -1.5], [1.75, 1.15, -1.2], [4.35, -1.25, 0.3]],
  tall: [[-1.3, 1.5, 0], [-1.3, -0.35, 0.6], [1.35, 1.6, 0], [1.35, -0.3, 0.4], [-1.25, -3.5, 0.8], [1.35, -1.95, 0.6], [-1.3, -2.0, 0.6], [1.3, -3.55, 0.8]],
};
const ROW_ITEM = [0, 2, 1, 3, 7]; // строка заявки → товар
const GROUND = [-6.4, 0.2, 2.2, 4.2, 8.0, 6.1, -4.3, -1.9]; // где товар стоит на площадке (x)
const USED = [3.86, 4.3, 4.45, 4.15, 5.5, 5.12, 3.9, 5.3]; // когда он уходит в здание

// t, поворот, наклон, расстояние, куда смотрит камера (x от грузовика, y, z)
const SHOTS = {
  wide: [[0, 0, 0.02, 10.6, -1.8, 5.05, 8.8], [0.95, 0, 0.02, 9.8, -1.75, 5.05, 8.8], [1.3, 0, 0.05, 14, 0.1, 4.9, 8.8], [1.78, 0.06, 0.05, 13.6, 0.1, 4.85, 8.8], [2.12, 0.5, 0.2, 21, -2.5, 2.7, 8.8], [2.4, 0.55, 0.16, 18.5, -2, 1.9, 8.8], [2.72, 0.6, 0.14, 18, -1.8, 1.9, 8.8], [3.14, 0.42, 0.2, 39, -3.8, 4.4, 1], [3.9, 0.5, 0.16, 37, -3.8, 4.9, 0.5], [4.2, 0.34, 0.1, 28.5, -4.1, 4.9, 0], [4.9, 0.28, 0.1, 27.8, -4.1, 4.9, 0], [5.25, 0.4, 0.12, 28.5, -4.1, 4.9, 0], [5.75, 0.46, 0.12, 28.5, -4.1, 4.9, 0], [6.35, 0.62, 0.13, 33.5, -4.9, 5.4, 0], [6.8, 0.66, 0.13, 35, -5.1, 5.5, 0]],
  tall: [[0, 0, 0.02, 18.6, 0, 5.75, 8.8], [0.95, 0, 0.02, 17.6, 0, 5.75, 8.8], [1.3, 0, 0.05, 27, 0, 5.2, 8.8], [1.78, 0.05, 0.05, 26.6, 0, 5.2, 8.8], [2.12, 0.5, 0.2, 52, -0.3, 4, 8.8], [2.4, 0.55, 0.16, 47, -0.3, 3.4, 8.8], [2.72, 0.6, 0.14, 46, -0.3, 3.4, 8.8], [3.14, 0.42, 0.18, 76, 0.4, 7, 1], [3.9, 0.48, 0.16, 73, 0.4, 7, 1], [4.2, 0.34, 0.1, 62, 0, 7, 0], [4.9, 0.28, 0.1, 61, 0, 7, 0], [5.25, 0.4, 0.12, 62, 0, 7, 0], [5.75, 0.46, 0.12, 62, 0, 7, 0], [6.35, 0.62, 0.13, 63, 0, 6.6, 0], [6.8, 0.64, 0.13, 65, 0, 6.6, 0]],
};
const NIGHT = new THREE.Color("#12161d"), DARK = new THREE.Color("#15181c"), DAY = new THREE.Color("#e4e6e7");

/** Собирает сцену. render(t) рисует момент истории и возвращает цвет фона */
export async function createStory(holder: HTMLElement, text: StoryText, font: string, light = false) {
  const pause: Pause = () => new Promise((r) => setTimeout(r));
  await loadModels();
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.domElement.style.display = "block";
  holder.append(renderer.domElement);
  const scene = new THREE.Scene(), bg = new THREE.Color(DARK), fog = new THREE.Fog(DARK, 20, 84), pmrem = new THREE.PMREMGenerator(renderer);
  scene.background = bg; scene.fog = fog;
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  await pause();
  addLights(scene, light ? 1024 : 2048);
  const [key, rim] = scene.children as THREE.DirectionalLight[], keyColor = key.color.clone(), moon = new THREE.Color("#8fb0e6"), flame = new THREE.Color("#ff7a30"), soft = rim.color.clone(), night = new THREE.Color("#6f8fd0");
  Object.assign(key.shadow.camera, { left: -17, right: 17, top: 19, bottom: -14, far: 70 });
  const yard = new THREE.PointLight("#ffb066", 0, 20);
  yard.position.set(0, 3, 8);
  scene.add(key.target, rim.target, yard);

  // Земля, дорога и дальний город проявляются из темноты
  const veil: { m: THREE.Material; city: boolean }[] = [], hazy = (m: THREE.Material, city = false) => { m.transparent = true; veil.push({ m, city }); return m; };
  const groundMat = hazy(mat("#d5d7d8", 1)) as THREE.MeshStandardMaterial, groundDay = groundMat.color.clone(), groundNight = new THREE.Color("#2a2f36");
  const world = group(), ground = rot(mesh(new THREE.CircleGeometry(220, 64), groundMat), -Math.PI / 2), road = rot(mesh(new THREE.PlaneGeometry(400, 6.4), hazy(T.asphalt().clone())), -Math.PI / 2);
  (road.geometry.attributes.uv.array as Float32Array).forEach((v, i, a) => { a[i] = v * (i % 2 ? 3 : 187); });
  ground.castShadow = road.castShadow = false;
  const line = hazy(M.white.clone()), curb = hazy(T.concrete().clone()), rail = hazy(M.light.clone(), true);
  for (let i = -34; i < 20; i++) world.add(box(1.8, 0.01, 0.14, line, i * 4 + 1, 0.025, ROAD + 0.2, 0.003));
  for (const s of [-1, 1]) world.add(box(400, 0.16, 0.3, curb, 0, 0.06, ROAD + s * 3.3, 0.05));
  for (let x = -110; x < -16; x += 3) world.add(cyl(0.07, 0.9, rail, x, 0.45, ROAD - 4.2, 0.07, 10), box(3, 0.24, 0.07, rail, x + 1.5, 0.78, ROAD - 4.12, 0.03));
  bake(world);
  world.add(ground, at(road, 0, 0.012, ROAD));
  const near = hazy(mat("#aeb5ba", 1), true), back = hazy(mat("#c3c8cc", 1), true), city = group();
  for (let i = 0; i < 52; i++) { const far = i % 2, h = far ? rnd(6, 13) : rnd(2.5, 5); city.add(box(rnd(2.4, 4.6), h, 4, far ? back : near, -150 + i * 3.1 + rnd(-0.8, 0.8), h / 2 - 0.2, far ? -46 : -26, 0.12)); }
  bake(city);
  scene.add(world, city);
  await pause();

  const { page, rows } = sheet(text, font);
  scene.add(page, ...rows);
  const { root, body, wheels, items } = await truck(pause);
  scene.add(root);
  const cargo = items.map((wrap) => {
    // Подставки остаются в кузове, сам товар летает отдельно
    const [item, ...boxes] = wrap.children, load = item.scale.x, y = DECK + item.position.y, stand = group(...boxes);
    body.add(at(stand, wrap.position.x, DECK, wrap.position.z));
    item.position.y = 0;
    wrap.removeFromParent();
    scene.add(wrap);
    return { wrap, load, x: wrap.position.x, y, z: wrap.position.z };
  });
  await pause();
  const house = await building(pause);
  scene.add(house.g);
  const tower = crane();
  scene.add(tower.g);
  await pause();

  const camera = new THREE.PerspectiveCamera(28, 1, 1, 260);
  let aspect = 1;
  const v = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), e = new THREE.Euler();

  const pose = (t: number) => {
    const tall = aspect < 1, spots = tall ? FLOAT.tall : FLOAT.wide;
    const lit = sr(t, 1.82, 2.06), dusk = sr(t, 5.88, 6.2);
    const drive = sr(t, 2.34, 3.12), anchor = lerp(START, SITE, drive);
    // свет и цвет
    bg.copy(DARK).lerp(DAY, lit).lerp(NIGHT, dusk); fog.color.copy(bg);
    [fog.near, fog.far] = keys(t, tall ? [[2.6, 44, 108], [3.14, 76, 170]] : [[2.6, 20, 84], [3.14, 42, 130]]);
    scene.environmentIntensity = lerp(lerp(0.35, 0.5, lit), 0.13, dusk);
    key.intensity = lerp(lerp(2.2, 2.6, lit), 0.55, dusk); key.color.copy(keyColor).lerp(moon, dusk);
    rim.intensity = lerp(lerp(5, 1.2, lit), 0.9, dusk); rim.color.copy(flame).lerp(soft, lit).lerp(night, dusk);
    yard.intensity = 55 * dusk; groundMat.color.copy(groundDay).lerp(groundNight, dusk);
    const cityK = lit * (1 - sr(t, 2.85, 3.2));
    for (const o of veil) o.m.opacity = o.city ? cityK : lit;
    world.visible = lit > 0; city.visible = cityK > 0;

    // лист и строки
    const back = sr(t, 1.0, 1.32), leave = sr(t, 1.78, 2.02), s2 = tall ? [0, -0.6, -4] : [1.5, 0.3, -4];
    page.visible = leave < 1;
    page.position.set(START + s2[0] * back, UP + s2[1] * back + leave * 9, LANE + s2[2] * back);
    page.rotation.set(lerp(-0.16, -0.1, back), lerp(tall ? -0.3 : -0.42, 0.2, back), lerp(0.06, -0.05, back));
    page.updateMatrixWorld();
    q0.setFromEuler(page.rotation);
    rows.forEach((row, i) => {
      const show = easeOut(range(t, i ? 0.02 + i * 0.13 : -0.2, i ? 0.17 + i * 0.13 : -0.1)), go = sr(t, 1.02 + i * 0.07, 1.26 + i * 0.07), gone = range(t, 1.24 + i * 0.07, 1.36 + i * 0.07);
      row.visible = show > 0 && gone < 1;
      (row.material as THREE.Material).opacity = show;
      const y = rowY(i), to = spots[ROW_ITEM[i]];
      page.localToWorld(row.position.set(-0.05 - 0.35 * (1 - show), y, curve(0, y) + 0.015));
      v.set(START + to[0], UP + to[1], LANE + to[2] + 0.9);
      row.position.lerp(v, go); row.position.z += Math.sin(go * Math.PI) * 1.4;
      row.quaternion.copy(q0).slerp(q1.setFromEuler(e.set(-0.15, 0.1, 0)), go);
      row.scale.setScalar(lerp(1, 0.65, go) * (1 - gone * 0.9));
    });

    // грузовик подъезжает, забирает товар, везёт, разгружается и уезжает
    const come = easeOut(range(t, 1.76, 2.08)), away = sr(t, 3.36, 3.95);
    root.position.set(anchor - 30 * (1 - come) + 70 * away, 0, LANE);
    root.visible = come > 0 && away < 1;
    for (const w of wheels) w.rotation.z = -root.position.x / WHEEL;
    let dip = 0;
    cargo.forEach((c, i) => {
      const row = ROW_ITEM.indexOf(i), b0 = row < 0 ? 1.45 + (i - 4) * 0.05 : 1.2 + row * 0.07, born = easeOut(range(t, b0, b0 + 0.2));
      const hop = range(t, 2.04 + i * 0.022, 2.17 + i * 0.022), off = sr(t, 3.12 + i * 0.02, 3.27 + i * 0.02), used = sr(t, USED[i], USED[i] + 0.14);
      const f = spots[i], h = smooth(hop);
      c.wrap.visible = born > 0 && used < 1;
      c.wrap.position.set(
        lerp(lerp(START + f[0], root.position.x + c.x, h), GROUND[i], off),
        lerp(lerp(UP + f[1] - 0.6, c.y, h) + Math.sin(hop * Math.PI) * 1.6, 0.02, off) + Math.sin(off * Math.PI) * 2.2 + used * 3,
        lerp(lerp(LANE + f[2], LANE + c.z, h), 5.45, off) - used * 4);
      c.wrap.rotation.set(0.24 * (1 - h), lerp((1 - born) * 1.5 - 0.3 + (i % 3) * 0.14, 0, h) + off * 0.1, (i % 2 ? 1 : -1) * 0.08 * (1 - h));
      c.wrap.scale.setScalar(Math.max(0.001, lerp(lerp((tall ? 0.8 : 0.86) / c.load, 1, h), 0.8 / c.load, off) * lerp(0.15, 1, born) * (1 - used)));
      if (hop > 0.85 && hop < 1) dip = Math.max(dip, Math.sin(((hop - 0.85) / 0.15) * Math.PI) * 0.05);
    });
    body.position.y = -dip;
    const gone = sr(t, 4.0, 4.25);
    tower.g.visible = lit > 0 && gone < 1;
    tower.g.scale.setScalar(tall ? 0.78 : 1);
    tower.g.position.set(-8.6, -17 * gone, -4.5);
    tower.top.rotation.y = lerp(0.7, -0.5, sr(t, 3.0, 3.95));
    house.set(t);
    house.g.visible = t > 2.98;

    // камера
    const c = keys(t, tall ? SHOTS.tall : SHOTS.wide), follow = 1 - sr(t, 2.72, 3.14), x = c[3] + anchor * follow;
    const d = c[2] * (tall ? Math.min(1.15, Math.max(0.84, 0.5 / aspect)) : Math.max(1, (1.72 / aspect) ** 0.8));
    v.set(x, c[4], c[5]);
    camera.position.set(Math.sin(c[0]) * Math.cos(c[1]), Math.sin(c[1]), Math.cos(c[0]) * Math.cos(c[1])).multiplyScalar(d).add(v);
    camera.lookAt(v);
    const sx = t < 3.14 ? x + (tall ? 0 : 2) : 0;
    key.target.position.set(sx, 0, 4); key.position.set(sx + 12, 24, 23);
    rim.target.position.set(sx, 0, 0); rim.position.set(sx - 7, 8, -6);
  };

  let ratio = 1, size = "";
  const resize = (r = ratio) => {
    ratio = r;
    const { clientWidth: w, clientHeight: h } = holder;
    if (!w || !h) return;
    const pixels = Math.min(devicePixelRatio, ratio), next = `${w} ${h} ${pixels}`;
    if (next === size) return; // смена размера дорогая, зря не трогаем
    size = next;
    aspect = w / h;
    renderer.setPixelRatio(pixels);
    renderer.setSize(w, h);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  };
  // Тени пересчитываем через кадр: глаз не замечает, а видеокарте вдвое легче. Последний кадр (still) всегда точный.
  let odd = false;
  renderer.shadowMap.autoUpdate = false;
  const render = (t: number, still = true) => { pose(t); odd = !odd; renderer.shadowMap.needsUpdate = still || odd; renderer.render(scene, camera); return "#" + bg.getHexString(); };

  // Прогреваем: программы и фактуры загружаются до показа, чтобы прокрутка не дёргалась
  resize(light ? 1.5 : 1.75);
  pose(5.7);
  await warm(renderer, scene, camera, pause);
  for (const t of [0.9, 1.6, 2.5, 3.6, 4.7, 5.6, 6.8]) { render(t); await pause(); }

  return {
    canvas: renderer.domElement, render, resize,
    dispose: () => {
      scene.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
      pmrem.dispose(); renderer.dispose(); renderer.domElement.remove();
    },
  };
}
