import { units, type UnitId } from "../../content/units.ts";

// Общие правила для браузера и сервера. Сервер проверяет всё заново.

export const MAX_FILE = 10 * 1024 * 1024;
export const MAX_ITEMS = 50;
export const EXTENSIONS = ["xlsx", "xls", "pdf", "docx", "jpg", "jpeg", "png"] as const;

export type Item = { name: string; qty: string; unit: UnitId };
export type RequestData = {
  phone: string;
  name: string;
  company: string;
  city: string;
  comment: string;
  consent: boolean;
  items: Item[];
};
export type ErrorCode =
  | "phone" | "content" | "consent" | "itemName" | "itemQty" | "tooManyItems" | "tooLong"
  | "fileType" | "fileSize" | "fileEmpty" | "fileContent"
  | "form" | "rate" | "spam" | "delivery" | "network";
/** Ключ: имя поля, либо item-0-name / item-0-qty для строк списка */
export type FieldErrors = Record<string, ErrorCode>;

const LIMITS = { name: 100, company: 150, city: 100, comment: 2000 } as const;

/** Приводит номер к виду +998XXXXXXXXX или возвращает null */
export function normalizePhone(raw: string): string | null {
  if (/[^\d\s()+.\-]/.test(raw)) return null;
  let digits = raw.replace(/\D/g, "");
  if (digits.length === 9) digits = "998" + digits;
  return /^998\d{9}$/.test(digits) ? "+" + digits : null;
}

export function formatPhone(phone: string): string {
  return phone.replace(/^\+998(\d{2})(\d{3})(\d{2})(\d{2})$/, "+998 $1 $2 $3 $4");
}

export const extensionOf = (fileName: string) => fileName.split(".").pop()?.toLowerCase() ?? "";

export function checkFileMeta(file: { name: string; size: number }): ErrorCode | null {
  if (!(EXTENSIONS as readonly string[]).includes(extensionOf(file.name)) || !file.name.includes(".")) return "fileType";
  if (file.size === 0) return "fileEmpty";
  if (file.size > MAX_FILE) return "fileSize";
  return null;
}

const str = (v: unknown) =>
  typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim() : "";

/** Однострочное поле: переносы строк превращаются в пробел */
const line = (v: unknown) => str(v).replace(/\s+/g, " ");

/** Превращает любые входящие данные в RequestData. Пустые строки списка сохраняются, чтобы не сбить номера ошибок. */
export function parseRequest(input: unknown): RequestData {
  const o = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const rawItems = Array.isArray(o.items) ? o.items.slice(0, MAX_ITEMS + 1) : [];
  return {
    phone: line(o.phone),
    name: line(o.name),
    company: line(o.company),
    city: line(o.city),
    comment: str(o.comment),
    consent: o.consent === true,
    items: rawItems.map((raw) => {
      const i = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
      return {
        name: line(i.name),
        qty: line(i.qty),
        unit: units.find((u) => u.id === i.unit)?.id ?? "pcs",
      };
    }),
  };
}

export function validateRequest(data: RequestData, hasFile: boolean): FieldErrors {
  const errors: FieldErrors = {};
  if (!normalizePhone(data.phone)) errors.phone = "phone";
  for (const [key, max] of Object.entries(LIMITS)) {
    if (data[key as keyof typeof LIMITS].length > max) errors[key] = "tooLong";
  }
  data.items.forEach((item, i) => {
    if (item.qty && !item.name) errors[`item-${i}-name`] = "itemName";
    if (item.name.length > 200) errors[`item-${i}-name`] = "tooLong";
    if (item.qty && !(/^\d{1,9}([.,]\d{1,3})?$/.test(item.qty) && Number(item.qty.replace(",", ".")) > 0)) {
      errors[`item-${i}-qty`] = "itemQty";
    }
  });
  if (data.items.length > MAX_ITEMS) errors.content = "tooManyItems";
  else if (!hasFile && !data.comment && !data.items.some((i) => i.name || i.qty)) errors.content = "content";
  if (!data.consent) errors.consent = "consent";
  return errors;
}
