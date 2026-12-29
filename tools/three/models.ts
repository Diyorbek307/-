import * as THREE from "three";
import { M, at, bake, block, box, cyl, group, lathe, mat, mesh, once, paint, pipe, ready, ring, rot, tube } from "./kit.ts";
import { canvas, marble, pits, rnd, rough, wood, wool, zinc } from "./textures.ts";
import { DECK, truckParts } from "./truck.ts";

export { loadModels } from "./kit.ts";

// Товары и сцены. Каждый товар стоит на y = 0 и занимает примерно 2 × 2 × 2.
// Из них же tools/render3d.mjs делает картинки в public/3d.

const brickPits = once(() => pits(260, 2.4));
export const T = {
  concrete: once(() => mat("#ffffff", 0.95, 0, { ...rough("#d9dad7", 900, 1.8, 0.16), bumpScale: 2 })),
  bricks: ["#a8482c", "#96402a", "#b5553a", "#8b3a27"].map((c) => once(() => mat(c, 0.92, 0, { bumpMap: brickPits(), bumpScale: 3 }))),
  pallet: once(() => mat("#ffffff", 0.85, 0, { map: wood("#c49a63", 5) })),
  drum: once(() => mat("#ffffff", 0.85, 0, { map: wood("#b98d57", 4) })),
  wool: once(() => mat("#ffffff", 1, 0, { map: wool("#cda24a") })),
  film: once(() => new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.18, clearcoat: 1, transparent: true, opacity: 0.2, depthWrite: false })),
  membrane: once(() => mat("#ffffff", 0.9, 0, { ...rough("#3a3d41", 900, 1.4, 0.4, 0.05), bumpScale: 2 })),
  zinc: once(() => mat("#ffffff", 0.36, 0.92, { map: zinc() })),
  orangePipe: once(() => paint("#c8501a", { roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.3 })),
  greyPipe: once(() => mat("#8d9298", 0.42)),
  whitePipe: once(() => mat("#f0f1ef", 0.35)),
  cable: once(() => mat("#17191c", 0.48)),
  tile: once(() => paint("#ffffff", { map: marble(), roughness: 0.3, clearcoatRoughness: 0.03 })),
  tileBody: once(() => mat("#c9b7a0", 0.95)),
  oak: once(() => mat("#ffffff", 0.45, 0, { map: wood("#b07b45", 2) })),
  abs: once(() => paint("#ff6a00", { roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.12 })),
  fluff: once(() => mat("#ffffff", 1, 0, { map: wool("#f0c34e"), bumpMap: pits(900, 2), bumpScale: 6 })),
  kraft: once(() => mat("#ffffff", 0.88, 0, { ...rough("#c4965e", 500, 1.2, 0.12, 0.12), bumpScale: 0.8 })),
  tape: once(() => paint("#d9b27a", { roughness: 0.35, clearcoat: 0.7, clearcoatRoughness: 0.15 })),
  sticker: once(() => mat("#ffffff", 0.45, 0, { map: canvas(1024, 512, (c) => {
    c.fillStyle = "#fbfbf9"; c.fillRect(0, 0, 1024, 512); c.fillStyle = "#1b1e22"; c.fillRect(60, 80, 130, 28); c.fillRect(60, 184, 130, 28); c.fillStyle = "#ff5a00"; c.fillRect(60, 132, 92, 28);
    c.fillStyle = "#1b1e22"; c.font = "800 122px Arial"; c.fillText("ENTERTRADE", 225, 190, 740);
    let x = 60; while (x < 600) { const w = rnd(3, 14); c.fillRect(x, 290, w, 150); x += w + rnd(4, 14); }
    c.fillStyle = "#9aa1a9"; for (let i = 0; i < 4; i++) c.fillRect(660, 295 + i * 40, 300 - i * 45, 18);
  }) })),
  screen: once(() => {
    const map = canvas(1024, 640, (c) => {
      const g = c.createLinearGradient(0, 0, 1024, 640); g.addColorStop(0, "#141a22"); g.addColorStop(0.6, "#38261d"); g.addColorStop(1, "#ff5a00"); c.fillStyle = g; c.fillRect(0, 0, 1024, 640);
      c.fillStyle = "#fff"; c.beginPath(); c.roundRect(150, 80, 724, 440, 14); c.fill(); c.fillStyle = "#1b1e22"; c.fillRect(150, 100, 724, 40); c.fillStyle = "#e3e6ea";
      for (let i = 0; i < 7; i++) { c.fillRect(190, 180 + i * 45, 330 - (i % 3) * 50, 16); c.fillRect(620, 180 + i * 45, 70, 16); c.fillRect(740, 180 + i * 45, 95, 16); }
      c.fillStyle = "#ff5a00"; c.fillRect(740, 472, 95, 26); c.fillStyle = "rgba(255,255,255,.16)"; c.fillRect(0, 600, 1024, 40);
    });
    return new THREE.MeshStandardMaterial({ color: "#111", roughness: 0.12, emissive: "#fff", emissiveMap: map, emissiveIntensity: 0.95 });
  }),
  label: (text: string, band: string) => mat("#ffffff", 0.4, 0, { map: canvas(1024, 256, (c) => {
    c.fillStyle = "#f7f7f5"; c.fillRect(0, 0, 1024, 256); c.fillStyle = band; c.fillRect(0, 0, 1024, 60); c.fillRect(0, 226, 1024, 30);
    c.fillStyle = "#1b1e22"; c.font = "800 92px Arial"; c.textAlign = "center"; for (const x of [256, 768]) { c.fillText(text, x, 158, 440); c.fillRect(x - 130, 184, 260, 10); }
  }) }),
};
const paintLabel = once(() => T.label("PAINT", "#ff5a00")), mixLabel = once(() => T.label("PRIMER", "#1b1e22"));

