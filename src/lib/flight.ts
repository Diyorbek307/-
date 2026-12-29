/** Полёт камеры: один ролик, который перематывается прокруткой вперёд и назад. */
export type FlightSet = { src: string; frames: number };
const FPS = 30;

export function createFlight(video: HTMLVideoElement, { src, frames }: FlightSet, onReady: () => void) {
  const stop = new AbortController();
  let url = "", want = 0, shown = -1, ready = false, dead = false;

  /** Новая перемотка только после окончания прошлой: иначе они встают в очередь и картинка отстаёт */
  const seek = () => {
    if (!ready || dead || video.seeking || want === shown) return;
    shown = want;
    video.currentTime = (want + 0.5) / FPS; // середина кадра, чтобы не попасть на соседний
  };
  const settled = () => { if (ready && !dead) { onReady(); seek(); } };
  video.addEventListener("seeked", settled, { signal: stop.signal });

  // Ролик скачивается целиком: тогда перемотка не ждёт сеть
  const load = async () => {
    for (let attempt = 0; attempt < 3 && !dead; attempt++) {
      try {
        const r = await fetch(src, { signal: stop.signal });
        if (!r.ok) throw 0;
        const file = await r.blob();
        if (dead) return;
        video.addEventListener("loadeddata", () => {
          // Без короткого запуска iPhone не показывает кадры при перемотке
          video.play().then(() => video.pause(), () => {}).finally(() => { ready = true; seek(); });
        }, { signal: stop.signal, once: true });
        video.muted = true;
        video.src = url = URL.createObjectURL(file);
        video.load();
        return;
      } catch { if (!dead) await new Promise((r) => setTimeout(r, 1500 * (attempt + 1))); }
    }
  };
  load();

  return {
    /** p: доля полёта 0..1 */
    show(p: number) { want = Math.round(p * (frames - 1)); seek(); },
    dispose() { dead = true; stop.abort(); video.removeAttribute("src"); video.load(); if (url) URL.revokeObjectURL(url); },
  };
}
