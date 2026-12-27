import * as THREE from "three";

// Фактуры рисуются кодом: бетон, кирпич, дерево, вата, металл. Скачивать картинки не нужно.

type Ctx = CanvasRenderingContext2D;
let seed = 7;
/** Случайные числа, одинаковые при каждом запуске */
export const rnd = (min = 0, max = 1) => { seed = (seed * 16807) % 2147483647; return min + (seed / 2147483647) * (max - min); };

export function canvas(w: number, h: number, draw: (c: Ctx) => void, color = true) {
  const el = Object.assign(document.createElement("canvas"), { width: w, height: h });
  draw(el.getContext("2d", { willReadFrequently: true })!); // рисуем процессором: иначе каждая загрузка в 3D ждёт видеокарту
  const t = new THREE.CanvasTexture(el);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const grey = (v: number, a = 1) => `rgba(${v},${v},${v},${a})`;
// Зерно считается один раз, потом просто накладывается: так в десятки раз быстрее
let noise: HTMLCanvasElement | undefined;
const grain = (c: Ctx, amount: number) => {
  if (!noise) {
    noise = Object.assign(document.createElement("canvas"), { width: 256, height: 256 });
    const n = noise.getContext("2d", { willReadFrequently: true })!, d = n.createImageData(256, 256);
    for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = rnd() > 0.5 ? 255 : 0; d.data[i + 3] = rnd(0, 255); }
    n.putImageData(d, 0, 0);
  }
  c.globalAlpha = amount / 110;
  for (let x = 0; x < c.canvas.width; x += 256) for (let y = 0; y < c.canvas.height; y += 256) c.drawImage(noise, x, y);
  c.globalAlpha = 1;
};
const spots = (c: Ctx, count: number, r0: number, r1: number, style: () => string) => {
  for (let i = 0; i < count; i++) { c.fillStyle = style(); c.beginPath(); c.ellipse(rnd(0, c.canvas.width), rnd(0, c.canvas.height), rnd(r0, r1), rnd(r0, r1), rnd(0, 3), 0, 7); c.fill(); }
};

/** Рельеф пористой поверхности */
export const pits = (pores: number, size: number) => canvas(256, 256, (c) => { c.fillStyle = grey(170); c.fillRect(0, 0, 256, 256); spots(c, pores, size * 0.4, size, () => grey(60, 0.7)); grain(c, 22); }, false);
/** Пористая или шершавая поверхность: цвет плюс рельеф */
export const rough = (base: string, pores: number, size: number, dark: number, light = 0.1) => ({
  map: canvas(256, 256, (c) => {
    c.fillStyle = base; c.fillRect(0, 0, 256, 256);
    spots(c, 40, 15, 50, () => grey(rnd() > 0.5 ? 255 : 60, light * 0.35));
    spots(c, pores, size * 0.4, size, () => grey(40, rnd(dark * 0.3, dark)));
    grain(c, 9);
  }),
  bumpMap: pits(pores, size),
});

const woodDraw = (base: string, planks: number) => (c: Ctx) => {
  const h = 512 / planks;
  for (let p = 0; p < planks; p++) {
    c.fillStyle = base; c.fillRect(0, p * h, 512, h);
    c.fillStyle = grey(rnd() > 0.5 ? 255 : 0, rnd(0.02, 0.12)); c.fillRect(0, p * h, 512, h);
    for (let i = 0; i < 26; i++) {
      const y = p * h + rnd(2, h - 2), a = rnd(1, 5);
      c.strokeStyle = `rgba(80,45,15,${rnd(0.06, 0.26)})`; c.lineWidth = rnd(0.5, 1.8); c.beginPath(); c.moveTo(0, y);
      c.bezierCurveTo(170, y + a, 340, y - a, 512, y); c.stroke();
    }
    c.fillStyle = "rgba(30,15,5,.85)"; c.fillRect(0, p * h, 512, 3);
  }
  grain(c, 7);
};
export const wood = (base: string, planks: number) => canvas(512, 512, woodDraw(base, planks));

/** Волокна минеральной ваты */
export const wool = (base: string) => canvas(256, 256, (c) => {
  c.fillStyle = base; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const x = rnd(0, 256), y = rnd(0, 256); c.strokeStyle = rnd() > 0.5 ? "rgba(255,248,215,.3)" : "rgba(110,75,20,.25)"; c.lineWidth = rnd(0.4, 1.3); c.beginPath(); c.moveTo(x, y); c.lineTo(x + rnd(-24, 24), y + rnd(-4, 4)); c.stroke(); }
});
/** Цинк с крупными кристаллами */
export const zinc = () => canvas(256, 256, (c) => {
  c.fillStyle = "#b4bac0"; c.fillRect(0, 0, 256, 256);
  spots(c, 420, 5, 18, () => grey(rnd() > 0.5 ? 235 : 130, 0.13)); grain(c, 5);
});
export const marble = () => canvas(512, 512, (c) => {
  c.fillStyle = "#eceae6"; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16; i++) {
    let x = rnd(0, 512), y = rnd(0, 512); c.strokeStyle = `rgba(110,108,112,${rnd(0.1, 0.4)})`; c.lineWidth = rnd(0.6, 3); c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k < 9; k++) { x += rnd(10, 60); y += rnd(-22, 40); c.lineTo(x, y); } c.stroke();
  }
});
/** Протектор: поперечные ламели и продольные канавки */
export const tread = () => canvas(256, 128, (c) => {
  c.fillStyle = "#fff"; c.fillRect(0, 0, 256, 128); c.fillStyle = "#000";
  for (const y of [30, 60, 90]) c.fillRect(0, y, 256, 7);
  for (let x = 0; x < 256; x += 32) { c.fillRect(x, 0, 9, 30); c.fillRect(x + 14, 97, 9, 31); c.fillRect(x + 7, 37, 5, 23); c.fillRect(x + 21, 67, 5, 23); }
}, false);