const pallet = (w = 1.6, d = 1.1) => {
  const g = group();
  for (let i = 0; i < 6; i++) g.add(block(w, 0.03, d / 7.4, T.pallet(), 0, 0.185, -d / 2 + d / 14.8 + (i * (d - d / 7.4)) / 5, 0.004, 0.9));
  for (const z of [-1, 0, 1]) { g.add(block(w, 0.03, 0.12, T.pallet(), 0, 0.015, (z * (d - 0.12)) / 2, 0.004, 0.9)); for (const x of [-1, 0, 1]) g.add(block(0.16, 0.14, 0.12, T.pallet(), (x * (w - 0.16)) / 2, 0.1, (z * (d - 0.12)) / 2, 0.006, 0.9)); }
  return g;
};
const strap = (w: number, h: number, d: number, x: number, y: number, z: number) => box(w, h, d, M.plastic, x, y, z, 0.003);

function walls() {
  const g = group(pallet(1.7, 1.15));
  for (let y = 0; y < 3; y++) for (let x = 0; x < 2; x++) for (let z = 0; z < 2; z++) if (y < 2 || z === 0) g.add(block(0.82, 0.34, 0.54, T.concrete(), -0.42 + x * 0.84 + rnd(-0.01, 0.01), 0.375 + y * 0.345, -0.28 + z * 0.56 + rnd(-0.008, 0.008), 0.008, 1.3));
  // кирпич: ряды со сдвигом, как в пачке
  for (let y = 0; y < 5; y++) for (let x = 0; x < 4 - (y > 3 ? 2 : 0); x++) for (let z = 0; z < 2; z++) {
    if (y === 4 && z) continue;
    g.add(at(rot(block(0.36, 0.105, 0.17, T.bricks[Math.floor(rnd(0, 3.99))](), 0, 0, 0, 0.008, 2), 0, rnd(-0.03, 0.03)), -0.62 + x * 0.385 + (y % 2) * 0.05, 0.055 + y * 0.111, 0.76 + z * 0.185));
  }
  return g;
}
function mixes() {
  const g = group(pallet(1.6, 1.15));
  for (let y = 0; y < 4; y++) for (let i = 0; i < 2; i++) {
    if (y === 3 && i) continue;
    const bag = ready("bag", 1.06);
    bag.rotation.y = (y % 2 ? Math.PI : 0) + rnd(-0.04, 0.04);
    g.add(at(bag, -0.38 + i * 0.76, 0.2 + y * 0.235, rnd(-0.03, 0.03)));
  }
  const bucket = group(lathe([[0, 0.01], [0.2, 0.01], [0.215, 0.03], [0.25, 0.47], [0.27, 0.475], [0.27, 0.51], [0.255, 0.52]], T.whitePipe()), lathe([[0.272, 0.52], [0.268, 0.55], [0.24, 0.55], [0.23, 0.535], [0, 0.535]], M.accent));
  bucket.add(mesh(new THREE.CylinderGeometry(0.246, 0.226, 0.26, 48, 1, true), mixLabel(), 0, 0.24), rot(ring(0.262, 0.008, M.steel, 0, 0.49, 0, Math.PI), 1.9));
  return g.add(at(rot(bucket, 0, -1.02), 0.72, 0, 0.88));
}
function insulation() {
  const g = group(pallet(1.6, 1.15));
  for (let i = 0; i < 5; i++) g.add(block(1.5 + rnd(-0.02, 0.02), 0.155, 1.0, T.wool(), rnd(-0.01, 0.01), 0.28 + i * 0.16, 0, 0.03, 1.4));
  const film = box(1.56, 0.84, 1.06, T.film(), 0, 0.61, 0, 0.05);
  film.castShadow = false;
  g.add(film);
  for (const x of [-0.45, 0.45]) g.add(strap(0.05, 0.85, 1.075, x, 0.61, 0));
  // рулон: спираль на торце
  const spiral = new THREE.Shape(), turns = 7, R = 0.33;
  const pts: THREE.Vector2[] = [], back: THREE.Vector2[] = [];
  for (let i = 0; i <= 260; i++) { const a = (i / 260) * turns * Math.PI * 2, r = 0.07 + (R - 0.07) * (i / 260); pts.push(new THREE.Vector2(Math.cos(a) * (r + 0.031), Math.sin(a) * (r + 0.031))); back.unshift(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)); }
  spiral.setFromPoints([...pts, ...back]);
  for (const [x, y, z] of [[0, 1.4, -0.12]]) g.add(at(rot(mesh(new THREE.ExtrudeGeometry(spiral, { depth: 1.35, bevelEnabled: false, curveSegments: 4 }), T.membrane()), 0, Math.PI / 2), x - 0.675, y, z));
  for (const x of [-0.35, 0.35]) g.add(rot(cyl(0.364, 0.09, M.accent, x, 1.4, -0.12), 0, 0, Math.PI / 2));
  return g;
}
function pipes() {
  const g = group(), R = 0.155, kinds = [T.zinc, T.orangePipe, T.greyPipe, T.zinc, T.whitePipe];
  let n = 0;
  for (let row = 0; row < 4; row++) for (let i = 0; i < 5 - row; i++, n++) {
    const m = row < 2 ? (i < 3 - row ? T.zinc() : T.orangePipe()) : kinds[(n * 2) % 5]();
    g.add(pipe(R, m === T.zinc() ? 0.135 : 0.14, 1.9, m, (i - (4 - row) / 2) * 0.316, 0.2 + row * 0.27, -0.15 + rnd(-0.05, 0.05)));
    if (m === T.orangePipe()) g.add(at(rot(lathe([[0.15, 0], [0.178, 0.02], [0.178, 0.16], [0.155, 0.2]], m), Math.PI / 2), (i - (4 - row) / 2) * 0.316, 0.2 + row * 0.27, 0.65));
  }
  for (const z of [-0.8, 0.3]) g.add(block(1.75, 0.045, 0.12, T.pallet(), 0, 0.022, z, 0.004), box(0.05, 0.14, 0.12, M.dark, -0.86, 0.1, z), box(0.05, 0.14, 0.12, M.dark, 0.86, 0.1, z));
  // фитинги рядом с трубами
  const fit = (part: string, size: number, x: number, z: number, r: number) => g.add(at(rot(ready("fittings", size, part), 0, r), x, 0, z));
  fit("pvc_ball_valve", 0.42, 0.62, 1.12, 0.5); fit("pvc_connector_02", 0.3, 0.12, 1.2, 0.9); fit("pvc_connector_01", 0.36, -0.36, 1.12, -0.4); fit("garden_pipe_connector", 0.42, -0.85, 1.05, 0.3);
  return g;
}
function electric() {
  const reel = group();
  for (const z of [-0.48, 0.48]) {
    const s = Math.sign(z);
    const flange = mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.07, 64), T.drum(), 0, 0, z);
    reel.add(rot(flange, Math.PI / 2), ring(0.87, 0.018, M.steel, 0, 0, z + s * 0.03), rot(cyl(0.13, 0.02, M.steel, 0, 0, z + s * 0.04), Math.PI / 2), rot(cyl(0.075, 0.03, M.plastic, 0, 0, z + s * 0.045), Math.PI / 2));
    for (const y of [-0.5, 0.5]) reel.add(block(1.3, 0.13, 0.035, T.drum(), 0, y, z + s * 0.05, 0.005, 0.6));
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; reel.add(rot(cyl(0.022, 0.03, M.steel, Math.cos(a) * 0.38, Math.sin(a) * 0.38, z + s * 0.045, 0.022, 6), Math.PI / 2)); }
  }
  // витки кабеля
  const coil: number[][] = [], step = 0.0745;
  for (let i = 0; i < 12; i++) for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI; coil.push([0.63 + Math.sin(a) * 0.037, -0.445 + i * step + (1 - Math.cos(a)) * (step / 2)]); }
  reel.add(rot(lathe(coil, T.cable(), 72), Math.PI / 2));
  const top: number[][] = [];
  for (let i = 0; i < 7; i++) for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI; top.push([0.69 + Math.sin(a) * 0.037, -0.445 + i * step + (1 - Math.cos(a)) * (step / 2)]); }
  reel.add(rot(lathe([[0.63, -0.445], ...top, [0.63, 0.08]], T.cable(), 72), Math.PI / 2));
  reel.position.y = 0.89;
  // конец кабеля с жилами
  const g = group(reel, tube([[0.71, 0.75, 0.2], [0.82, 0.35, 0.25], [1.0, 0.06, 0.4], [1.25, 0.045, 0.75]], 0.037, T.cable()));
  ["#b8752f", "#2c62b8", "#d8c21c"].forEach((c, i) => g.add(tube([[1.24, 0.045, 0.74], [1.3, 0.05 + i * 0.015, 0.84 + i * 0.01], [1.33 + i * 0.035, 0.045, 0.95 - i * 0.02]], 0.011, mat(c, 0.4), 10)));
  return rot(group(rot(g, 0, 0.95)));
}
function finishing() {
  const g = group();
  for (let i = 0; i < 7; i++) g.add(at(rot(group(block(1.05, 0.03, 1.05, T.tileBody(), 0, 0, 0, 0.003), box(1.05, 0.016, 1.05, T.tile(), 0, 0.022, 0, 0.004)), 0, i === 6 ? 0.16 : rnd(-0.015, 0.015)), -0.28, 0.02 + i * 0.05, -0.25));
  for (let i = 0; i < 4; i++) g.add(at(rot(block(1.6, 0.04, 0.26, T.oak(), 0, 0, 0, 0.004, 0.7), 0, 0.02 * i), -0.2, 0.025 + i * 0.044, 0.56 + (i % 2) * 0.02));
  const can = group(lathe([[0, 0.02], [0.3, 0.02], [0.31, 0], [0.32, 0.015], [0.31, 0.035], [0.31, 0.66], [0.322, 0.675], [0.315, 0.695], [0.29, 0.695], [0.285, 0.67], [0.24, 0.665], [0.235, 0.68], [0, 0.68]], M.steel, 64));
  can.add(mesh(new THREE.CylinderGeometry(0.3125, 0.3125, 0.56, 64, 1, true), paintLabel(), 0, 0.35), at(rot(ring(0.33, 0.009, M.steel, 0, 0, 0, Math.PI), 2.0), 0, 0.56));
  g.add(at(rot(can, 0, -1.02), 0.78, 0, 0.36));
  const roller = group(rot(cyl(0.1, 0.55, T.fluff()), 0, 0, Math.PI / 2), rot(cyl(0.04, 0.57, M.plastic), 0, 0, Math.PI / 2), tube([[0.27, 0, 0], [0.36, 0, 0], [0.38, 0, 0.06], [0.37, 0.02, 0.22], [0.06, 0.05, 0.27], [0, 0.06, 0.34], [0, 0.07, 0.5]], 0.012, M.steel, 60), at(rot(lathe([[0, 0], [0.03, 0.01], [0.036, 0.12], [0.028, 0.24], [0.036, 0.36], [0.02, 0.4], [0, 0.4]], M.accent, 24), Math.PI / 2), 0, 0.07, 0.42));
  return g.add(at(rot(roller, 0, -0.5), -0.45, 0.47, -0.35));
}
function tools() {
  // каска: купол, рёбра, козырёк, ремень
  const dome: number[][] = [];
  for (let i = 0; i <= 24; i++) { const a = (i / 24) * (Math.PI / 2); dome.push([0.5 * Math.cos(a) ** 0.85, 0.47 * Math.sin(a)]); }
  const shell = group(lathe([[0.47, 0], [0.525, -0.01], [0.53, 0.02], [0.5, 0.035], ...dome.slice(2)], T.abs(), 72));
  for (const [z, r] of [[0, 0.028], [-0.12, 0.018], [0.12, 0.018]]) {
    const c: number[][] = [];
    for (let i = 3; i <= 21; i++) { const a = (i / 24) * Math.PI, y = 0.47 * Math.sin(a), k = Math.sqrt(Math.max(0, (0.5 * Math.abs(Math.cos(a)) ** 0.85) ** 2 - z * z)); c.push([Math.sign(Math.cos(a)) * k, y * (1 - z * z * 1.6) + 0.004, z]); }
    shell.add(tube(c, r, T.abs(), 60));
  }
  const brim = new THREE.Shape(); brim.absellipse(0.06, 0, 0.62, 0.5, -1.45, 1.45, false);
  shell.add(at(rot(mesh(new THREE.ExtrudeGeometry(brim, { depth: 0.012, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 3, curveSegments: 40 }), T.abs()), -Math.PI / 2, 0.09), 0.02, -0.01, 0));
  for (const s of [-1, 1]) shell.add(box(0.13, 0.06, 0.03, M.plastic, 0, 0.07, s * 0.5, 0.012));
  shell.scale.set(1.18, 1.12, 1);
  const drill = ready("drill", 1.32);
  return group(at(rot(shell, 0, -0.75), -0.45, 0.09, 0.42), at(rot(drill, 0, 0.35), 0.38, 0, -0.32));
}
function office() {
  const body = mat("#e9ebec", 0.42), panelM = mat("#2b2f35", 0.4);
  const printer = group(box(1.15, 0.36, 0.86, body, 0, 0.2, 0, 0.045), box(1.15, 0.16, 0.86, panelM, 0, 0.47, 0, 0.03), box(1.17, 0.11, 0.88, body, 0, 0.61, 0, 0.045), box(0.9, 0.09, 0.62, body, -0.06, 0.7, -0.08, 0.04));
  printer.add(box(0.76, 0.015, 0.3, panelM, -0.05, 0.44, 0.45, 0.005), box(0.64, 0.008, 0.36, M.paper, -0.05, 0.455, 0.44, 0.002), box(0.9, 0.09, 0.02, panelM, 0, 0.1, 0.425, 0.01), box(0.3, 0.02, 0.02, M.alu, 0, 0.12, 0.44, 0.008));
  printer.add(at(rot(group(box(0.3, 0.02, 0.18, panelM, 0, 0, 0, 0.01), box(0.17, 0.004, 0.11, T.screen(), -0.04, 0.012, 0, 0.002), cyl(0.018, 0.012, M.accent, 0.1, 0.012, 0)), 0.55), 0.38, 0.6, 0.47));
  // ноутбук: алюминиевый корпус, клавиши, светящийся экран
  const lap = group(box(1.0, 0.035, 0.68, M.alu, 0, 0.02, 0, 0.016), box(0.86, 0.004, 0.32, M.plastic, 0, 0.037, -0.1, 0.002), box(0.3, 0.003, 0.19, M.steel, 0, 0.038, 0.2, 0.001));
  const keys = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.01, 0.05), M.dark, 70), k = new THREE.Matrix4();
  for (let i = 0; i < 70; i++) keys.setMatrixAt(i, k.makeTranslation(-0.39 + (i % 14) * 0.06, 0.043, -0.22 + Math.floor(i / 14) * 0.06));
  lap.add(keys);
  const lid = group(box(1.0, 0.66, 0.018, M.alu, 0, 0.33, 0, 0.008), box(0.97, 0.63, 0.006, M.plastic, 0, 0.33, 0.009, 0.003), mesh(new THREE.PlaneGeometry(0.92, 0.575), T.screen(), 0, 0.337, 0.0135));
  lap.add(at(rot(lid, -0.32), 0, 0.035, -0.33), rot(cyl(0.012, 0.7, M.plastic, 0, 0.035, -0.33), 0, 0, Math.PI / 2));
  return group(at(printer, -0.42, 0, -0.45), at(rot(lap, 0, 0.3), 0.6, 0, 0.62));
}

