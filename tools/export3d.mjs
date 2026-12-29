// Выгружает 3D-модели для Blender в .story-frames/glb: node tools/export3d.mjs [имена]
// Дальше их снимают tools/goods.py (картинки товаров) и tools/truck.py (ролик с грузовиком).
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
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
globalThis.NO_BAKE = true; globalThis.CAB_PX = 4096;
const { goods, props, loadModels, truck: build, T } = await import("/tools/three/models.ts");
const { T: T2 } = await import("/tools/three/truck.ts");
const { M } = await import("/tools/three/kit.ts");
try {
const name = (m, n) => { m.name = n; };
for (const [k, m] of Object.entries(M)) name(m, k);
for (const [k, f] of [...Object.entries(T), ...Object.entries(T2)]) { if (k === "label") continue; if (Array.isArray(f)) f.forEach((g, i) => name(g(), k + i)); else name(f(), k); }
await loadModels("/tools/three/models/");
const only = ${JSON.stringify(process.argv.slice(2))};
const truck = async () => { const t = await build(); t.body.name = "body"; t.wheels.forEach((w, i) => { w.name = "wheel" + i; }); t.items.forEach((w, i) => { w.name = "item" + i; }); return t.root; };
for (const [name, make] of Object.entries({ ...goods, ...props, truck })) {
  if (name === "step-4" || (only.length && !only.includes(name))) continue;
  const o = await make(), inst = [];
  // имя материала: по нему tools/*.py подбирает настоящий материал
  o.traverse((x) => { if (x.isInstancedMesh) inst.push(x); if (x.isMesh) { const m = x.material; if (!m.name) m.name = m.map && m.roughnessMap ? "cab" : m.map ? "print" : m.transparent ? "lens" : m.clearcoat ? "paint" : "own"; if (m.name === "cab" && m.bumpMap) { m.emissiveMap = m.bumpMap; m.emissive.set("#fff"); m.alphaTest = 0; m.transparent = true; } } }); // рельеф кабины едет в Blender на месте свечения
  for (const x of inst) { const m = new THREE.Matrix4(); for (let i = 0; i < x.count; i++) { x.getMatrixAt(i, m); const k = new THREE.Mesh(x.geometry, x.material); m.decompose(k.position, k.quaternion, k.scale); x.parent.add(k); } x.removeFromParent(); }
  const buf = await new GLTFExporter().parseAsync(o, { binary: true, maxTextureSize: 4096 });
  await fetch("/save/" + name, { method: "POST", body: buf });
}
await fetch("/done", { method: "POST" });
} catch (e) { await fetch("/done", { method: "POST", body: String(e.stack) }); }
</script>`;

const server = createServer((req, res) => {
  const chunks = [];
  req.on("data", (c) => chunks.push(c)).on("end", () => {
    if (req.url === "/") return res.setHeader("content-type", "text/html").end(page);
    if (req.url === "/done") { res.end(); const err = Buffer.concat(chunks).toString(); if (err) console.error(err); child.kill(); server.close(); process.exit(err ? 1 : 0); }
    if (req.url.startsWith("/save/")) { const f = `.story-frames/glb/${path.basename(req.url)}.glb`; const b = Buffer.concat(chunks); writeFileSync(f, b); console.log(f, Math.round(b.length / 1024) + " КБ"); return res.end(); }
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
