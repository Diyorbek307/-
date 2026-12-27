import * as THREE from "three";
import { M, at, bake, block, box, cyl, group, lathe, mat, mesh, once, paint, ring, rot, tube } from "./kit.ts";
import { canvas, tread, wood } from "./textures.ts";

// Бортовой грузовик. Длина по x, перед смотрит в +x, земля на y = 0.

export const WHEEL = 0.46;
/** Высота пола кузова */
export const DECK = 1.06;
const CAB = 2.42, FRONT = 2.18, SILL = 0.62, ROOF = 2.98;

const T = {
  deck: once(() => mat("#ffffff", 0.8, 0, { map: wood("#a8814f", 6) })),
  board: once(() => paint("#f25500", { roughness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.2 })),
  tyre: once(() => mat("#1b1c1e", 0.9, 0, (() => { const t = tread(); t.repeat.set(9, 1); return { bumpMap: t, bumpScale: 4 }; })())),
  rim: once(() => mat("#d3d7db", 0.34, 0.75)),
  lens: once(() => new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.03, clearcoat: 1, transparent: true, opacity: 0.22, depthWrite: false })),
  lamp: once(() => new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#fff1d8", emissiveIntensity: 1.5 })),
  amber: once(() => new THREE.MeshPhysicalMaterial({ color: "#ff8a00", roughness: 0.2, clearcoat: 1, emissive: "#ff6a00", emissiveIntensity: 0.25 })),
  red: once(() => new THREE.MeshPhysicalMaterial({ color: "#c40d0d", roughness: 0.2, clearcoat: 1, emissive: "#a00000", emissiveIntensity: 0.4 })),
};

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Насколько выступает лоб кабины на высоте y */
const nose = (y: number) => FRONT - 0.5 * Math.max(0, (y - 1.62) / 1.3) ** 1.12 - 0.06 * smooth(1.0, SILL, y);
const half = (y: number) => 1.17 - 0.12 * Math.max(0, (y - 1.62) / 1.3) - 0.03 * smooth(1.0, SILL, y);

/** Точка кузова кабины: q от 0 (зад правого борта) через 1 и 2 (углы лба) до 3 (зад левого борта) */
function skin(q: number, y: number, out: THREE.Vector3) {
  const R = 0.42, top = Math.max(0, (y - (ROOF - R)) / R), inset = R * (1 - Math.sqrt(Math.max(0, 1 - Math.min(1, top) ** 2)));
  const F = nose(y) - inset, W = half(y) - inset, r = 0.42, k = q > 1.5 ? 3 - q : q, side = q > 1.5 ? -1 : 1;
  let x: number, z: number;
  if (k < 0.86) { x = inset * 0.6 + (F - r - inset * 0.6) * (k / 0.86); z = W; }
  else if (k < 1.14) { const a = ((k - 0.86) / 0.28) * (Math.PI / 2); x = F - r + r * Math.sin(a); z = W - r + r * Math.cos(a); }
  else { x = F; z = (W - r) * (1 - (k - 1.14) / 0.36); }
  x -= 0.075 * (z / 1.17) ** 2 * smooth(0.6, 2, x);
  return out.set(x, y, z * side);
}
/** Полоса кабины между q0 и q1. Рисунок проецируется сбоку или спереди. */
function panel(q0: number, q1: number, front: boolean, material: THREE.Material) {
  const nx = 56, ny = 64, pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  const p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), e = 0.004;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const v = j / ny, y = SILL + (ROOF - 0.0006 - SILL) * (v < 0.8 ? v * 1.13 : 0.904 + (1 - (1 - (v - 0.8) / 0.2) ** 2) * 0.096), q = q0 + (q1 - q0) * (i / nx);
    skin(q, y, p);
    a.copy(skin(Math.min(3, q + e), y, new THREE.Vector3())).sub(skin(Math.max(0, q - e), y, new THREE.Vector3()));
    b.copy(skin(q, Math.min(ROOF - 0.0002, y + e), new THREE.Vector3())).sub(skin(q, y - e, new THREE.Vector3()));
    a.cross(b).normalize();
    pos.push(p.x, p.y, p.z); nor.push(a.x, a.y, a.z);
    uv.push(front ? 0.5 - p.z / 2.4 : p.x / 2.4, (p.y - 0.6) / 2.4);
    if (i < nx && j < ny) { const o = j * (nx + 1) + i; idx.push(o, o + 1, o + nx + 1, o + 1, o + nx + 2, o + nx + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)).setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)).setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const m = mesh(g, material);
  m.userData.keep = true;
  return m;
}