/** Порядок совпадает с категориями в content/categories.ts */
export const goods = {
  "steny-i-kladka": () => bake(walls()),
  "suhie-smesi-i-himiya": () => bake(mixes()),
  "uteplenie-i-gidroizolyaciya": () => bake(insulation()),
  "inzhenernye-sistemy": () => bake(pipes()),
  "elektrika-i-osveschenie": () => bake(electric()),
  otdelka: () => bake(finishing()),
  "instrument-i-specodezhda": () => bake(tools()),
  "orgtehnika-i-kompyutery": () => bake(office()),
};

/** Места товаров в кузове: x, z, размер, поворот. Порядок тот же, что у words в content/ru.ts и uz.ts */
const LOAD: [keyof typeof goods, number, number, number, number][] = [
  ["steny-i-kladka", -2.8, -0.45, 0.78, 0], ["inzhenernye-sistemy", -1.3, -0.5, 0.86, 0], ["elektrika-i-osveschenie", 0.12, -0.5, 0.78, 0], ["uteplenie-i-gidroizolyaciya", 1.38, -0.5, 0.82, 0],
  ["instrument-i-specodezhda", -2.75, 0.72, 0.6, 0], ["otdelka", -1.35, 0.72, 0.62, 0], ["suhie-smesi-i-himiya", 0.05, 0.5, 0.6, 0], ["orgtehnika-i-kompyutery", 1.4, 0.68, 0.66, 0],
];

