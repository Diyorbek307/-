import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rnd } from "./textures.ts";

// Общие детали для моделей: материалы, простые формы, загрузка готовых моделей.

export const mat = (color: string, roughness = 0.55, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
/** Автомобильная краска с лаком */
export const paint = (color: string, extra: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.06, ...extra });
/** Материал создаётся один раз, при первом обращении */
export const once = <T>(make: () => T) => { let v: T | undefined; return () => (v ??= make()); };

export const M = {
  white: mat("#eef0f1", 0.5),
  light: mat("#c9ced4"),
  grey: mat("#7f8791"),
  steel: mat("#c3c8ce", 0.26, 1),
  chrome: mat("#eceff2", 0.06, 1),
  alu: mat("#b5bac0", 0.38, 0.9),
  dark: mat("#22262b", 0.5),
  plastic: mat("#1a1c1f", 0.68),
  rubber: mat("#17181a", 0.88),
  chassis: mat("#16181b", 0.55, 0.3),
  accent: mat("#ff5a00", 0.42),
  accentDark: mat("#d94800", 0.5),
  paper: mat("#f6f5f1", 0.85),
};

export const group = (...children: THREE.Object3D[]) => { const g = new THREE.Group(); if (children.length) g.add(...children); return g; };
export const mesh = (geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
};
export const box = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, r = 0.02) =>
  mesh(new RoundedBoxGeometry(w, h, d, r > 0.025 ? 3 : 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m, x, y, z);
/** Брусок с фактурой: рисунок одного масштаба со всех сторон и со случайным сдвигом */
export const block = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, r = 0.015, scale = 1) => {
  const b = box(w, h, d, m, x, y, z, r), p = b.geometry.attributes.position, n = b.geometry.attributes.normal, uv = b.geometry.attributes.uv;
  const u0 = rnd(), v0 = rnd();
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const u = ax > ay && ax > az ? p.getZ(i) : p.getX(i), v = ay > ax && ay > az ? p.getZ(i) : p.getY(i);
    uv.setXY(i, u * scale + u0, v * scale + v0);
  }
  return b;
};
export const cyl = (r: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0, r2 = r, seg = 40) => mesh(new THREE.CylinderGeometry(r2, r, h, seg), m, x, y, z);
export const rot = <T extends THREE.Object3D>(o: T, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
export const at = <T extends THREE.Object3D>(o: T, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); return o; };
export const ring = (R: number, r: number, m: THREE.Material, x = 0, y = 0, z = 0, arc = Math.PI * 2) => mesh(new THREE.TorusGeometry(R, r, 10, 48, arc), m, x, y, z);
/** Тело вращения по точкам [радиус, высота] */
export const lathe = (points: number[][], m: THREE.Material, seg = 48) => mesh(new THREE.LatheGeometry(points.map(([a, b]) => new THREE.Vector2(a, b)), seg), m);
export const tube = (points: number[][], r: number, m: THREE.Material, seg = 40) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), seg, r, 10), m);
/** Труба вдоль оси z со стенкой и фаской */
export const pipe = (R: number, inner: number, length: number, m: THREE.Material, x: number, y: number, z = 0) => {
  const h = length / 2, b = Math.min(0.012, (R - inner) / 3);
  const p = rot(lathe([[inner, -h + b], [inner + b, -h], [R - b, -h], [R, -h + b], [R, h - b], [R - b, h], [inner + b, h], [inner, h - b], [inner, -h + b]], m), Math.PI / 2);
  return at(p, x, y, z);
};