const N = typeof innerWidth === "number" && innerWidth < 768 ? 512 : 1024, px = (v: number) => (v / 2.4) * N;
type Pt = [number, number];
/** Скруглённый многоугольник в метрах: x вправо, y от земли */
function shape(c: CanvasRenderingContext2D, pts: Pt[], r: number) {
  const q = pts.map(([x, y]) => [px(x), N - px(y - 0.6)]);
  c.beginPath();
  c.moveTo((q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2);
  for (let i = 1; i <= q.length; i++) { const a = q[i % q.length], b = q[(i + 1) % q.length]; c.arcTo(a[0], a[1], b[0], b[1], px(r)); }
  c.closePath();
}
/** Слои рисунка: цвет, шероховатость и рельеф одной и той же формы */
function cabMaterial(draw: (c: CanvasRenderingContext2D, layer: "map" | "rough" | "bump") => void, cut: boolean) {
  const layer = (kind: "map" | "rough" | "bump", base: string) => { const t = canvas(N, N, (c) => { c.fillStyle = base; c.fillRect(0, 0, N, N); draw(c, kind); }, kind === "map"); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };
  return paint("#ffffff", { map: layer("map", "#f1f3f4"), roughnessMap: layer("rough", "rgb(0,105,0)"), roughness: 1, bumpMap: layer("bump", "#808080"), bumpScale: 4, alphaTest: cut ? 0.5 : 0 });
}
function glass(c: CanvasRenderingContext2D, layer: string, pts: Pt[], r: number, seal: number) {
  shape(c, pts, r);
  c.lineWidth = px(seal) * 2; c.strokeStyle = layer === "map" ? "#0c0d0f" : layer === "rough" ? "rgb(0,170,0)" : "#a8a8a8"; c.stroke();
  if (layer === "map") {
    const g = c.createLinearGradient(0, N - px(2.2), 0, N - px(0.95));
    g.addColorStop(0, "#0b1016"); g.addColorStop(0.55, "#1b242c"); g.addColorStop(1, "#0f1418");
    c.fillStyle = g;
  } else c.fillStyle = layer === "rough" ? "rgb(0,12,0)" : "#707070";
  c.fill();
}
const seam = (c: CanvasRenderingContext2D, layer: string, pts: Pt[], r: number) => {
  if (layer === "rough") return;
  shape(c, pts, r); c.lineWidth = ((layer === "map" ? 3.5 : 6) * N) / 1024; c.strokeStyle = layer === "map" ? "rgba(40,44,50,.85)" : "#101010"; c.stroke();
};
const ARCH: Pt = [1.03, WHEEL];
const sideMaterial = once(() => cabMaterial((c, k) => {
  // дверь и линии кузова
  seam(c, k, [[0.42, 0.98], [1.62, 0.98], [2.02, 1.45], [1.98, 1.72], [1.53, 2.76], [0.42, 2.76]], 0.2);
  if (k !== "rough") { c.strokeStyle = k === "map" ? "rgba(90,96,104,.35)" : "#4a4a4a"; c.lineWidth = 8; c.beginPath(); c.moveTo(0, N - px(1.42 - 0.6)); c.lineTo(px(2.3), N - px(1.36 - 0.6)); c.stroke(); }
  glass(c, k, [[0.52, 1.72], [1.86, 1.66], [1.48, 2.65], [0.52, 2.65]], 0.22, 0.03);
  if (k === "map") {
    c.fillStyle = "#14171b"; c.fillRect(px(1.52), N - px(2.62 - 0.6), 5, px(0.93)); // форточка
    c.fillStyle = "#f25500"; c.fillRect(0, N - px(1.22 - 0.6), N, px(0.075));
    c.fillStyle = "#23272c"; c.font = `800 ${px(0.15)}px "Roboto Condensed", Arial Narrow, sans-serif`;
  }
  // вырез под колесо
  c.save(); if (k === "map") c.globalCompositeOperation = "destination-out"; c.fillStyle = k === "map" ? "#000" : "#808080";
  if (k === "map") { c.beginPath(); c.arc(px(ARCH[0]), N - px(ARCH[1] - 0.6), px(0.6), 0, 7); c.fill(); } c.restore();
}, true));
const frontMaterial = once(() => cabMaterial((c, k) => {
  const m = 1.2;
  glass(c, k, [[m - 1.03, 1.62], [m + 1.03, 1.62], [m + 0.9, 2.72], [m - 0.9, 2.72]], 0.24, 0.045);
  seam(c, k, [[m - 0.98, 1.12], [m + 0.98, 1.12], [m + 0.98, 1.5], [m - 0.98, 1.5]], 0.05);
  if (k === "map") { c.fillStyle = "#f25500"; c.fillRect(0, N - px(1.22 - 0.6), N, px(0.075)); }
}, false));

const plate = once(() => mat("#ffffff", 0.45, 0, { map: canvas(512, 112, (c) => {
  c.fillStyle = "#f7f7f5"; c.fillRect(0, 0, 512, 112); c.strokeStyle = "#16181b"; c.lineWidth = 7; c.strokeRect(6, 6, 500, 100);
  c.fillStyle = "#16181b"; c.font = "800 74px Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("ENTERTRADE", 256, 60, 460);
}) }));

/** Бампер идёт по изгибу кузова и заходит на бока */
function bumper(m: THREE.Material) {
  const pts: number[][] = [];
  for (let i = 0; i <= 28; i++) { const p = skin(0.83 + (i / 28) * 1.34, 0.8, new THREE.Vector3()); pts.push([p.x, 0, p.z]); }
  const parts = [tube(pts, 0.08, m, 60), ...[pts[0], pts[28]].map((p) => mesh(new THREE.SphereGeometry(0.08, 20, 14), m, p[0], 0, p[2]))];
  for (const o of parts) { o.scale.y = 1.9; o.position.y = 0.76; }
  return parts;
}
function cab() {
  const g = group(panel(0, 1, false, sideMaterial()), panel(1, 2, true, frontMaterial()), panel(2, 3, false, sideMaterial()));
  const white = paint("#f1f3f4");
  const cap = new THREE.Shape();
  for (let i = 0; i <= 120; i++) { const p = skin((i / 120) * 3, ROOF - 0.0006, new THREE.Vector3()); if (i) cap.lineTo(p.x, -p.z); else cap.moveTo(p.x, -p.z); }
  g.add(at(rot(mesh(new THREE.ShapeGeometry(cap), white), -Math.PI / 2), 0, ROOF - 0.001, 0));
  // задняя стенка точно по контуру кабины
  const wall: number[] = [], faces: number[] = [];
  for (let i = 0; i <= 40; i++) {
    const y = SILL + (ROOF - 0.0006 - SILL) * (i / 40);
    for (const q of [0, 3]) { const p = skin(q, y, new THREE.Vector3()); wall.push(p.x, p.y, p.z); }
    if (i < 40) { const o = i * 2; faces.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
  }
  const back = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(wall, 3)).setAttribute("uv", new THREE.Float32BufferAttribute(new Array(164).fill(0), 2)).setIndex(faces);
  back.computeVertexNormals();
  const whiteBack = paint("#f1f3f4", { side: THREE.DoubleSide });
  g.add(mesh(back, whiteBack), box(1.9, 0.06, 1.9, M.chassis, 1.05, 0.99, 0));
  for (const s of [-1, 1]) {
    // арка колеса с чёрной накладкой
    g.add(ring(0.61, 0.032, M.plastic, ARCH[0], ARCH[1], s * 1.15, Math.PI));
    const liner = mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.5, 32, 1, true, 0, Math.PI), M.rubber.clone(), ARCH[0], ARCH[1], s * 0.92);
    (liner.material as THREE.Material).side = THREE.DoubleSide;
    g.add(rot(liner, Math.PI / 2, Math.PI / 2, 0));
    // подножка, ручка
    g.add(box(0.42, 0.3, 0.2, M.plastic, 1.83, 0.62, s * 1.04, 0.05), box(0.36, 0.02, 0.14, M.alu, 1.83, 0.72, s * 1.09, 0.005));
    g.add(box(0.3, 0.09, 0.012, M.plastic, 0.66, 1.53, s * 1.172, 0.005), box(0.24, 0.035, 0.035, M.plastic, 0.66, 1.545, s * 1.192, 0.016));
    // зеркала на кронштейнах
    const mirror = group(box(0.13, 0.52, 0.25, M.plastic, 0, 0, 0, 0.06), box(0.01, 0.42, 0.19, M.chrome, -0.066, 0.01, 0, 0.005), box(0.13, 0.22, 0.25, M.plastic, 0, -0.4, 0, 0.06), box(0.01, 0.15, 0.19, M.chrome, -0.066, -0.4, 0, 0.005));
    g.add(at(rot(mirror, 0, s * 0.16), 1.98, 2.3, s * 1.4));
    g.add(tube([[1.62, 2.66, s * 1.08], [1.9, 2.7, s * 1.3], [1.98, 2.52, s * 1.4]], 0.02, M.plastic), tube([[1.93, 1.72, s * 1.13], [1.97, 1.72, s * 1.32], [1.98, 1.85, s * 1.4]], 0.02, M.plastic));
    // фара: корпус, два отражателя, стекло, поворотник
    const head = group(box(0.1, 0.27, 0.5, M.plastic, -0.03, 0, 0, 0.05), box(0.05, 0.25, 0.47, T.lens(), 0.03, 0, 0, 0.025), box(0.06, 0.2, 0.07, T.amber(), 0.0, 0, s * 0.19, 0.02));
    for (const z of [-0.145, 0.03]) {
      const cup = rot(lathe([[0, 0], [0.04, 0.006], [0.075, 0.035], [0.082, 0.05]], M.chrome, 28), 0, 0, -Math.PI / 2);
      (cup.material as THREE.Material).side = THREE.DoubleSide;
      head.add(at(cup, 0, 0.01, z * s), mesh(new THREE.SphereGeometry(0.036, 20, 14), T.lamp(), 0.025, 0.01, z * s));
    }
    g.add(at(rot(head, 0, -s * 0.3), 2.09, 1.27, s * 0.8));
    g.add(at(rot(cyl(0.055, 0.03, T.lamp()), 0, 0, Math.PI / 2), 2.155, 0.76, s * 0.74), rot(at(ring(0.06, 0.012, M.chrome), 2.17, 0.76, s * 0.74), 0, Math.PI / 2));
    // дворники лежат на стекле
    const x = (y: number, z: number) => nose(y) - 0.075 * (z / 1.17) ** 2 + 0.03;
    const w = (y: number, z: number) => [x(y, z), y, z];
    const o = s * 0.45;
    g.add(tube([w(1.6, o + 0.32), w(1.72, o + 0.1)], 0.012, M.plastic, 4), tube([w(1.7, o - 0.36), w(1.72, o), w(1.74, o + 0.36)], 0.014, M.rubber, 8));
  }
  // решётка с перемычками и знаком
  g.add(box(0.05, 0.27, 1.06, M.plastic, 2.165, 1.27, 0, 0.03));
  for (let i = 0; i < 4; i++) g.add(box(0.04, 0.026, 1.0, i === 0 ? M.chrome : M.dark, 2.195, 1.37 - i * 0.066, 0, 0.01));
  [0.24, 0.17, 0.24].forEach((w, i) => g.add(box(0.02, 0.034, w, i === 1 ? T.board() : M.chrome, 2.225, 1.325 - i * 0.055, 0.12 - w / 2, 0.006)));
  // бампер, противотуманки, номер
  g.add(...bumper(white), box(0.06, 0.13, 1.1, M.plastic, 2.205, 0.71, 0, 0.03), box(0.3, 0.1, 1.9, M.plastic, 1.95, 0.55, 0, 0.045));
  const number = mesh(new THREE.PlaneGeometry(0.56, 0.12), plate(), 2.238, 0.71, 0);
  g.add(rot(number, 0, Math.PI / 2));
  // габаритные огни
  for (const z of [-0.55, 0, 0.55]) g.add(box(0.08, 0.035, 0.12, T.amber(), 1.12, ROOF + 0.01, z, 0.017));
  return at(g, CAB, 0, 0);
}

