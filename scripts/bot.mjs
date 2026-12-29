// npm run bot: находит chat_id, записывает его в .env и отправляет пробное сообщение
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const stop = (text) => { console.log("\n" + text + "\n"); process.exit(1); };
if (!existsSync(".env")) stop("Нет файла .env. Скопируйте .env.example под именем .env.");
let env = readFileSync(".env", "utf8");
const get = (key) => env.match(new RegExp(`^${key}=[ \\t]*(.*)$`, "m"))?.[1].trim().replace(/^["']|["']$/g, "") ?? "";

const token = get("TELEGRAM_BOT_TOKEN");
if (!token) stop("В файле .env после TELEGRAM_BOT_TOKEN= пусто. Вставьте токен и сохраните файл (Ctrl+S).");
const base = process.env.TELEGRAM_API_URL || "https://api.telegram.org";
async function api(method, params = {}) {
  try {
    const res = await fetch(`${base}/bot${token}/${method}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(params), signal: AbortSignal.timeout(15000) });
    return await res.json();
  } catch {
    stop("Нет связи с Telegram. Проверьте интернет и повторите.");
  }
}

const me = await api("getMe");
if (!me.ok) stop("Telegram не принял токен. Скопируйте его из @BotFather ещё раз целиком.");
console.log(`Бот найден: @${me.result.username}`);

let chatId = get("TELEGRAM_CHAT_ID");
if (!chatId) {
  const updates = await api("getUpdates");
  if (!updates.ok) stop(`Telegram ответил: ${updates.description}`);
  const chats = new Map();
  for (const u of updates.result) {
    const chat = (u.message ?? u.channel_post ?? u.my_chat_member)?.chat;
    if (chat) chats.set(chat.id, chat.title ?? [chat.first_name, chat.last_name].filter(Boolean).join(" "));
  }
  if (!chats.size) stop(`Бот пока никого не видит. Канал: сделайте бота администратором и напишите в канале любое сообщение. Группа: добавьте бота и напишите /start. Лично: откройте https://t.me/${me.result.username} и нажмите «Старт». Потом запустите команду ещё раз.`);
  if (chats.size > 1) stop("Бот видит несколько чатов. Впишите нужное число в .env после TELEGRAM_CHAT_ID= и запустите команду ещё раз:\n" + [...chats].map(([id, name]) => `  ${id}  ${name}`).join("\n"));
  chatId = String([...chats.keys()][0]);
  env = /^TELEGRAM_CHAT_ID=/m.test(env) ? env.replace(/^TELEGRAM_CHAT_ID=.*$/m, `TELEGRAM_CHAT_ID=${chatId}`) : `${env.trimEnd()}\nTELEGRAM_CHAT_ID=${chatId}\n`;
  writeFileSync(".env", env);
  console.log(`chat_id ${chatId} записан в .env (${[...chats.values()][0]})`);
}

const sent = await api("sendMessage", { chat_id: chatId, text: "Бот подключён. Сюда будут приходить заявки с сайта ENTERTRADE." });
if (!sent.ok) stop(`Сообщение не отправилось: ${sent.description}`);
console.log("\nГотово! Проверьте Telegram: там пробное сообщение.\n");
