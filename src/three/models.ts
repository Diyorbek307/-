import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

// 3D-модели из простых форм. Каждый товар стоит на y = 0 и занимает примерно 2 × 2 × 2.
// Из них же tools/render3d.mjs делает картинки в public/3d.

const mat = (color: string, roughness = 0.55, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const M = {
  white: mat("#f4f5f6"),
  light: mat("#cfd4da"),
  grey: mat("#8b939d"),
  steel: mat("#b9c0c8", 0.28, 0.85),
  dark: mat("#23272d", 0.45),
  black: mat("#121417", 0.7),
  accent: mat("#ff6200", 0.42),
  accentDark: mat("#dd4f00", 0.5),
  glass: mat("#0d1420", 0.08, 0.6),
  glow: new THREE.MeshStandardMaterial({ color: "#fff3df", emissive: "#ffd9a0", emissiveIntensity: 1.6 }),
};
type Mat = THREE.Material;

const group = (...children: THREE.Object3D[]) => { const g = new THREE.Group(); if (children.length) g.add(...children); return g; };
const mesh = (geometry: THREE.BufferGeometry, material: Mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
};
const box = (w: number, h: number, d: number, m: Mat, x = 0, y = 0, z = 0, r = 0.05) =>
  mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m, x, y, z);
const cyl = (r: number, h: number, m: Mat, x = 0, y = 0, z = 0, r2 = r) => mesh(new THREE.CylinderGeometry(r2, r, h, 40), m, x, y, z);
const rot = <T extends THREE.Object3D>(o: T, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
const ring = (R: number, r: number, m: Mat, x = 0, y = 0, z = 0) => mesh(new THREE.TorusGeometry(R, r, 14, 48), m, x, y, z);
const pipe = (R: number, inner: number, length: number, m: Mat, x: number, y: number, z = 0) => {
  const s = new THREE.Shape().absarc(0, 0, R, 0, Math.PI * 2);
  s.holes.push(new THREE.Path().absarc(0, 0, inner, 0, Math.PI * 2));
  return mesh(new THREE.ExtrudeGeometry(s, { depth: length, bevelEnabled: false, curveSegments: 32 }), m, x, y, z - length / 2);
};

function walls() {
  const g = group();
  for (const [x, y] of [[-0.5, 0.25], [0.5, 0.25], [0, 0.77]]) g.add(box(0.96, 0.5, 0.7, M.white, x, y, -0.2, 0.03));
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) g.add(box(0.46, 0.18, 0.24, i % 2 ? M.accentDark : M.accent, -0.5 + j * 0.5 + i * 0.25, 0.09 + i * 0.19, 0.48, 0.02));
  return g;
}
function mixes() {
  const bag = (y: number, r: number, m: Mat) => rot(group(
    box(1.35, 0.36, 0.85, M.white, 0, 0, 0, 0.17),
    box(0.75, 0.37, 0.856, m, 0, 0.002, 0, 0.17),
    box(1.5, 0.05, 0.6, M.light, 0, 0, 0, 0.02),
  ), 0, r).translateY(y);
  const bucket = group(cyl(0.3, 0.62, M.accent, 0, 0.31, 0, 0.36), cyl(0.38, 0.07, M.white, 0, 0.64), rot(ring(0.35, 0.015, M.steel, 0, 0.62), 0.5));
  bucket.position.set(0.72, 0, 0.62);
  return group(bag(0.18, 0.04, M.grey), bag(0.52, -0.08, M.accent), bag(0.86, 0.1, M.grey), bucket).translateX(-0.2);
}
function insulation() {
  const g = group();
  for (let i = 0; i < 4; i++) g.add(box(1.5, 0.17, 0.9, i % 2 ? M.white : M.accent, 0, 0.09 + i * 0.185, -0.2, 0.02));
  const roll = group(rot(cyl(0.4, 1.3, M.light), 0, 0, Math.PI / 2));
  for (const s of [-1, 1]) for (const r of [0.34, 0.24, 0.14]) roll.add(rot(ring(r, 0.03, M.accent, 0.65 * s), 0, Math.PI / 2));
  roll.position.set(0, 1.13, -0.2);
  return g.add(roll);
}
function pipes() {
  const g = group();
  [[-0.62, 0.3], [0, 0.3], [0.62, 0.3], [-0.31, 0.83], [0.31, 0.83], [0, 1.36]].forEach(([x, y], i) =>
    g.add(pipe(0.3, 0.23, 1.5, [M.white, M.accent, M.light, M.accent, M.white, M.steel][i], x, y)));
  return g;
}
function electric() {
  const side = (z: number) => group(rot(cyl(0.85, 0.1, M.white, 0, 0, z), Math.PI / 2), rot(cyl(0.3, 0.12, M.dark, 0, 0, z), Math.PI / 2));
  const reel = group(side(-0.5), side(0.5), rot(cyl(0.32, 1, M.grey), Math.PI / 2));
  for (let l = 0; l < 2; l++) for (let i = 0; i < 7; i++) reel.add(ring(0.5 + l * 0.12, 0.066, l ? M.accent : M.accentDark, 0, 0, -0.39 + i * 0.13));
  reel.position.y = 0.85;
  return rot(reel, 0, 1.0);
}
function finishing() {
  const g = group();
  for (let i = 0; i < 5; i++) g.add(box(1.1, 0.07, 1.1, i % 2 ? M.light : M.white, -0.3, 0.04 + i * 0.08, -0.2, 0.015));
  for (let i = 0; i < 4; i++) g.add(box(0.52, 0.05, 0.52, (i % 3) ? M.grey : M.accent, -0.57 + (i % 2) * 0.54, 0.45, -0.47 + (i >> 1) * 0.54, 0.015));
  const can = group(cyl(0.4, 0.8, M.white, 0, 0.4), cyl(0.41, 0.36, M.accent, 0, 0.4), ring(0.39, 0.035, M.steel, 0, 0.8), cyl(0.36, 0.03, M.accent, 0, 0.77));
  can.children[2].rotation.x = Math.PI / 2;
  can.position.set(0.65, 0, 0.45);
  const roller = group(rot(cyl(0.15, 0.7, M.accent), 0, 0, Math.PI / 2), cyl(0.025, 0.5, M.steel, 0.42, 0.22), cyl(0.06, 0.45, M.dark, 0.42, 0.6));
  roller.position.set(-0.45, 0.64, -0.2);
  return g.add(can, roller);
}
function tools() {
  const helmet = group(
    mesh(new THREE.SphereGeometry(0.58, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), M.accent),
    cyl(0.68, 0.05, M.accent, 0, 0.02, 0.06),
    rot(mesh(new THREE.TorusGeometry(0.58, 0.05, 10, 40, Math.PI), M.accentDark), 0, Math.PI / 2),
  );
  helmet.position.set(-0.45, 0, 0.35);
  const drill = group(
    rot(cyl(0.24, 0.85, M.accent, 0, 1.15), 0, 0, Math.PI / 2), rot(cyl(0.245, 0.22, M.dark, -0.42, 1.15), 0, 0, Math.PI / 2),
    rot(cyl(0.2, 0.26, M.dark, 0.54, 1.15, 0, 0.1), 0, 0, -Math.PI / 2), rot(cyl(0.035, 0.5, M.steel, 0.86, 1.15), 0, 0, Math.PI / 2),
    rot(box(0.27, 0.75, 0.27, M.dark, -0.14, 0.68, 0, 0.1), 0, 0, -0.12), box(0.62, 0.26, 0.4, M.accent, -0.18, 0.15, 0, 0.06),
  );
  drill.position.set(0.3, 0, -0.35);
  return group(helmet, drill);
}
function office() {
  const printer = group(box(1.3, 0.62, 0.85, M.white, 0, 0.35, 0, 0.09), box(1.0, 0.12, 0.6, M.dark, 0, 0.68, -0.05, 0.04), box(0.85, 0.05, 0.5, M.light, 0, 0.2, 0.55, 0.01), box(0.8, 0.02, 0.42, M.white, 0, 0.24, 0.58, 0.005), box(0.18, 0.06, 0.02, M.accent, 0.45, 0.5, 0.43, 0.005));
  printer.position.set(-0.2, 0, -0.45);
  const screen = rot(group(box(1.0, 0.68, 0.05, M.dark, 0, 0.34, 0, 0.03), box(0.92, 0.58, 0.01, M.accent, 0, 0.35, 0.026, 0.003), box(0.5, 0.05, 0.012, M.white, -0.13, 0.48, 0.03, 0.003), box(0.34, 0.05, 0.012, M.white, -0.21, 0.37, 0.03, 0.003)), -0.3);
  screen.position.set(0, 0.06, -0.3);
  const laptop = rot(group(box(1.02, 0.06, 0.7, M.steel, 0, 0.03, 0, 0.025), box(0.85, 0.015, 0.34, M.dark, 0, 0.063, -0.08, 0.005), screen), 0, -0.25);
  laptop.position.set(0.4, 0, 0.6);
  return group(printer, laptop);
}