function wheel(o: number, dual: boolean) {
  const g = group(), R = WHEEL;
  // Профиль шины: боковина, плечо, протектор
  const tyre = () => rot(group(lathe([[0.265, -0.1], [0.28, -0.125], [0.36, -0.14], [0.42, -0.135], [0.45, -0.115]], M.rubber, 64), lathe([[0.45, -0.115], [R, -0.09], [R, 0.09], [0.45, 0.115]], T.tyre(), 64), lathe([[0.45, 0.115], [0.42, 0.135], [0.36, 0.14], [0.28, 0.125], [0.265, 0.1]], M.rubber, 64)), Math.PI / 2);
  g.add(at(tyre(), 0, 0, o * 0.14));
  if (dual) g.add(at(tyre(), 0, 0, o * -0.17));
  for (const r of [0.33, 0.395]) g.add(ring(r, 0.004, M.rubber, 0, 0, o * 0.281));
  const deep = dual ? 0.1 : -0.02;
  const rim = lathe([[0.285, 0.12], [0.28, 0.135], [0.262, 0.13], [0.255, 0.06], [0.24, 0.06 - deep], [0.2, 0.03 - deep], [0.13, 0.05 - deep], [0.0, 0.05 - deep]], T.rim(), 56);
  rim.material.side = THREE.DoubleSide;
  g.add(at(rot(rim, (o * Math.PI) / 2), 0, 0, o * 0.14));
  const face = o * (0.14 + 0.05 - deep);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; g.add(at(rot(cyl(0.024, 0.012, M.rubber, 0, 0, 0, 0.024, 16), Math.PI / 2), Math.cos(a) * 0.198, Math.sin(a) * 0.198, face - o * 0.012)); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.add(at(rot(cyl(0.016, 0.05, M.steel, 0, 0, 0, 0.016, 6), Math.PI / 2), Math.cos(a) * 0.115, Math.sin(a) * 0.115, face + o * 0.012)); }
  g.add(at(rot(lathe([[0.075, 0], [0.072, 0.05], [0.05, 0.075], [0, 0.08]], M.dark, 28), (o * Math.PI) / 2), 0, 0, face));
  return bake(g);
}