/** Готовит материалы сцены по одному, отдавая ход странице: иначе она замирает на пару секунд */
export async function warm(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, pause: () => Promise<unknown>) {
  renderer.debug.checkShaderErrors = false; // чтение журнала ошибок заставляет ждать видеокарту
  const seen = new Set<THREE.Material>(), list: THREE.Mesh[] = [], maps = new Set<THREE.Texture>();
  scene.traverse((o) => { if (o instanceof THREE.Mesh && !seen.has(o.material)) { seen.add(o.material); list.push(o); } });
  for (const o of list) {
    const shell = o instanceof THREE.InstancedMesh ? new THREE.InstancedMesh(o.geometry, o.material, 1) : new THREE.Mesh(o.geometry, o.material);
    if (o instanceof THREE.InstancedMesh && o.instanceColor) (shell as THREE.InstancedMesh).setColorAt(0, new THREE.Color());
    shell.receiveShadow = o.receiveShadow;
    renderer.compile(shell, camera, scene);
    for (const m of Object.values(o.material)) if (m instanceof THREE.Texture) maps.add(m);
    await pause();
  }
  await renderer.compileAsync(scene, camera);
  for (const map of maps) { renderer.initTexture(map); await pause(); }
}

/** Склеивает неподвижные детали с одним материалом: видеокарте намного легче */
export function bake(root: THREE.Object3D) {
  if ((globalThis as { NO_BAKE?: boolean }).NO_BAKE) return root;
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert(), sets = new Map<THREE.Material, THREE.Mesh[]>();
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh || o.userData.keep || Array.isArray(o.material)) return;
    if (!(o.geometry.attributes.position.array instanceof Float32Array) || !o.geometry.attributes.uv) return;
    sets.set(o.material, [...(sets.get(o.material) ?? []), o]);
  });
  for (const [material, list] of sets) {
    if (list.length < 2) continue;
    const parts = list.map((o) => {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
      return g.applyMatrix4(inverse.clone().multiply(o.matrixWorld));
    });
    const merged = mesh(mergeGeometries(parts), material);
    list.forEach((o, i) => { o.removeFromParent(); parts[i].dispose(); });
    root.add(merged);
  }
  return root;
}

/** Жёлтый корпус дрели становится оранжевым, чёрные детали не меняются */
function toOrange(material: THREE.MeshStandardMaterial) {
  const map = material.map!, image = map.image as ImageBitmap;
  const el = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height }), c = el.getContext("2d")!;
  c.drawImage(image, 0, 0);
  const d = c.getImageData(0, 0, el.width, el.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const k = Math.min(1, Math.max(0, (Math.min(p[i], p[i + 1]) - p[i + 2] - 25) / 60)); p[i + 1] *= 1 - 0.44 * k; }
  c.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(el);
  Object.assign(t, { flipY: map.flipY, colorSpace: map.colorSpace, wrapS: map.wrapS, wrapT: map.wrapT, channel: map.channel });
  t.offset.copy(map.offset); t.repeat.copy(map.repeat); t.rotation = map.rotation;
  material.map = t;
}

// Готовые модели Poly Haven (лицензия CC0): мешок, коробка, дрель, фитинги
const files = ["bag", "box", "drill", "fittings"] as const;
const loaded: Record<string, THREE.Object3D> = {};
let loading: Promise<void> | undefined;
export const loadModels = (base = "/tools/three/models/") => (loading ??= (async () => {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  await Promise.all(files.map(async (f) => {
    const { scene } = await loader.loadAsync(`${base}${f}.glb`);
    scene.traverse((o) => { if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true; });
    if (f === "drill") scene.traverse((o) => { if (o instanceof THREE.Mesh) toOrange(o.material); });
    loaded[f] = scene;
  }));
})().catch((e) => { loading = undefined; throw e; }));

/** Копия готовой модели: стоит на y = 0, по центру, самая длинная сторона равна size */
export function ready(name: (typeof files)[number], size: number, part?: string) {
  const src = part ? loaded[name].getObjectByName(part)! : loaded[name];
  const o = src.clone();
  o.position.set(0, 0, 0);
  const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
  const k = size / Math.max(s.x, s.y, s.z), g = group(o);
  o.position.set(-c.x, -b.min.y, -c.z);
  g.scale.setScalar(k);
  return group(g);
}
