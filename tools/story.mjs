// Рендер полёта для главной и картинки семи сцен для сайта. Нужны Blender 4.5 и видеокарта NVIDIA RTX.
// BLENDER="путь к blender.exe" node tools/story.mjs [папка для исходных кадров]
// Прерванный рендер продолжается с того же места. Чтобы пересчитать всё, удалите папку с кадрами.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const src = path.resolve(process.argv[2] ?? ".story-frames");
const blur = {};
const moments = [6, 11, 31, 50, 66, 81, 100]; // проценты для картинок сцен
for (const [kind, frames, width, m] of [["pc", 240, 1920, ""], ["phone", 160, 864, "m"]]) {
  const dir = path.join(src, kind), have = () => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".png")).length : 0);
  if (have() < frames) {
    if (!process.env.BLENDER) throw Error("Укажите путь к Blender в переменной BLENDER");
    spawnSync(process.env.BLENDER, ["-b", "--factory-startup", "-P", "tools/story.py", "--", kind, dir, width, frames, 56].map(String), { stdio: ["ignore", "ignore", "inherit"] });
    if (have() < frames) throw Error(`Рендер не закончен: ${have()} из ${frames}`);
  }
  mkdirSync("public/3d/story", { recursive: true });
  const file = (i) => path.join(dir, `${String(i).padStart(3, "0")}.png`);
  await Promise.all(moments.map((p, i) => sharp(file(Math.round((p / 100) * (frames - 1)))).webp({ quality: 82, effort: 6 }).toFile(`public/3d/story/${i + 1}${m}.webp`)));
  // Крошечные размытые копии прямо в странице: видны, пока качается чёткая картинка
  blur[kind] = await Promise.all(moments.map(async (_, i) => `data:image/webp;base64,${(await sharp(`public/3d/story/${i + 1}${m}.webp`).resize(kind === "pc" ? 32 : 16).webp({ quality: 40 }).toBuffer()).toString("base64")}`));
}
writeFileSync("content/story-blur.ts", `// Создаёт tools/story.mjs, руками не менять\nexport const blur = ${JSON.stringify(blur, null, 2)};\n`);
