import { videoType } from "./video.ts";

/** Полёт камеры: ролик, который перематывается прокруткой вперёд и назад. Сначала лёгкий, потом его незаметно подменяет чёткий. */
export type FlightSet = { src: string; frames: number; version: number };
const FPS = 30;

export function createFlight(first: HTMLVideoElement, { src, frames, version }: FlightSet, onReady: () => void) {
  const stop = new AbortController(), urls: string[] = [], type = videoType(first);
  const sharp = first.cloneNode() as HTMLVideoElement;
  let now: HTMLVideoElement | undefined, want = 0, shown = -1, moved = 0, dead = false;

  /** Новая перемотка только после окончания прошлой: иначе они встают в очередь и картинка отстаёт */
  const seek = () => {
    if (!now || dead || now.seeking || want === shown) return;
    shown = want;
    now.currentTime = (want + 0.5) / FPS; // середина кадра, чтобы не попасть на соседний
  };
  const event = (el: HTMLVideoElement, name: string) => new Promise<void>((done) => el.addEventListener(name, () => done(), { once: true, signal: stop.signal }));

  /** Ролик скачивается целиком: тогда перемотка не ждёт сеть */
  const open = async (el: HTMLVideoElement, name: string) => {
    for (let attempt = 0; attempt < 3 && !dead; attempt++) {
      try {
        const r = await fetch(`${src}${name}.${type}.mp4?v=${version}`, { signal: stop.signal });
        if (!r.ok) throw 0;
        const url = URL.createObjectURL(await r.blob());
        urls.push(url);
        // Подмена посреди прокрутки даёт рывок, поэтому ждём остановки
        while (now && !dead && performance.now() - moved < 350) await new Promise((r) => setTimeout(r, 120));
        if (dead) return;
        const loaded = event(el, "loadeddata");
        el.muted = true;
        el.preload = "auto";
        el.src = url;
        el.load();
        await loaded;
        // Без короткого запуска iPhone не показывает кадры при перемотке
        await el.play().then(() => el.pause(), () => {});
        // Встаём на нужный кадр до показа, чтобы подмена была незаметной
        const ready = event(el, "seeked");
        shown = want;
        el.currentTime = (want + 0.5) / FPS;
        await ready;
        if (dead) return;
        now = el;
        el.addEventListener("seeked", seek, { signal: stop.signal });
        seek();
        return true;
      } catch { if (!dead) await new Promise((r) => setTimeout(r, 1500 * (attempt + 1))); }
    }
  };
  const start = async () => {
    if (await open(first, "-lite")) onReady();
    if (dead) return;
    sharp.style.zIndex = "-1"; // пока готовится, лежит под лёгким
    first.before(sharp);
    if (!(await open(sharp, ""))) return;
    onReady();
    sharp.style.zIndex = "";
    first.style.visibility = "hidden";
    first.removeAttribute("src"); // лёгкий больше не нужен, освобождаем память
    first.load();
    URL.revokeObjectURL(urls[0]);
  };
  start();

  return {
    /** p: доля полёта 0..1 */
    show(p: number) { want = Math.round(p * (frames - 1)); moved = performance.now(); seek(); },
    dispose() {
      dead = true; stop.abort(); sharp.remove(); first.style.visibility = "";
      for (const el of [first, sharp]) { el.removeAttribute("src"); el.load(); }
      urls.forEach((u) => URL.revokeObjectURL(u));
    },
  };
}
