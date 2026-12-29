// Обрезает снимки товаров из .story-frames/goods и кладёт в public/3d: node tools/goods.mjs
import { readdirSync } from "node:fs";
import sharp from "sharp";
const from = ".story-frames/goods/", OUT = 800;
await Promise.all(readdirSync(from).filter((f) => f.endsWith(".png")).map(async (f) => {
  const { data, info } = await sharp(from + f).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), { width: w, height: h } = info;
  let x0 = w, y0 = h, x1 = 0, y1 = 0; // сам предмет, без тени
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 200) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const s = Math.round(Math.max(x1 - x0, y1 - y0) * 1.1), left = Math.round((x0 + x1 - s) / 2), top = Math.round((y0 + y1 - s) / 2), out = Buffer.alloc(s * s * 4);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const X = x + left, Y = y + top; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
    const i = (Y * w + X) * 4, o = (y * s + x) * 4, edge = Math.min(1, Math.min(x, y, s - 1 - x, s - 1 - y) / (s * 0.24)); // тень плавно исчезает к краю
    data.copy(out, o, i, i + 3); const a = data[i + 3]; out[o + 3] = a > 200 ? a : 0.85 * a * edge * edge * (3 - 2 * edge);
  }
  const r = await sharp(out, { raw: { width: s, height: s, channels: 4 } }).resize(OUT, OUT).webp({ quality: 84, alphaQuality: 80 }).toFile(`public/3d/${f.replace("truck", "step-4").replace("png", "webp")}`);
  console.log(f, Math.round(r.size / 1024) + " КБ");
}));