/** Порядок совпадает с категориями в content/categories.ts */
export const goods = {
  "steny-i-kladka": walls,
  "suhie-smesi-i-himiya": mixes,
  "uteplenie-i-gidroizolyaciya": insulation,
  "inzhenernye-sistemy": pipes,
  "elektrika-i-osveschenie": electric,
  otdelka: finishing,
  "instrument-i-specodezhda": tools,
  "orgtehnika-i-kompyutery": office,
};

/** Места товаров в кузове. Порядок тот же, что у words в content/ru.ts и uz.ts */
const LOAD: [keyof typeof goods, number, number][] = [
  ["steny-i-kladka", -2.75, -0.55], ["inzhenernye-sistemy", -1.35, -0.55], ["elektrika-i-osveschenie", 0.05, -0.55], ["uteplenie-i-gidroizolyaciya", 1.35, -0.5],
  ["instrument-i-specodezhda", -2.75, 0.62], ["otdelka", -1.35, 0.62], ["suhie-smesi-i-himiya", 0.05, 0.62], ["orgtehnika-i-kompyutery", 1.35, 0.6],
];

export function truck() {
  const body = group();
  // рама и кузов
  body.add(box(8.2, 0.22, 1.1, M.black, 0.6, 0.72, 0), box(5.9, 0.16, 2.6, M.accent, -0.75, 0.98, 0));
  for (const z of [-1.27, 1.27]) body.add(box(5.9, 0.36, 0.07, M.accent, -0.75, 1.2, z, 0.02));
  body.add(box(0.08, 0.36, 2.6, M.accent, -3.68, 1.2, 0, 0.02), box(0.12, 1.75, 2.6, M.white, 2.18, 1.9, 0));
  // кабина
  const s = new THREE.Shape([[0, 0], [2.05, 0], [2.05, 0.95], [1.62, 2.1], [0, 2.1]].map(([x, y]) => new THREE.Vector2(x, y)));
  const cab = mesh(new THREE.ExtrudeGeometry(s, { depth: 2.3, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 5 }), M.white, 2.45, 0.78, -1.15);
  const w = new THREE.Shape([[0.55, 1.05], [1.72, 1.05], [1.42, 1.86], [0.55, 1.86]].map(([x, y]) => new THREE.Vector2(x, y)));
  const sideGlass = (z: number) => mesh(new THREE.ExtrudeGeometry(w, { depth: 0.02, bevelEnabled: false }), M.glass, 2.45, 0.78, z);
  const wind = rot(box(0.04, 1.02, 2.0, M.glass, 4.41, 2.36, 0, 0.02), 0, 0, Math.atan2(0.43, 1.15));
  body.add(cab, sideGlass(1.25), sideGlass(-1.27), wind);
  body.add(box(0.2, 0.3, 2.5, M.dark, 4.6, 0.82, 0, 0.06), box(0.05, 0.34, 1.2, M.dark, 4.6, 1.3, 0, 0.02));
  for (const z of [-0.9, 0.9]) body.add(box(0.06, 0.24, 0.42, M.glow, 4.6, 1.3, z, 0.03));
  for (const z of [-1.36, 1.36]) body.add(box(0.1, 0.42, 0.2, M.dark, 4.15, 2.2, z, 0.04), box(0.26, 0.05, 0.03, M.dark, 3.4, 1.6, z * 0.93, 0.01), box(1.95, 0.12, 0.03, M.accent, 3.45, 1.28, z * 0.925, 0.01));
  // колёса
  const wheels: THREE.Object3D[] = [];
  for (const x of [-2.4, -1.25, 3.45]) for (const z of [-1.05, 1.05]) {
    const o = Math.sign(z);
    const wheel = group(rot(cyl(0.54, 0.42, M.black), Math.PI / 2), ring(0.46, 0.09, M.black, 0, 0, 0.16 * o), rot(cyl(0.3, 0.05, M.steel, 0, 0, 0.21 * o), Math.PI / 2), rot(cyl(0.1, 0.09, M.accent, 0, 0, 0.23 * o), Math.PI / 2));
    for (let i = 0; i < 5; i++) wheel.add(rot(cyl(0.035, 0.07, M.dark, Math.cos(i * 1.257) * 0.2, Math.sin(i * 1.257) * 0.2, 0.22 * o), Math.PI / 2));
    wheel.scale.setScalar(0.84);
    wheel.position.set(x, 0.47, z);
    wheels.push(wheel);
  }
  const items = LOAD.map(([key, x, z]) => {
    const item = goods[key]();
    const wrap = group(item);
    // Задний ряд стоит на ящиках, чтобы его было видно за передним
    item.scale.setScalar(z < 0 ? 0.86 : 0.7);
    if (z < 0) { item.position.y = 0.62; wrap.add(box(1.34, 0.6, 1.1, M.grey, 0, 0.3, 0, 0.04)); }
    wrap.position.set(x, 1.06, z);
    return wrap;
  });
  body.add(...items);
  return { root: group(body, ...wheels), body, wheels, items };
}

