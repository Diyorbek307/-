import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { dictionaries } from "../content/index.ts";
import { answer } from "../src/lib/assistant.ts";
import { estimate, multiply } from "../src/lib/calc.ts";
import { contentMatches, safeFileName } from "../src/lib/fileCheck.ts";
import { allow } from "../src/lib/rateLimit.ts";
import { dateKey, nextNumber } from "../src/lib/storage.ts";
import { buildMessage, splitText } from "../src/lib/telegram.ts";
import { checkFileMeta, normalizePhone, parseRequest, validateRequest } from "../src/lib/validation.ts";

const valid = { phone: "+998 98 273 16 10", consent: true, comment: "Нужен цемент", items: [] };
const check = (patch: object, file = false) => validateRequest(parseRequest({ ...valid, ...patch }), file);

test("телефон", () => {
  for (const ok of ["+998 98 273 16 10", "998982731610", "98 273-16-10", "(98) 273 16 10"]) assert.equal(normalizePhone(ok), "+998982731610");
  for (const bad of ["", "+998 ", "+7 900 123 45 67", "98273161", "abc982731610"]) assert.equal(normalizePhone(bad), null);
});

test("обязательные поля", () => {
  assert.deepEqual(check({}), {});
  assert.equal(check({ comment: "" }).content, "content");
  assert.deepEqual(check({ comment: "" }, true), {});
  assert.deepEqual(check({ comment: "", items: [{ name: "Кирпич", qty: "", unit: "pcs" }] }), {});
  assert.equal(check({ consent: false }).consent, "consent");
  assert.equal(check({ consent: "true" }).consent, "consent");
});

test("позиции", () => {
  assert.equal(check({ items: [{ name: "", qty: "5" }] })["item-0-name"], "itemName");
  for (const qty of ["0", "-1", "abc", "1e5"]) assert.equal(check({ items: [{ name: "А", qty }] })["item-0-qty"], "itemQty");
  assert.deepEqual(check({ items: [{ name: "А", qty: "2,5" }] }), {});
  assert.equal(check({ items: Array(51).fill({ name: "А" }) }).content, "tooManyItems");
  assert.equal(parseRequest({ name: "А\nТелефон: 1" }).name, "А Телефон: 1");
});

test("файлы", () => {
  assert.equal(checkFileMeta({ name: "a.exe", size: 1 }), "fileType");
  assert.equal(checkFileMeta({ name: "pdf", size: 1 }), "fileType");
  assert.equal(checkFileMeta({ name: "a.pdf", size: 10 * 1024 * 1024 + 1 }), "fileSize");
  assert.equal(checkFileMeta({ name: "a.pdf", size: 0 }), "fileEmpty");
  assert.ok(contentMatches("a.PDF", Buffer.from("%PDF-1.7")));
  assert.ok(!contentMatches("a.pdf", Buffer.from("MZ программа")));
  assert.ok(!contentMatches("a.xlsx", Buffer.from("PK\x03\x04word/document.xml", "latin1")));
  assert.equal(safeFileName("../../спи<сок>.xlsx"), "__.._спи_сок_.xlsx");
});

test("номер: по порядку, без повторов, день по Самарканду", async () => {
  process.env.DATA_DIR = await mkdtemp(path.join(tmpdir(), "et-"));
  const day = new Date("2026-12-26T20:00:00Z"); // в Самарканде уже 27-е
  assert.equal(dateKey(day), "20261227");
  const numbers = await Promise.all(Array.from({ length: 12 }, () => nextNumber(day)));
  assert.equal(numbers[0], "ET-20261227-001");
  assert.equal(numbers[11], "ET-20261227-012");
  assert.equal(new Set(numbers).size, 12);
  assert.equal(await nextNumber(new Date("2026-12-28T10:00:00Z")), "ET-20261228-001");
  assert.equal(JSON.parse(await readFile(path.join(process.env.DATA_DIR, "counter.json"), "utf8")).count, 1);
});

