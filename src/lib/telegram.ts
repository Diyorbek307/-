import { units } from "../../content/units.ts";
import { formatPhone, normalizePhone, type RequestData } from "./validation.ts";

export function buildMessage(number: string, d: RequestData, lang: string, fileName?: string): string {
  const line = (label: string, value: string) => (value ? [`${label}: ${value}`] : []);
  const items = d.items.filter((i) => i.name);
  return [
    `Новая заявка ${number}`,
    "",
    `Телефон: ${formatPhone(normalizePhone(d.phone) ?? d.phone)}`,
    ...line("Имя", d.name),
    ...line("Компания", d.company),
    ...line("Город", d.city),
    ...line("Файл", fileName ?? ""),
    ...(items.length ? ["", "Позиции:"] : []),
    ...items.map((i, n) => {
      const unit = units.find((u) => u.id === i.unit)?.ru ?? "";
      return `${n + 1}. ${i.name}: ${i.qty ? `${i.qty} ${unit}` : "количество не указано"}`;
    }),
    ...(d.comment ? ["", "Комментарий:", d.comment] : []),
    "",
    `Язык сайта: ${lang === "uz" ? "узбекский" : "русский"}`,
  ].join("\n");
}

/** Делит текст на части до max символов, по возможности по границам строк */
export function splitText(text: string, max = 4000): string[] {
  const parts: string[] = [];
  let rest = text;
  while (rest.length > max) {
    const cut = rest.lastIndexOf("\n", max);
    const at = cut > 0 ? cut : max;
    parts.push(rest.slice(0, at));
    rest = rest.slice(at).replace(/^\n/, "");
  }
  return [...parts, rest];
}

async function call(method: string, body: () => FormData, timeout: number): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  // TELEGRAM_API_URL нужен только для проверки без настоящего Telegram
  const base = process.env.TELEGRAM_API_URL || "https://api.telegram.org";
  let problem = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(`${base}/bot${token}/${method}`, { method: "POST", body: body(), signal: AbortSignal.timeout(timeout) });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; description?: string } | null;
      if (res.ok && json?.ok) return;
      problem = `${res.status} ${json?.description ?? ""}`;
      // Неверный токен или chat_id повтором не исправить
      if (res.status < 500 && res.status !== 429) break;
    } catch (e) {
      problem = (e as Error).name;
    }
    await new Promise((r) => setTimeout(r, 700));
  }
  throw new Error(`Telegram ${method}: ${problem}`);
}

export async function sendToTelegram(text: string, number: string, file: { name: string; bytes: Buffer } | null) {
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!process.env.TELEGRAM_BOT_TOKEN || !chatId) throw new Error("Не заполнены TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID в .env");

  // Короткая заявка уходит одним сообщением вместе с файлом, поэтому не может дойти наполовину.
  const single = file !== null && text.length <= 1024;
  if (file) {
    await call("sendDocument", () => {
      const f = new FormData();
      f.set("chat_id", chatId);
      f.set("caption", single ? text : `Файл к заявке ${number}`);
      f.set("document", new Blob([new Uint8Array(file.bytes)]), file.name);
      return f;
    }, 25_000);
  }
  if (single) return;
  for (const part of splitText(text)) {
    await call("sendMessage", () => {
      const f = new FormData();
      f.set("chat_id", chatId);
      f.set("text", part);
      return f;
    }, 10_000);
  }
}
