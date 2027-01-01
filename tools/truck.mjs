// Собирает ролик первого экрана из кадров tools/truck.py: node tools/truck.mjs (нужен ffmpeg)
// После пересборки увеличьте номер версии в src/components/HeroVideo.tsx
import { mkdirSync, readdirSync } from "node:fs";
import sharp from "sharp";
import { encode } from "./encode.mjs";
mkdirSync("public/video", { recursive: true });
for (const [dir, name, width] of [["truck-pc", "truck", 1600], ["truck-phone", "truck-m", 1080]]) {
  const files = readdirSync(`.story-frames/${dir}`).sort(), out = `public/video/${name}`;
  await encode({ frames: `.story-frames/${dir}/%04d.png`, count: files.length, out, width, av1: 32, h264: 23 });
  for (const [f, tag] of [[files[0], "start"], [files.at(-1), "end"]]) await sharp(`.story-frames/${dir}/${f}`).webp({ quality: 86 }).toFile(`${out}-${tag}.webp`);
}