const paper = (m: Mat) => group(box(1.5, 0.05, 2, M.white, 0, 0, 0, 0.02), ...[-0.55, -0.2, 0.15].map((z, i) => box(i === 2 ? 0.6 : 0.95, 0.02, 0.09, m, i === 2 ? -0.07 : 0.1, 0.035, z, 0.008)));
const stand = (o: THREE.Object3D) => { const g = group(o); o.rotation.x = 1.15; o.position.y = 1; return g; };

/** Картинки для шагов и для блока «Один вместо десяти» */
export const props = {
  "step-1": () => stand(group(box(1.75, 0.09, 2.3, M.accent, 0, -0.08, 0, 0.04), paper(M.grey), box(0.6, 0.14, 0.24, M.dark, 0, 0.05, -1, 0.05), ...[-0.55, -0.2, 0.15].map((z) => box(0.16, 0.03, 0.16, M.accent, -0.55, 0.04, z, 0.02)))),
  "step-2": () => {
    const crate = group(box(1.3, 1.1, 1.1, M.accent, 0, 0.55, 0, 0.06), box(0.26, 1.11, 1.11, M.white, 0, 0.555, 0, 0.05));
    const lens = group(ring(0.46, 0.08, M.dark), rot(cyl(0.42, 0.02, new THREE.MeshStandardMaterial({ color: "#dfeaf5", roughness: 0.05, transparent: true, opacity: 0.45 })), Math.PI / 2), rot(cyl(0.08, 0.8, M.dark, 0.62, -0.62), 0, 0, Math.PI / 4));
    lens.position.set(0.42, 1.05, 0.95);
    return group(crate, lens);
  },
  "step-3": () => {
    const seal = group(cyl(0.28, 0.06, M.accent, 0.4, 0.05, 0.65), cyl(0.2, 0.08, M.accentDark, 0.4, 0.05, 0.65));
    const pen = rot(group(cyl(0.06, 1.2, M.dark), cyl(0.06, 0.2, M.accent, 0, 0.6), mesh(new THREE.ConeGeometry(0.06, 0.2, 24), M.steel, 0, -0.7)), 0, 0, 0);
    pen.children[2].rotation.x = Math.PI;
    pen.position.set(-0.35, 0.72, 0.62);
    pen.rotation.z = 0.55;
    return stand(group(paper(M.dark), seal, pen));
  },
  "step-4": () => truck().root,
  one: () => {
    const g = group(box(1.7, 1.5, 1.7, M.accent, 0, 0.75, 0, 0.08), box(0.34, 1.51, 1.71, M.white, 0, 0.755, 0, 0.07));
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.2;
      g.add(rot(box(0.5, 0.5, 0.5, i % 2 ? M.grey : M.light, Math.cos(a) * 2.15, 0.25, Math.sin(a) * 2.15, 0.05), 0, -a + 0.3));
    }
    return g;
  },
};

/** Свет, общий для живой сцены и картинок */
export function addLights(scene: THREE.Scene, shadow = 1024) {
  const key = new THREE.DirectionalLight("#ffffff", 2.1);
  key.position.set(4, 9, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(shadow, shadow);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 7, bottom: -4, near: 1, far: 26 });
  const rim = new THREE.DirectionalLight("#ffc79a", 1);
  rim.position.set(-7, 4, -6);
  scene.add(key, rim);
}
