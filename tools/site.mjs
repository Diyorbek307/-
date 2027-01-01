// Собирает ролики истории из кадров tools/site.py: node tools/site.mjs (нужен ffmpeg)
// После пересборки увеличьте version в content/story.ts
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { encode } from "./encode.mjs";

const scenes = ["arrive", "lift", "grow", "done", "office"], out = "public/video/site", blur = { pc: [], phone: [] };
mkdirSync(out, { recursive: true });
for (const [kind, m, width] of [["pc", "", 1600], ["phone", "m", 864]]) for (const [i, scene] of scenes.entries()) {
  const dir = `.story-frames/site/${scene}-${kind}`, files = existsSync(dir) ? readdirSync(dir).sort() : [];
  if (files.length !== 120) throw Error(`${dir}: ${files.length} кадров из 120`);
  const name = `${out}/${i + 1}${m}`;
  await encode({ frames: `${dir}/%03d.png`, count: 120, out: name, width, av1: 34, h264: 24 });
  for (const [f, tag] of [[files[0], "start"], [files.at(-1), "end"]]) await sharp(`${dir}/${f}`).webp({ quality: 82 }).toFile(`${name}-${tag}.webp`);
  // Крошечная размытая копия прямо в странице: видна, пока качается чёткая картинка
  blur[kind].push(`data:image/webp;base64,${(await sharp(`${dir}/${files[0]}`).resize(24).webp({ quality: 40 }).toBuffer()).toString("base64")}`);
}
writeFileSync("content/story-blur.ts", `// Создаёт tools/site.mjs, руками не менять\nexport const blur = ${JSON.stringify(blur, null, 2)};\n`);
