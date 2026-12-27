import { extensionOf } from "./validation.ts";

const starts = (b: Buffer, ...sig: number[]) => sig.every((v, i) => b[i] === v);

/** Проверяет, что содержимое файла соответствует расширению */
export function contentMatches(name: string, b: Buffer): boolean {
  const zip = starts(b, 0x50, 0x4b, 0x03, 0x04);
  switch (extensionOf(name)) {
    case "pdf": return b.subarray(0, 1024).includes("%PDF-");
    case "jpg":
    case "jpeg": return starts(b, 0xff, 0xd8, 0xff);
    case "png": return starts(b, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
    case "xls": return starts(b, 0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1);
    case "xlsx": return zip && b.includes("xl/workbook");
    case "docx": return zip && b.includes("word/document");
    default: return false;
  }
}

export function safeFileName(name: string): string {
  const ext = extensionOf(name);
  const base = name.slice(0, name.length - ext.length - 1).replace(/[^\p{L}\p{N} ._()-]/gu, "_").replace(/^\.+/, "_").slice(0, 80);
  return `${base || "file"}.${ext}`;
}
