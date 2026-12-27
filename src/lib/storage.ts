import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

const dataDir = () => path.resolve(/* turbopackIgnore: true */ process.env.DATA_DIR || "data");

/** Дата по времени Узбекистана в виде 20261227 */
export const dateKey = (now: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Samarkand" }).format(now).replaceAll("-", "");

let queue: Promise<unknown> = Promise.resolve();

/** Следующий номер ET-20261227-001. Счётчик лежит в data/counter.json и начинается заново каждый день. */
export function nextNumber(now = new Date()): Promise<string> {
  const job = queue.then(async () => {
    const date = dateKey(now);
    const file = path.join(dataDir(), "counter.json");
    try {
      // На Render папка стирается при каждом перезапуске, и номера пошли бы заново с 001
      if (process.env.RENDER && !process.env.DATA_DIR) throw new Error("на Render не подключён постоянный диск (DATA_DIR)");
      await mkdir(dataDir(), { recursive: true });
      const saved = await readFile(file, "utf8").then(JSON.parse, (e) => {
        if (e.code === "ENOENT") return null;
        throw e;
      });
      const count = saved?.date === date ? saved.count + 1 : 1;
      await writeFile(file + ".tmp", JSON.stringify({ date, count }));
      await rename(file + ".tmp", file);
      return `ET-${date}-${String(count).padStart(3, "0")}`;
    } catch (e) {
      // Диск недоступен (например, на бесплатном Render): берём случайные 6 цифр, чтобы номера не повторялись.
      console.error("Счётчик заявок недоступен:", (e as Error).message);
      return `ET-${date}-${String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, "0")}`;
    }
  });
  queue = job;
  return job;
}

/** Сохраняет заявку, которую не принял Telegram, в data/failed/<номер> */
export async function saveFailed(number: string, text: string, file: { name: string; bytes: Buffer } | null) {
  try {
    const dir = path.join(dataDir(), "failed", number);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, "zayavka.txt"), text);
    if (file) await writeFile(path.join(dir, "file-" + file.name), file.bytes);
    console.error(`Заявка ${number} не ушла в Telegram, копия: ${dir}`);
  } catch (e) {
    console.error(`Заявка ${number} не ушла в Telegram, копию сохранить не удалось:`, (e as Error).message);
  }
}
