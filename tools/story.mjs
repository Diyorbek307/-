// Картинки сцен истории для показа без 3D: node tools/story.mjs [имена: 1 1m 2uz …]  →  public/3d/story
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

const browser = [process.env.BROWSER, "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe"].find((p) => p && existsSync(p));
const only = process.argv.slice(2), dir = "public/3d/story"; mkdirSync(dir, { recursive: true });
const tmp = mkdtempSync(path.join(tmpdir(), "story-"));
const { ru } = await import("../content/ru.ts"), { uz } = await import("../content/uz.ts");
// Моменты истории для неподвижных картинок
const moments = [0.93, 1.72, 2.6, 3.62, 4.84, 5.62, 7];
const page = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Roboto+Condensed:wght@800&display=block"><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/examples/":"/node_modules/three/examples/"}}</script><div id="h"></div><script type="module">
import { createStory } from "/src/three/story.ts"; import { loadModels } from "/src/three/models.ts";
try { await loadModels("/public/3d/models/"); const h = document.getElementById("h"), only = ${JSON.stringify(only)};
for (const [lang, text] of Object.entries(${JSON.stringify({ ru: ru.home.story, uz: uz.home.story })})) { await document.fonts.load('800 60px "Roboto Condensed"', text.sheet + text.rows.join("")); let s;
for (const [w, hh, end] of [[1440, 836, ""], [750, 1496, "m"]]) for (const [i, t] of ${JSON.stringify(moments)}.entries()) { if (lang === "uz" && i > 1) continue; const name = (i + 1) + (lang === "uz" ? "uz" : "") + end; if (only.length && !only.includes(name)) continue;
h.style.cssText = "width:" + w + "px;height:" + hh + "px"; s ??= await createStory(h, text, '"Roboto Condensed"'); s.resize(1); s.render(t);
const blob = await new Promise((d) => s.canvas.toBlob(d, "image/webp", 0.8)); await fetch("/save/" + name, { method: "POST", body: blob }); } s?.dispose(); }
await fetch("/done", { method: "POST" }); } catch (e) { await fetch("/done", { method: "POST", body: String(e.stack) }); }</script>`;
let child;
const server = createServer((req, res) => {
  const chunks = [];
  req.on("data", (c) => chunks.push(c)).on("end", () => {
    const body = Buffer.concat(chunks);
    if (req.url === "/") return res.setHeader("content-type", "text/html; charset=utf-8").end(page);
    if (req.url === "/done") { res.end(); const err = body.toString(); if (err) console.error(err); child.kill(); server.close(); process.exit(err ? 1 : 0); }
    if (req.url.startsWith("/save/")) { const f = `${dir}/${path.basename(req.url)}.webp`; writeFileSync(f, body); console.log(f, Math.round(body.length / 1024) + " КБ"); return res.end(); }
    const file = "." + path.posix.normalize(req.url);
    if (!existsSync(file)) return res.writeHead(404).end();
    if (file.endsWith(".glb")) return res.end(readFileSync(file));
    const code = readFileSync(file, "utf8");
    res.setHeader("content-type", "text/javascript").end(file.endsWith(".ts") ? stripTypeScriptTypes(code) : code);
  });
}).listen(0, "127.0.0.1", () => { child = spawn(browser, ["--headless=new", "--no-first-run", `--user-data-dir=${path.join(tmp, "p")}`, `http://127.0.0.1:${server.address().port}/`], { stdio: "ignore" }); });
setTimeout(() => { console.error("Не успели"); child?.kill(); process.exit(1); }, 110000).unref();
