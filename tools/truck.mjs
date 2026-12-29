// Собирает ролик первого экрана из кадров tools/truck.py: node tools/truck.mjs (нужен ffmpeg)
// После пересборки увеличьте номер версии в src/components/HeroVideo.tsx
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, statSync } from "node:fs";
import sharp from "sharp";
mkdirSync("public/video", { recursive: true });
for (const [dir, name, crf, width] of [["truck-pc", "truck", 27, 1600], ["truck-phone", "truck-m", 27, 960]]) {
  const files = readdirSync(`.story-frames/${dir}`).sort(), out = `public/video/${name}`;
  execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", "30", "-i", `.story-frames/${dir}/%04d.png`, "-c:v", "libx264", "-preset", "veryslow", "-crf", String(crf), "-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-vf", `scale=${width}:-2:flags=lanczos:out_color_matrix=bt709:out_range=tv`, "-movflags", "+faststart", "-an", out + ".mp4"]);
  for (const [f, tag] of [[files[0], "start"], [files.at(-1), "end"]]) await sharp(`.story-frames/${dir}/${f}`).webp({ quality: 80 }).toFile(`${out}-${tag}.webp`);
  for (const f of [".mp4", "-start.webp", "-end.webp"]) console.log(out + f, Math.round(statSync(out + f).size / 1024) + " КБ");
}
