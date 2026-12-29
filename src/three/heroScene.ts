import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { addLights, loadModels, truck } from "./models.ts";
import { warm } from "./kit.ts";
import { DECK, WHEEL } from "./truck.ts";

export { loadModels };

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (t: number) => 1 - (1 - t) ** 4;
const easeInOut = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);
const bounce = (t: number) => (t < 0.62 ? (t / 0.62) ** 2 : 1 - 0.1 * Math.sin(((t - 0.62) / 0.38) * Math.PI));

const DROP = 0.25, STEP = 0.36, DRIVE = 3.6, END = 6.1;
/** Пропорции кадра. Картинка hero.webp снята той же камерой, поэтому подмена незаметна. */
export const FRAME = { width: 1452, height: 800 };

/** Въезжает картинка hero.webp (CSS), а здесь загрузка и короткая поездка. Потом сцена рисуется только при движении мыши, пальца или прокрутке. */
export async function startScene(holder: HTMLElement, still: boolean, poster?: (c: HTMLCanvasElement) => void): Promise<() => void> {
  const pause = () => new Promise((r) => setTimeout(r)); // отдаём ход странице между тяжёлыми шагами
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.NeutralToneMapping;
  holder.append(renderer.domElement);
  renderer.domElement.style.display = "block";

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;
  await pause();
  addLights(scene, innerWidth < 1024 ? 1024 : 2048);

  await pause();
  const { root, body, wheels, items } = await truck(pause);
  scene.add(root);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.5 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const dashes = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 0.01, 0.13), new THREE.MeshBasicMaterial({ color: "#aeb5bd" }), 24);
  scene.add(dashes);

  const camera = new THREE.PerspectiveCamera(26, 1, 0.5, 80);
  const target = new THREE.Vector3(0.3, 1.55, 0);
  const distance = 13.2;
  let yaw = 0, yawGoal = 0, pitch = 0, pitchGoal = 0, scroll = 0;
  let ready = false, frames = 0, slow = 0, quality = 2;
  let time = still ? END : 0, last = 0, frame = 0, visible = true, drag: number | null = null;
  const m = new THREE.Matrix4();
  // Грузовик при любом повороте остаётся в границах первого вида: не вылезает за край и не закрывает заголовок
  let zoom = 1, corners: THREE.Vector3[] = [], limit: number[] | null = null;
  const v = new THREE.Vector3();
  const extent = () => {
    const e = [0, 0, 0, 0];
    for (const c of corners) { v.copy(c).applyMatrix4(camera.matrixWorldInverse); const x = v.x / -v.z, y = v.y / -v.z; e[0] = Math.max(e[0], -x); e[1] = Math.max(e[1], x); e[2] = Math.max(e[2], -y); e[3] = Math.max(e[3], y); }
    return e;
  };
  const fit = () => {
    camera.updateMatrixWorld();
    const e = limit && extent(), k = e ? Math.min(1, ...e.map((x, i) => limit![i] / x)) : 1;
    if (camera.zoom !== zoom * k) { camera.zoom = zoom * k; camera.updateProjectionMatrix(); }
  };

  const draw = () => {
    const road = 26 * easeInOut(clamp((time - DRIVE) / (END - DRIVE)));
    for (const w of wheels) w.rotation.z = -road / WHEEL;
    let dip = 0;
    items.forEach((item, i) => {
      const t = clamp((time - DROP - i * STEP) / 0.62);
      item.visible = t > 0;
      item.position.y = DECK + 6 * (1 - bounce(t));
      item.rotation.y = (1 - easeOut(t)) * 1.4;
      if (t > 0.62 && t < 1) dip = Math.sin(((t - 0.62) / 0.38) * Math.PI) * 0.05;
    });
    const driving = time > DRIVE && time < END ? Math.sin(((time - DRIVE) / (END - DRIVE)) * Math.PI) : 0;
    body.position.y = -dip + Math.sin(time * 26) * 0.018 * driving;
    for (let i = 0; i < 24; i++) dashes.setMatrixAt(i, m.makeTranslation(((((i * 2.6 - road) % 62.4) + 62.4) % 62.4) - 31, 0.005, 2.7));
    dashes.instanceMatrix.needsUpdate = true;

    const a = 0.55 + yaw + scroll * 0.35, p = 0.3 + pitch;
    camera.position.set(Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p)).multiplyScalar(distance).add(target);
    camera.lookAt(target);
    fit();
    renderer.render(scene, camera);
  };

  const tick = (now: number) => {
    frame = 0;
    // Время настоящее: на слабом телефоне кадров меньше, но анимация не растягивается
    const dt = last ? (now - last) / 1000 : 0.016;
    if (last && ++frames === 12 && slow + dt > 0.6) { quality = 1; resize(); }
    slow += dt;
    last = now;
    if (time < END) time = Math.min(END, time + dt);
    const k = 1 - Math.exp(-dt * 7);
    yaw += (yawGoal - yaw) * k;
    pitch += (pitchGoal - pitch) * k;
    draw();
    if (time < END || Math.abs(yawGoal - yaw) + Math.abs(pitchGoal - pitch) > 0.001) wake();
    else last = 0;
  };
  const wake = () => { if (!frame && visible && ready) frame = requestAnimationFrame(tick); };

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = holder;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, quality));
    renderer.setSize(w, h);
    // --below: сколько холста ниже основного кадра, там только дорога и тень
    const full = h - (parseFloat(getComputedStyle(holder).getPropertyValue("--below")) || 0);
    camera.aspect = w / full;
    camera.zoom = zoom = Math.min(1, (camera.aspect * FRAME.height) / FRAME.width);
    camera.setViewOffset(w, full, 0, 0, w, h);
    if (ready) draw(); // до готовности рисовать рано: страница замрёт
  };

  const stop = new AbortController();
  const on = (el: EventTarget, type: string, fn: (e: PointerEvent) => void) => el.addEventListener(type, fn as EventListener, { signal: stop.signal, passive: true });
  on(holder, "pointerdown", (e) => { drag = e.clientX; holder.setPointerCapture(e.pointerId); });
  on(holder, "pointermove", (e) => {
    if (drag !== null) { yawGoal -= (e.clientX - drag) * 0.009; drag = e.clientX; wake(); }
  });
  for (const type of ["pointerup", "pointercancel"]) on(holder, type, () => { drag = null; });
  if (!still) {
    on(window, "pointermove", (e) => {
      if (e.pointerType !== "mouse" || drag !== null || !visible) return;
      pitchGoal = (e.clientY / innerHeight - 0.5) * 0.16;
      wake();
    });
    on(window, "scroll", () => {
      const r = holder.getBoundingClientRect();
      scroll = clamp((-r.top + 64) / r.height);
      wake();
    });
  }
  const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; last = 0; if (visible) wake(); });
  seen.observe(holder);
  const sized = new ResizeObserver(resize);
  sized.observe(holder);
  resize();
  // Сначала рисуем невидимый кадр со всеми товарами: видеокарта загружает фактуры. Потом включаем часы.
  await warm(renderer, scene, camera, pause);
  const start = time;
  time = END;
  draw();
  const { min, max } = new THREE.Box3().setFromObject(root);
  corners = [min.x, max.x].flatMap((x) => [min.y, max.y].flatMap((y) => [min.z, max.z].map((z) => new THREE.Vector3(x, y, z))));
  limit = extent().map((x) => x * 1.03);
  const gl = renderer.getContext();
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  time = start;
  dashes.visible = !poster;
  draw();
  poster?.(renderer.domElement);
  ready = true;
  wake();

  return () => {
    stop.abort();
    cancelAnimationFrame(frame);
    seen.disconnect();
    sized.disconnect();
    scene.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    pmrem.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
