// Рендер полёта для главной и сборка ролика для сайта. Нужны ffmpeg, Blender 4.5 и видеокарта NVIDIA RTX.
// BLENDER="путь к blender.exe" node tools/story.mjs [папка для исходных кадров]
// Прерванный рендер продолжается с того же места. Чтобы пересчитать всё, удалите папку с кадрами.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { story } from "../content/story.ts";

const src = path.resolve(process.argv[2] ?? ".story-frames");
const moments = [6, 11, 31, 50, 66, 81, 100]; // проценты для картинок сцен
for (const [kind, set, width, m, w, size] of [["pc", story.desktop, 1920, "", 1600, "1440:810"], ["phone", story.phone, 864, "m", 864, "640:1280"]]) {
  const dir = path.join(src, kind), out = `public${set.src.split("?")[0]}`, have = () => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".png")).length : 0);
  if (have() < set.frames) {
    if (!process.env.BLENDER) throw Error("Укажите путь к Blender в переменной BLENDER");
    spawnSync(process.env.BLENDER, ["-b", "--factory-startup", "-P", "tools/story.py", "--", kind, dir, width, set.frames, 56].map(String), { stdio: ["ignore", "ignore", "inherit"] });
    if (have() < set.frames) throw Error(`Рендер не закончен: ${have()} из ${set.frames}`);
  }
  mkdirSync("public/3d/story", { recursive: true });
  const file = (i) => path.join(dir, `${String(i).padStart(3, "0")}.png`);
  // Ключевой кадр каждые 12: перемотка в любое место быстрая, а файл небольшой
  execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", "30", "-i", path.join(dir, "%03d.png"), "-frames:v", set.frames, "-c:v", "libx264", "-preset", "veryslow", "-crf", 31, "-g", 12, "-keyint_min", 12, "-sc_threshold", 0, "-bf", 0, "-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-vf", `scale=${size}:flags=lanczos:out_color_matrix=bt709:out_range=tv`, "-movflags", "+faststart", "-an", out].map(String));
  await Promise.all(moments.map((p, i) => sharp(file(Math.round((p / 100) * (set.frames - 1)))).resize(w).webp({ quality: 74, effort: 6 }).toFile(`public/3d/story/${i + 1}${m}.webp`)));
  console.log(kind, set.frames, "кадров,", (statSync(out).size / 1048576).toFixed(1), "МБ");
}
