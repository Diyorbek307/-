import { contentMatches, safeFileName } from "@/lib/fileCheck.ts";
import { allow } from "@/lib/rateLimit.ts";
import { nextNumber, saveFailed } from "@/lib/storage.ts";
import { buildMessage, sendToTelegram } from "@/lib/telegram.ts";
import { MAX_FILE, checkFileMeta, parseRequest, validateRequest, type ErrorCode, type FieldErrors } from "@/lib/validation.ts";

export const maxDuration = 60;

const fail = (status: number, error: ErrorCode, fields: FieldErrors = {}) =>
  Response.json({ ok: false, error, fields }, { status });

export async function POST(req: Request) {
  // Чужой сайт не может отправлять заявки из браузера посетителя
  if (req.headers.get("sec-fetch-site") === "cross-site") return fail(403, "spam");

  // На Render адрес посетителя передаёт Cloudflare, на своём сервере X-Real-IP ставит nginx (см. README)
  const ip = (process.env.RENDER && req.headers.get("cf-connecting-ip")) || req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",").pop()?.trim() || "unknown";
  if (!allow(`try:${ip}`, 30)) return fail(429, "rate");

  const length = Number(req.headers.get("content-length"));
  if (!length) return fail(411, "form");
  if (length > MAX_FILE + 512 * 1024) return fail(413, "fileSize", { file: "fileSize" });

  let form: FormData;
  let payload: Record<string, unknown>;
  try {
    form = await req.formData();
    payload = JSON.parse(String(form.get("data")));
    if (!payload || typeof payload !== "object") throw new Error();
  } catch {
    return fail(400, "form");
  }

  // Скрытое поле видят только роботы. Человек не успевает заполнить форму за 2 секунды.
  if (payload.website || !(Number(payload.elapsed) >= 2000)) return fail(400, "spam");

  const data = parseRequest(payload);
  const upload = form.get("file");
  const rawFile = upload instanceof File && upload.name ? upload : null;
  const errors = validateRequest(data, rawFile !== null);

  let file: { name: string; bytes: Buffer } | null = null;
  if (rawFile) {
    const metaError = checkFileMeta(rawFile);
    if (metaError) errors.file = metaError;
    else {
      const bytes = Buffer.from(await rawFile.arrayBuffer());
      if (contentMatches(rawFile.name, bytes)) file = { name: safeFileName(rawFile.name), bytes };
      else errors.file = "fileContent";
    }
  }
  if (Object.keys(errors).length) return fail(422, "form", errors);

  if (!allow(`send:${ip}`, 5)) return fail(429, "rate");

  const number = await nextNumber();
  const text = buildMessage(number, data, String(payload.lang), file?.name);
  try {
    await sendToTelegram(text, number, file);
  } catch (e) {
    console.error((e as Error).message);
    await saveFailed(number, text, file);
    return fail(502, "delivery");
  }
  return Response.json({ ok: true, number });
}
