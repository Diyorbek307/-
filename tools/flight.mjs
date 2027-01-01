// Собирает ролик истории из кадров tools/flight.py: node tools/flight.mjs (нужен ffmpeg)
// После пересборки увеличьте version в content/story.ts
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { encode } from "./encode.mjs";

const out = "public/video/story", blur = {};
mkdirSync(out, { recursive: true });
for (const [kind, m, width] of [["pc", "", 1600], ["phone", "-m", 864]]) {
  const dir = `.story-frames/flight-${kind}`, files = readdirSync(dir).sort(), name = `${out}/flight${m}`;
  if (files.length !== 640) throw Error(`${dir}: ${files.length} кадров из 640`);
  await encode({ frames: `${dir}/%04d.png`, count: 640, out: name, width, av1: 34, h264: 24 });
  for (const [f, tag] of [[files[0], "start"], [files.at(-1), "end"]]) await sharp(`${dir}/${f}`).webp({ quality: 84 }).toFile(`${name}-${tag}.webp`);
  // Крошечная размытая копия прямо в странице: видна, пока качается чёткая картинка
  blur[kind] = `data:image/webp;base64,${(await sharp(`${dir}/${files[0]}`).resize(24).webp({ quality: 40 }).toBuffer()).toString("base64")}`;
}
writeFileSync("content/story-blur.ts", `// Создаёт tools/flight.mjs, руками не менять\nexport const blur = ${JSON.stringify(blur, null, 2)};\n`);
