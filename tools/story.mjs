// Рендер полёта для главной и упаковка кадров для сайта. Нужны Blender 4.5 и видеокарта NVIDIA RTX.
// BLENDER="путь к blender.exe" node tools/story.mjs [папка для исходных кадров]
// Прерванный рендер продолжается с того же места. Чтобы пересчитать всё, удалите папку с кадрами.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { story } from "../content/story.ts";

const src = path.resolve(process.argv[2] ?? ".story-frames");
const moments = [6, 11, 31, 50, 66, 81, 100]; // проценты для картинок сцен
for (const [kind, set, width, m, w] of [["pc", story.desktop, 1920, "", 1600], ["phone", story.phone, 864, "m", 864]]) {
  const dir = path.join(src, kind), out = `public${set.dir}`, have = () => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".png")).length : 0);
  if (have() < set.count) {
    if (!process.env.BLENDER) throw Error("Укажите путь к Blender в переменной BLENDER");
    spawnSync(process.env.BLENDER, ["-b", "--factory-startup", "-P", "tools/story.py", "--", kind, dir, width, set.count, 56].map(String), { stdio: ["ignore", "ignore", "inherit"] });
    if (have() < set.count) throw Error(`Рендер не закончен: ${have()} из ${set.count}`);
  }
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  mkdirSync("public/3d/story", { recursive: true });
  const file = (i) => path.join(dir, `${String(i).padStart(3, "0")}.png`), all = [...Array(set.count).keys()];
  for (let i = 0; i < all.length; i += 8) await Promise.all(all.slice(i, i + 8).map((n) => sharp(file(n)).webp({ quality: m ? 52 : 62, effort: 5, smartSubsample: true }).toFile(`${out}/${String(n).padStart(3, "0")}.webp`)));
  await Promise.all(moments.map((p, i) => sharp(file(Math.round((p / 100) * (set.count - 1)))).resize(w).webp({ quality: 74, effort: 6 }).toFile(`public/3d/story/${i + 1}${m}.webp`)));
  console.log(kind, set.count, "кадров,", (all.reduce((s, n) => s + statSync(`${out}/${String(n).padStart(3, "0")}.webp`).size, 0) / 1048576).toFixed(1), "МБ");
}
