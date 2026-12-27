const WINDOW = 10 * 60 * 1000;
const hits = new Map<string, number[]>();

/** true, если лимит не превышен. Счётчик живёт в памяти процесса. */
export function allow(key: string, max: number, now = Date.now()): boolean {
  for (const [k, times] of hits) if (now - times[times.length - 1] > WINDOW) hits.delete(k);
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW);
  if (recent.length >= max) return false;
  hits.set(key, [...recent, now]);
  return true;
}
