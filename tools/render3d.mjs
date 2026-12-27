// Делает картинки public/3d/*.webp из 3D-моделей: node tools/render3d.mjs
// Только некоторые: node tools/render3d.mjs step-4 otdelka
// Нужен Microsoft Edge или Chrome (путь можно задать в переменной BROWSER).
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

const browser = [process.env.BROWSER, "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome"].find((p) => p && existsSync(p));
if (!browser) throw new Error("Не найден Edge или Chrome");

const page = `<!doctype html><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/examples/":"/node_modules/three/examples/"}}</script>
<script type="module">
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { startScene, FRAME } from "/src/three/heroScene.ts";
import { goods, props, addLights, loadModels } from "/src/three/models.ts";
try {
const S = 640, r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
r.setPixelRatio(1); r.setSize(S * 2, S * 2); r.shadowMap.enabled = true; r.toneMapping = THREE.NeutralToneMapping;
const env = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
await loadModels("/public/3d/models/");
const only = ${JSON.stringify(process.argv.slice(2))};
for (const [name, make] of Object.entries({ ...goods, ...props })) {
  if (only.length && !only.includes(name)) continue;
  const scene = new THREE.Scene(); scene.environment = env; scene.environmentIntensity = 0.45; addLights(scene, 2048);
  const o = await make(); scene.add(o);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.28 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), R = b.getSize(new THREE.Vector3()).length() / 2;
  const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
  cam.position.copy(c).add(new THREE.Vector3(0.62, 0.5, 1).normalize().multiplyScalar(R / Math.sin(12 * Math.PI / 180) * 0.92)); cam.lookAt(c);
  r.render(scene, cam);
  const out = Object.assign(document.createElement("canvas"), { width: S, height: S }), x = out.getContext("2d");
  x.imageSmoothingQuality = "high";
  // Кадр по размеру предмета, с небольшим полем
  const full = Object.assign(document.createElement("canvas"), { width: S * 2, height: S * 2 }), f = full.getContext("2d"); f.drawImage(r.domElement, 0, 0);
  const a = f.getImageData(0, 0, S * 2, S * 2).data; let x0 = S * 2, y0 = S * 2, x1 = 0, y1 = 0;
  for (let j = 0; j < S * 2; j += 2) for (let i = 0; i < S * 2; i += 2) if (a[(j * S * 2 + i) * 4 + 3] > 150) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
  const side = Math.max(x1 - x0, y1 - y0) * 1.08; x.drawImage(full, (x0 + x1 - side) / 2, (y0 + y1 - side) / 2, side, side, 0, 0, S, S);
  await fetch("/save/" + name, { method: "POST", body: await new Promise((d) => out.toBlob(d, "image/webp", 0.86)) });
}
if (!only.length || only.includes("hero")) {
  const holder = document.body.appendChild(document.createElement("div")); holder.style.cssText = "width:" + FRAME.width + "px;height:" + FRAME.height + "px";
  const blob = await new Promise((done) => startScene(holder, false, (c) => c.toBlob(done, "image/webp", 0.86)));
  await fetch("/save/hero", { method: "POST", body: blob });
}
await fetch("/done", { method: "POST" });
} catch (e) { await fetch("/done", { method: "POST", body: String(e.stack) }); }
</script>`;

const server = createServer((req, res) => {
  const chunks = [];
  req.on("data", (c) => chunks.push(c)).on("end", () => {
    if (req.url === "/") return res.setHeader("content-type", "text/html").end(page);
    if (req.url === "/done") { res.end(); const err = Buffer.concat(chunks).toString(); if (err) console.error(err); child.kill(); server.close(); process.exit(err ? 1 : 0); }
    if (req.url.startsWith("/save/")) { const f = `public/3d/${path.basename(req.url)}.webp`; const b = Buffer.concat(chunks); writeFileSync(f, b); console.log(f, Math.round(b.length / 1024) + " КБ"); return res.end(); }
    const file = "." + path.posix.normalize(req.url);
    if (!existsSync(file)) return res.writeHead(404).end();
    if (file.endsWith(".glb")) return res.end(readFileSync(file));
    const code = readFileSync(file, "utf8");
    res.setHeader("content-type", "text/javascript").end(file.endsWith(".ts") ? stripTypeScriptTypes(code) : code);
  });
}).listen(0, "127.0.0.1", () => {
  child = spawn(browser, ["--headless=new", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-first-run", `--user-data-dir=${mkdtempSync(path.join(tmpdir(), "r3d-"))}`, `http://127.0.0.1:${server.address().port}/`], { stdio: "ignore" });
});
let child;
setTimeout(() => { console.error("Не успели за 100 секунд"); child?.kill(); process.exit(1); }, 100000);
