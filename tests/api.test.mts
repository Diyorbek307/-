// Проверяет приём заявок на собранном сайте с поддельным Telegram. Сначала выполните npm run build.
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtemp, readdir, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

const calls: { method: string; body: string }[] = [];
let mode: "ok" | "down" | "flaky" = "ok";
const telegram = createServer((req, res) => {
  const chunks: Buffer[] = [];
  req.on("data", (c) => chunks.push(c)).on("end", () => {
    calls.push({ method: req.url!.split("/").pop()!, body: Buffer.concat(chunks).toString("utf8") });
    const ok = mode === "ok" || (mode === "flaky" && calls.length > 1);
    res.writeHead(ok ? 200 : 502, { "content-type": "application/json" }).end(JSON.stringify({ ok }));
  });
});

const PORT = 3177;
const site = `http://localhost:${PORT}`;
let server: ChildProcess;
let dataDir = "";

before(async () => {
  await new Promise<void>((r) => telegram.listen(0, r));
  dataDir = await mkdtemp(path.join(tmpdir(), "et-api-"));
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
    stdio: "ignore",
    env: { ...process.env, DATA_DIR: dataDir, TELEGRAM_BOT_TOKEN: "test", TELEGRAM_CHAT_ID: "1", TELEGRAM_API_URL: `http://localhost:${(telegram.address() as AddressInfo).port}` },
  });
  for (let i = 0; i < 60; i++) {
    if (await fetch(`${site}/ru`).then((r) => r.ok, () => false)) return;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("Сайт не запустился");
});
after(() => { server.kill(); telegram.closeAllConnections(); telegram.close(); });

let ip = 0;
const good = { phone: "+998 98 273 16 10", comment: "Тест", consent: true, items: [], elapsed: 9000, lang: "ru", website: "" };
async function send(patch: object = {}, file?: File, headers: Record<string, string> = {}) {
  calls.length = 0;
  const body = new FormData();
  body.set("data", JSON.stringify({ ...good, ...patch }));
  if (file) body.set("file", file);
  const res = await fetch(`${site}/api/request`, { method: "POST", body, headers: { "x-real-ip": `10.0.0.${++ip}`, ...headers } });
  return { status: res.status, json: await res.json() };
}

test("заявка доходит, номера идут подряд", async () => {
  const a = await send();
  assert.equal(a.status, 200);
  assert.match(a.json.number, /^ET-\d{8}-001$/);
  assert.equal(calls[0].method, "sendMessage");
  assert.ok(calls[0].body.includes(a.json.number));
  assert.match((await send()).json.number, /-002$/);
});

test("файл уходит вместе с заявкой одним сообщением", async () => {
  const { json } = await send({ comment: "" }, new File(["%PDF-1.4 тест"], "список.pdf"));
  assert.ok(json.ok);
  assert.deepEqual(calls.map((c) => c.method), ["sendDocument"]);
  assert.ok(calls[0].body.includes("список.pdf") && calls[0].body.includes(json.number));
});

test("файл почти 10 МБ принимается, больше 10 МБ нет", async () => {
  const big = (n: number) => new File(["%PDF-1.4", new Uint8Array(n)], "big.pdf");
  assert.equal((await send({}, big(10 * 1024 * 1024 - 100))).status, 200);
  assert.equal((await send({}, big(10 * 1024 * 1024 + 100))).json.fields.file, "fileSize");
  assert.equal((await send({}, big(12 * 1024 * 1024))).status, 413);
});

test("плохие данные отклоняются и не уходят в Telegram", async () => {
  const cases: [object, File | undefined, string, string][] = [
    [{ phone: "123" }, undefined, "phone", "phone"],
    [{ comment: " " }, undefined, "content", "content"],
    [{ consent: false }, undefined, "consent", "consent"],
    [{}, new File(["MZ"], "virus.exe"), "file", "fileType"],
    [{}, new File(["MZ"], "virus.pdf"), "file", "fileContent"],
  ];
  for (const [patch, file, field, code] of cases) {
    const r = await send(patch, file);
    assert.equal(r.status, 422);
    assert.equal(r.json.fields[field], code);
    assert.equal(calls.length, 0);
  }
});

test("спам", async () => {
  assert.equal((await send({ website: "http://spam" })).json.error, "spam");
  assert.equal((await send({ elapsed: 100 })).json.error, "spam");
  assert.equal((await send({}, undefined, { "sec-fetch-site": "cross-site" })).status, 403);
});

test("не больше 5 заявок за 10 минут с одного адреса", async () => {
  const same = { "x-real-ip": "10.9.9.9" };
  for (let i = 0; i < 5; i++) assert.equal((await send({}, undefined, same)).status, 200);
  assert.equal((await send({}, undefined, same)).json.error, "rate");
});

test("разовый сбой Telegram: повтор помогает", async () => {
  mode = "flaky";
  assert.ok((await send()).json.ok);
  assert.equal(calls.length, 2);
});

test("Telegram не отвечает: ошибка клиенту и копия на диске", async () => {
  mode = "down";
  const r = await send({ comment: "Не потеряй меня" }, new File(["%PDF-1.4"], "a.pdf"));
  assert.equal(r.status, 502);
  assert.equal(r.json.error, "delivery");
  const [dir] = await readdir(path.join(dataDir, "failed"));
  assert.match(await readFile(path.join(dataDir, "failed", dir, "zayavka.txt"), "utf8"), /Не потеряй меня/);
  assert.ok((await readdir(path.join(dataDir, "failed", dir))).includes("file-a.pdf"));
});