export async function truck(pause: () => Promise<unknown> = async () => {}) {
  const { body, wheels } = await truckParts(pause);
  const items: THREE.Group[] = [];
  for (const [key, x, z, size, turn] of LOAD) {
    await pause();
    const item = goods[key]();
    item.scale.setScalar(size);
    item.rotation.y = turn;
    const wrap = group(item);
    // Мелкие товары переднего ряда стоят на коробках, чтобы их было видно над бортом
    if (key === "instrument-i-specodezhda" || key === "orgtehnika-i-kompyutery" || key === "otdelka") {
      item.position.y = 0.4;
      for (const s of [-1, 1]) { const b = ready("box", 0.66); b.scale.y = 0.4 / 0.43; b.rotation.y = Math.PI / 2 * (s > 0 ? 1 : -1); wrap.add(at(group(b), s * 0.34, 0, 0)); }
    }
    items.push(at(wrap, x, DECK, z));
  }
  body.add(...items);
  return { root: group(body, ...wheels), body, wheels, items };
}

/** Новая коробка с наклейкой */
const carton = (w: number, h: number, d: number) => {
  const g = group(block(w, h, d, T.kraft(), 0, h / 2, 0, 0.02, 0.8), box(w + 0.006, 0.012, 0.2, T.tape(), 0, h - 0.002, 0, 0.004), box(w + 0.006, h * 0.24, 0.2, T.tape(), 0, h * 0.885, 0, 0.003));
  return g.add(mesh(new THREE.PlaneGeometry(w * 0.56, w * 0.28), T.sticker(), -w * 0.12, h * 0.42, d / 2 + 0.004), mesh(new THREE.BoxGeometry(w * 0.985, 0.004, 0.012), M.dark, 0, h + 0.003, 0));
};
const sheet = once(() => mat("#ffffff", 0.85, 0, { map: canvas(768, 1024, (c) => {
  c.fillStyle = "#fbfaf7"; c.fillRect(0, 0, 768, 1024); c.fillStyle = "#1b1e22"; c.fillRect(70, 80, 300, 34); c.fillStyle = "#ff5a00"; c.fillRect(70, 130, 120, 10);
  for (let i = 0; i < 9; i++) { c.fillStyle = "#ff5a00"; c.fillRect(70, 205 + i * 68, 26, 26); c.fillStyle = "#8b929b"; c.fillRect(125, 210 + i * 68, 330 - (i % 3) * 60, 15); c.fillRect(560, 210 + i * 68, 110, 15); c.fillStyle = "#e2e5e8"; c.fillRect(70, 248 + i * 68, 620, 2); }
}) }));
const paper = () => group(box(1.5, 0.012, 2, M.paper, 0, 0, 0, 0.004), at(rot(mesh(new THREE.PlaneGeometry(1.49, 1.99), sheet()), -Math.PI / 2), 0, 0.0075, 0));
const stand = (o: THREE.Object3D) => { const g = group(o); o.rotation.x = 1.15; o.position.y = 1; return g; };