export async function truckParts(pause: () => Promise<unknown>) {
  const body = group(), L0 = -3.7, L1 = 2.2, len = L1 - L0, mid = (L0 + L1) / 2;
  // рама: два лонжерона, поперечины, мосты, бак, аккумуляторы, глушитель
  for (const z of [-0.4, 0.4]) body.add(box(8.0, 0.2, 0.07, M.chassis, 0.55, 0.8, z, 0.01), box(8.0, 0.02, 0.13, M.chassis, 0.55, 0.9, z, 0.005), box(8.0, 0.02, 0.13, M.chassis, 0.55, 0.7, z, 0.005));
  for (let x = -3.4; x < 4; x += 0.92) body.add(box(0.09, 0.15, 0.8, M.chassis, x, 0.8, 0, 0.01));
  for (const x of [-2.4, -1.25, 3.45]) {
    body.add(rot(cyl(0.075, 1.9, M.chassis, x, WHEEL, 0), Math.PI / 2));
    if (x < 0) body.add(mesh(new THREE.SphereGeometry(0.2, 24, 16), M.chassis, x, WHEEL, 0));
    for (const z of [-0.52, 0.52]) for (let i = 0; i < 4; i++) body.add(box(1.0 - i * 0.2, 0.025, 0.08, M.dark, x, 0.63 - i * 0.027, z, 0.005));
  }
  for (const s of [-1, 1]) {
    const tank = group(rot(cyl(0.23, 0.95, M.alu, 0, 0, 0), 0, 0, Math.PI / 2), rot(cyl(0.05, 0.05, M.plastic, 0.3, 0.22, 0), 0.4), ...[-0.3, 0.3].map((x) => rot(ring(0.236, 0.012, M.dark, x), 0, Math.PI / 2)));
    if (s > 0) body.add(at(tank, 0.45, 0.62, 0.85));
    else body.add(box(0.7, 0.36, 0.42, M.plastic, 0.3, 0.64, -0.85, 0.03));
    body.add(box(0.62, 0.34, 0.36, M.dark, 1.42, 0.64, s * 0.87, 0.02), box(0.5, 0.24, 0.01, M.plastic, 1.42, 0.64, s * 1.055, 0.005));
    // боковая защита
    for (const y of [0.52, 0.74]) body.add(box(2.35, 0.1, 0.03, M.alu, 0.6, y, s * 1.17, 0.012));
    for (const x of [-0.45, 0.6, 1.65]) body.add(box(0.05, 0.42, 0.03, M.dark, x, 0.72, s * 1.145, 0.005));
    // крылья, брызговики, задние фонари
    body.add(tube([[-3.0, 0.62, s * 1.02], [-2.85, 0.93, s * 1.02], [-1.85, 0.965, s * 1.02], [-0.8, 0.93, s * 1.02], [-0.66, 0.62, s * 1.02]], 0.02, M.plastic));
    body.add(box(0.02, 0.42, 0.44, M.rubber, -3.06, 0.5, s * 0.98, 0.005));
    body.add(box(0.07, 0.17, 0.5, M.plastic, -3.7, 0.72, s * 0.9, 0.02), box(0.03, 0.12, 0.2, T.red(), -3.735, 0.72, s * 1.0, 0.015), box(0.03, 0.12, 0.12, T.amber(), -3.735, 0.72, s * 0.82, 0.015));
    // борта из профилированного металла со стойками, петлями и замками
    const z = s * 1.27, h = 0.42, y0 = DECK + 0.01;
    for (let i = 0; i < 2; i++) {
      const w = len / 2 - 0.09, cx = L0 + 0.07 + w / 2 + i * (w + 0.06);
      body.add(box(w, h, 0.035, T.board(), cx, y0 + h / 2, z, 0.012));
      for (let k = 0; k < 4; k++) body.add(box(w - 0.02, 0.05, 0.03, T.board(), cx, y0 + 0.06 + k * 0.1, z + s * 0.022, 0.014));
      for (const x of [-w / 3, 0, w / 3]) body.add(box(0.06, 0.16, 0.03, M.steel, cx + x, y0 + 0.03, z + s * 0.045, 0.008), rot(cyl(0.018, 0.1, M.steel, cx + x, y0 - 0.03, z + s * 0.045, 0.018, 12), 0, 0, Math.PI / 2));
      for (const x of [-w / 2 + 0.09, w / 2 - 0.09]) body.add(box(0.06, 0.17, 0.03, M.steel, cx + x, y0 + h - 0.12, z + s * 0.045, 0.01), box(0.022, 0.13, 0.03, M.dark, cx + x, y0 + h - 0.1, z + s * 0.066, 0.008));
      body.add(box(0.12, 0.045, 0.015, T.amber(), cx, y0 - 0.075, z + s * 0.03, 0.006));
    }
    for (const x of [L0 + 0.03, mid, L1 - 0.02]) body.add(box(0.07, h + 0.1, 0.075, M.dark, x, y0 + h / 2 + 0.02, z, 0.01));
    body.add(box(len, 0.12, 0.05, M.dark, mid, DECK - 0.07, s * 1.25, 0.01));
  }
  body.add(block(len - 0.06, 0.05, 2.5, T.deck(), mid, DECK - 0.025, 0, 0.005, 0.4));
  for (let x = L0 + 0.3; x < L1; x += 0.55) body.add(box(0.06, 0.08, 2.4, M.chassis, x, DECK - 0.09, 0, 0.005));
  // задний борт, бампер, номер
  body.add(box(0.035, 0.42, 2.4, T.board(), L0, DECK + 0.22, 0, 0.012));
  for (let k = 0; k < 4; k++) body.add(box(0.03, 0.05, 2.38, T.board(), L0 - 0.022, DECK + 0.07 + k * 0.1, 0, 0.014));
  body.add(box(0.1, 0.1, 2.1, M.dark, -3.68, 0.48, 0, 0.02), rot(mesh(new THREE.PlaneGeometry(0.5, 0.11), plate(), -3.745, 0.72, 0), 0, -Math.PI / 2));
  // передняя стенка кузова: рама и решётка
  for (const z of [-1.2, -0.4, 0.4, 1.2]) body.add(box(0.07, 1.85, 0.07, M.dark, L1 + 0.03, DECK + 0.92, z, 0.01));
  for (const y of [0.62, 1.24, 1.84]) body.add(box(0.07, 0.07, 2.47, M.dark, L1 + 0.03, DECK + y, 0, 0.01));
  body.add(box(0.03, 0.62, 2.4, T.board(), L1 + 0.02, DECK + 0.31, 0, 0.01));
  for (let z = -1.1; z <= 1.1; z += 0.1) body.add(cyl(0.008, 1.2, M.dark, L1 + 0.03, DECK + 1.23, z, 0.008, 6));
  await pause();
  const front = cab();
  await pause();
  body.add(front);
  bake(body);

  const wheels: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    await pause();
    const back = wheel(s, true);
    wheels.push(at(back, -2.4, WHEEL, s * 0.98), at(back.clone(), -1.25, WHEEL, s * 0.98), at(wheel(s, false), 3.45, WHEEL, s * 0.87));
  }
  return { body, wheels };
}
