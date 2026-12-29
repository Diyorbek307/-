// Рендер полёта для главной и сборка ролика для сайта. Нужны ffmpeg, Blender 4.5 и видеокарта NVIDIA RTX.
// BLENDER="путь к blender.exe" node tools/story.mjs [папка для исходных кадров]
// Прерванный рендер продолжается с того же места. Чтобы пересчитать всё, удалите папку с кадрами.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { story } from "../content/story.ts";
import { encode } from "./encode.mjs";

const src = path.resolve(process.argv[2] ?? ".story-frames");
const moments = [6, 11, 31, 50, 66, 81, 100]; // проценты для картинок сцен
for (const [kind, set, width, m, lite] of [["pc", story.desktop, 1920, "", 1440], ["phone", story.phone, 864, "m", 640]]) {
  const dir = path.join(src, kind), out = `public${set.src}`, have = () => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".png")).length : 0);
  if (have() < set.frames) {
    if (!process.env.BLENDER) throw Error("Укажите путь к Blender в переменной BLENDER");
    spawnSync(process.env.BLENDER, ["-b", "--factory-startup", "-P", "tools/story.py", "--", kind, dir, width, set.frames, 56].map(String), { stdio: ["ignore", "ignore", "inherit"] });
    if (have() < set.frames) throw Error(`Рендер не закончен: ${have()} из ${set.frames}`);
  }
  mkdirSync("public/3d/story", { recursive: true });
  const file = (i) => path.join(dir, `${String(i).padStart(3, "0")}.png`);
  // Лёгкий ролик показывается сразу, чёткий подменяет его, когда скачается. Ключевой кадр каждые 12: перемотка быстрая
  const base = { frames: path.join(dir, "%03d.png"), count: set.frames, gop: 12 };
  await encode({ ...base, out: out + "-lite", width: lite, av1: 50, h264: 31 });
  await encode({ ...base, out, width, av1: 33, h264: 25 });
  await Promise.all(moments.map((p, i) => sharp(file(Math.round((p / 100) * (set.frames - 1)))).webp({ quality: 82, effort: 6 }).toFile(`public/3d/story/${i + 1}${m}.webp`)));
}
