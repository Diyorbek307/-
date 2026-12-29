// Рисует Коробка, помощника в чате: node tools/mascot.mjs. Четыре кадра подряд: спокоен, моргнул, машет, рад.
// После изменений увеличьте ?v= в src/app/globals.css (.bot)
import sharp from "sharp";

const W = 48, H = 48, PAD = 2, hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const P = { // от тёмного к светлому
  o: ["#8f2c00", "#c94200", "#ff5a00", "#ff8a3d", "#ffc08a"], k: ["#7a5128", "#a87440", "#cc9558", "#e3b67d", "#f5d6a8"],
  g: ["#0d1015", "#1b1e22", "#2b3036", "#454d56", "#77818c"], w: ["#8d97a3", "#c3cad1", "#e6e9ec", "#ffffff", "#ffffff"], s: ["#0a1220", "#101c30", "#16263f", "#1e3454", "#2b4a75"] };
const B = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const make = () => {
  const g = Array.from({ length: H }, () => Array(W).fill(null));
  const put = (X, y, c) => { const x = X + PAD; if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = c; };
  /** Фигура: inside(x,y) и свет light(x,y) 0..1, тон выбирается с точечным переходом */
  const shape = (inside, pal, light) => { for (let y = 0; y < H; y++) for (let x = -PAD; x < W - PAD; x++) if (inside(x, y)) { const v = Math.max(0, Math.min(4.49, light(x, y) * 4 + (B[y % 4][(x + 4) % 4] / 16 - 0.5) * 0.55)); put(x, y, P[pal][Math.round(Math.min(4, v))]); } };
  const rr = (x0, y0, x1, y1, r) => (x, y) => { if (x < x0 || x > x1 || y < y0 || y > y1) return false; const dx = Math.max(x0 + r - x, x - (x1 - r), 0), dy = Math.max(y0 + r - y, y - (y1 - r), 0); return dx * dx + dy * dy <= r * r + 0.4; };
  const el = (cx, cy, rx, ry) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  const lit = (x0, y0, x1, y1, a = 0.88, b = 0.22) => (x, y) => a - (a - b) * (((x - x0) / (x1 - x0)) * 0.4 + ((y - y0) / (y1 - y0)) * 0.6);
  const art = (x, y, rows, map) => rows.forEach((r, j) => [...r].forEach((c, i) => map[c] && put(x + i, y + j, map[c])));
  const outline = (c = "#14100c") => { const add = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!g[y][x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => g[y + b]?.[x + a])) add.push([x - PAD, y]); add.forEach(([x, y]) => put(x, y, c)); };
  return { g, put, shape, rr, el, lit, art, outline };
};
const E = "#ffb27a", L = "#ff5a00", Wt = "#ffffff";
/** Глаза: open, blink, happy */
const face = (m, x, y, mood) => {
  const e = { open: ["##", "##", "##", "##"], blink: ["", "", "##", ""], happy: ["", ".#.", "#.#", ""] }[mood], c = { "#": Wt };
  m.art(x, y, e, c); m.art(x + (mood === "happy" ? 8 : 9), y, e, c); m.art(x + 4, y + 5, mood === "happy" ? ["#.#", "###"] : ["###"], { "#": L });
};
const legs = (m, a, b, y, pal) => { for (const x of [a, b]) { m.shape(m.rr(x, y, x + 4, y + 4, 0), pal, () => 0.4); m.shape(m.rr(x - 1, y + 4, x + 5, y + 6, 1), "g", (_, q) => 0.75 - (q - y - 4) * 0.2); } };
const arm = (m, x, y, up, side, pal) => { for (let i = 0; i < 6; i++) { const X = x + side * i * 0.8, Y = y + (up ? -i : i * 0.9); m.shape(m.rr(Math.round(X), Math.round(Y), Math.round(X) + 2, Math.round(Y) + 2, 0), pal, () => 0.5); } const X = Math.round(x + side * 5) , Y = Math.round(y + (up ? -7 : 6)); m.shape(m.rr(X - 1, Y - 1, X + 3, Y + 3, 1.4), "o", m.lit(X - 1, Y - 1, X + 3, Y + 3)); };
const mark = (m, x, y) => m.art(x, y, ["ddddd", ".....", "ooo..", ".....", "ddddd"], { d: "#1b1e22", o: L });

const draw = {
  box(mood = "open", wave = true) { const m = make(), { rr, el, lit } = m;
    legs(m, 14, 25, 38, "k"); arm(m, 6, 30, false, -1, "k"); arm(m, 35, 27, wave, 1, "k");
    m.shape(rr(8, 14, 35, 38, 1), "k", lit(8, 14, 35, 38, 0.86, 0.3));
    m.shape((x, y) => rr(8, 14, 35, 38, 1)(x, y) && x > 32, "k", () => 0.12); // боковая грань
    m.shape(rr(11, 17, 31, 29, 2.4), "s", lit(11, 17, 31, 29, 0.55, 0.05)); face(m, 16, 19, mood);
    m.shape(rr(11, 31, 20, 37, 0), "w", () => 0.7); mark(m, 12, 32); m.art(24, 32, ["##.#.##", "##.#.##", "##.#.##"], { "#": "#7a5128" });
    m.shape((x, y) => el(21.5, 14, 13, 11.5)(x, y) && y < 13, "o", lit(8, 2, 35, 14, 0.95, 0.3)); m.shape(rr(5, 12, 38, 14, 1), "o", (x, y) => 0.75 - (y - 12) * 0.22);
    m.shape((x, y) => Math.abs(x - 21.5) < 2.6 && y >= 2 && y < 12, "o", (x) => 0.98 - (x - 19) * 0.09); m.outline(); return m.g; },
};
const frames = [["open", false], ["blink", false], ["open", true], ["happy", true]].map(([mood, wave]) => draw.box(mood, wave)), K = 4;
const data = Buffer.alloc(W * frames.length * H * 4);
frames.forEach((g, f) => g.forEach((r, y) => r.forEach((c, x) => { if (c) data.set([...hex(c), 255], (y * W * frames.length + f * W + x) * 4); })));
const { size } = await sharp(data, { raw: { width: W * frames.length, height: H, channels: 4 } }).resize(W * frames.length * K, H * K, { kernel: "nearest" }).png({ palette: true, compressionLevel: 9 }).toFile("public/3d/bot.png");
console.log("public/3d/bot.png", Math.round(size / 1024) + " КБ");