/** Картинки для шагов и для блока «Один вместо десяти» */
export const props = {
  "step-1": () => stand(group(block(1.75, 0.05, 2.35, T.oak(), 0, -0.04, 0, 0.02, 0.5), paper(), box(0.62, 0.05, 0.2, M.chrome, 0, 0.03, -1, 0.02), rot(cyl(0.035, 0.5, M.chrome, 0, 0.07, -1.05), 0, 0, Math.PI / 2))),
  "step-2": () => {
    const lens = group(ring(0.46, 0.045, M.chrome), rot(cyl(0.44, 0.03, new THREE.MeshPhysicalMaterial({ color: "#e4eef6", roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.3 })), Math.PI / 2), rot(cyl(0.05, 0.16, M.chrome, 0.38, -0.38), 0, 0, Math.PI / 4), rot(cyl(0.075, 0.72, M.plastic, 0.68, -0.68), 0, 0, Math.PI / 4));
    return group(carton(1.6, 1.25, 1.35), at(lens, 0.42, 1.05, 0.98));
  },
  "step-3": () => {
    const seal = group(cyl(0.26, 0.012, M.accent, 0.4, 0.012, 0.65), rot(ring(0.2, 0.012, M.accentDark, 0.4, 0.02, 0.65), Math.PI / 2));
    const pen = group(cyl(0.05, 1.0, paint("#16181b")), cyl(0.05, 0.05, M.chrome, 0, -0.1, 0, 0.053), rot(cyl(0.05, 0.2, M.chrome, 0, -0.6, 0, 0.008), Math.PI), box(0.02, 0.4, 0.02, M.chrome, 0.06, 0.28), cyl(0.05, 0.03, M.chrome, 0, 0.5));
    pen.rotation.z = 0.55;
    return stand(group(paper(), seal, at(pen, -0.35, 0.72, 0.62)));
  },
  "step-4": async () => (await truck()).root,
  one: () => {
    const g = group(carton(2.0, 1.6, 1.7));
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + 0.2; g.add(at(rot(ready("box", 0.72), 0, -a + rnd(0, 2)), Math.cos(a) * 2.2, 0, Math.sin(a) * 2.2)); }
    return g;
  },
};

/** Свет, общий для живой сцены и картинок */
export function addLights(scene: THREE.Scene, shadow = 1024) {
  const key = new THREE.DirectionalLight("#fff6ea", 2.6);
  key.position.set(4, 9, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(shadow, shadow);
  key.shadow.radius = 4;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -6.5, right: 6.5, top: 5.5, bottom: -4, near: 1, far: 26 });
  const rim = new THREE.DirectionalLight("#ffd2ad", 1.2);
  rim.position.set(-7, 4, -6);
  scene.add(key, rim);
}
