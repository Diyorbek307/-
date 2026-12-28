/** Проигрывает готовые кадры полёта: любой момент по номеру кадра, вперёд и назад. */
export type FlightSet = { dir: string; count: number; version: number };

export function createFlight(canvas: HTMLCanvasElement, set: FlightSet, onReady: () => void) {
  const ctx = canvas.getContext("2d", { alpha: false })!, { count } = set;
  const files: (Blob | undefined)[] = Array(count), ready = new Map<number, ImageBitmap>(), busy = new Set<number>(), stop = new AbortController();
  let pos = 0, way = 1, dead = false, drawn = "";

  // Сначала редкие кадры по всей длине, потом всё чаще: полёт работает сразу, а плавность нарастает
  const order: number[] = [];
  for (const step of [16, 8, 4, 2, 1]) for (let i = 0; i < count; i += step) if (!order.includes(i)) order.push(i);
  if (!order.includes(count - 1)) order.unshift(count - 1);
  const first = order.filter((i) => i % 8 === 0 || i === count - 1).length;
  let next = 0, loaded = 0;
  const worker = async () => {
    while (!dead && next < count) {
      const i = order[next++];
      for (let attempt = 0; attempt < 3 && !files[i] && !dead; attempt++) {
        try {
          const r = await fetch(`${set.dir}/${String(i).padStart(3, "0")}.webp?v=${set.version}`, { signal: stop.signal });
          if (!r.ok) throw 0;
          files[i] = await r.blob();
        } catch { if (!dead) await new Promise((r) => setTimeout(r, 800 * (attempt + 1))); }
      }
      if (dead) return;
      loaded++;
      if (loaded === first) { await decode(nearest(Math.round(pos), (n) => !!files[n])); if (!dead && ready.size) onReady(); }
      fill();
    }
  };
  /** Ближайший к i кадр, для которого верно has */
  const nearest = (i: number, has: (n: number) => boolean) => { for (let d = 0; d < count; d++) { if (i - d >= 0 && has(i - d)) return i - d; if (i + d < count && has(i + d)) return i + d; } return -1; };
  const decode = async (i: number) => {
    if (i < 0 || ready.has(i) || busy.has(i) || !files[i]) return;
    busy.add(i);
    try { const b = await createImageBitmap(files[i]!); if (dead) b.close(); else { ready.set(i, b); draw(); } } catch { files[i] = undefined; } finally { busy.delete(i); }
  };
  /** Распаковываем только кадры рядом с текущим и редкие опорные, остальные освобождаем: иначе не хватит памяти телефона */
  const fill = () => {
    const at = Math.round(pos), a = at - (way > 0 ? 3 : 8), b = at + (way > 0 ? 8 : 3);
    for (const [i, bmp] of ready) if ((i < a - 3 || i > b + 3) && i % 24) { ready.delete(i); bmp.close(); }
    for (let d = 0; d <= 8 && busy.size < 5; d++) for (const i of [at + d * way, at - d * way]) if (i >= a && i <= b) decode(i);
    if (busy.size < 2) for (let i = 0; i < count; i += 24) if (!ready.has(i) && files[i]) { decode(i); break; }
  };
  const put = (b: ImageBitmap, alpha: number) => {
    const k = Math.max(canvas.width / b.width, canvas.height / b.height), w = b.width * k, h = b.height * k;
    ctx.globalAlpha = alpha;
    ctx.drawImage(b, (canvas.width - w) / 2, (canvas.height - h) * 0.6, w, h);
  };
  const draw = () => {
    if (dead) return;
    const lo = Math.floor(pos), mix = pos - lo, a = ready.get(lo), b = ready.get(lo + 1);
    const i = a ? lo : nearest(Math.round(pos), (n) => ready.has(n));
    if (i < 0) return;
    const key = `${i}:${a && b ? mix.toFixed(2) : 0}:${canvas.width}x${canvas.height}`;
    if (key === drawn) return;
    drawn = key;
    put(ready.get(i)!, 1);
    if (a && b && mix > 0.02) put(b, mix); // промежуток между кадрами
  };
  const resize = () => {
    const r = canvas.getBoundingClientRect(), k = Math.min(devicePixelRatio, 2, 1600 / Math.max(r.width, 1)), w = Math.round(r.width * k), h = Math.round(r.height * k);
    if (w && h && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; draw(); }
  };
  resize();
  for (let i = 0; i < 6; i++) worker();
  return {
    resize,
    /** p: доля полёта 0..1 */
    show(p: number) { const to = p * (count - 1); if (to !== pos) way = to > pos ? 1 : -1; pos = to; fill(); draw(); },
    dispose() { dead = true; stop.abort(); for (const b of ready.values()) b.close(); ready.clear(); files.length = 0; },
  };
}