test("ограничение частоты", () => {
  const t = 1e12;
  for (let i = 0; i < 5; i++) assert.ok(allow("x", 5, t + i));
  assert.ok(!allow("x", 5, t + 10));
  assert.ok(allow("x", 5, t + 11 * 60 * 1000));
});

test("сообщение", () => {
  const text = buildMessage("ET-1", parseRequest({ ...valid, items: [{ name: "Газоблок", qty: "10", unit: "m3" }, { name: "", qty: "" }] }), "uz");
  assert.match(text, /1\. Газоблок: 10 м³/);
  assert.match(text, /Телефон: \+998 98 273 16 10/);
  const long = Array(500).fill("строка с текстом").join("\n");
  assert.ok(splitText(long).every((p) => p.length <= 4000));
  assert.equal(splitText(long).join("\n"), long);
});

test("Render без диска: номера не начинаются заново с 001", async () => {
  const dir = process.env.DATA_DIR;
  delete process.env.DATA_DIR;
  process.env.RENDER = "true";
  assert.match(await nextNumber(new Date("2026-12-27T10:00:00Z")), /^ET-20261227-\d{6}$/);
  delete process.env.RENDER;
  process.env.DATA_DIR = dir;
});

test("мини-расчёт", () => {
  assert.deepEqual(estimate(0, 200, "10", "3", ""), { area: 30, amount: 6.3 });
  assert.deepEqual(estimate(1, 250, "10", "3", "4"), { area: 26, amount: 2785 });
  assert.deepEqual(estimate(2, 0, "4,5", "2", ""), { area: 9, amount: 9.9 });
  assert.equal(estimate(4, 0, "10", "3", "").amount, 11);
  assert.equal(estimate(0, 200, "", "3", "").amount, 0);
  assert.equal(estimate(0, 200, "2", "2", "9").amount, 0);
  assert.equal(estimate(5, 10, "10", "3", "").amount, 9); // штукатурка: 30 м² × 8,5 кг + 5 % = 267,75 кг
  assert.equal(multiply("40", "12", "10", "m"), 528);
  assert.equal(multiply("1", "25", "", "pcs"), 25);
  assert.equal(multiply("0,25", "3", "", "t"), 0.8);
  assert.equal(multiply("", "3", "5", "pcs"), 0);
});

test("помощник: список товаров", () => {
  const list = (s: string, lang: "ru" | "uz" = "ru") => answer(s, lang).items.map((i) => `${i.name}|${i.qty}|${i.unit}`);
  assert.deepEqual(list("газоблок 40 м3, кабель 200 м"), ["Газоблок|40|m3", "Кабель|200|m"]);
  assert.deepEqual(list("Нужен цемент М500 120 мешков и кирпич 5000 шт"), ["Цемент М500|120|bag", "Кирпич|5000|pcs"]);
  assert.deepEqual(list("ВВГнг 3х2,5 500 м"), ["ВВГнг 3х2,5|500|m"]);
  assert.deepEqual(list("плитка 600x300 45,5 м2"), ["Плитка 600x300|45.5|m2"]);
  assert.deepEqual(list("g'isht 3000 dona, kabel 200 m kerak", "uz"), ["Ğişt|3000|pcs", "Kabel|200|m"]);
});

test("помощник: вопросы", () => {
  for (const [lang, topics] of [["ru", [0, 3, 4, 5]], ["uz", [0, 3, 4, 5]]] as const) {
    const [why, pay, where, how] = dictionaries[lang].bot.chips.map((c) => answer(c, lang).topic);
    assert.deepEqual([how, why, pay, where], topics.map((faq) => ({ faq })));
    // Каждый вопрос из «Частых вопросов» помощник узнаёт
    dictionaries[lang].home.faq.forEach((f, faq) => assert.deepEqual(answer(f.q, lang).topic, { faq }, f.q));
  }
  assert.equal(answer("где вы находитесь", "ru").topic, "contacts");
  assert.deepEqual(answer("какой сегодня курс?", "ru"), { items: [] });
  assert.deepEqual(answer("сколько стоит кирпич?", "ru"), { topic: { faq: 3 }, items: [{ name: "Кирпич", qty: "", unit: "pcs" }] });
});
