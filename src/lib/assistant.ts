import { categories } from "../../content/categories.ts";
import type { UnitId } from "../../content/units.ts";

// Готовые ответы помощника без нейросети: понимает частые вопросы и список товаров на русском и узбекском
// (новый и старый алфавит, кириллица). Сообщения никуда не отправляются, всё работает в браузере.

export type Found = { name: string; qty: string; unit: UnitId };
/** faq: номер вопроса из home.faq в content/ru.ts. Порядок там и здесь должен совпадать. */
export type Topic = { faq: number } | "contacts" | "human" | "hello" | "thanks" | "hours";
/** maybe: ничего не понял, но похоже на название товара */
export type Answer = { topic?: Topic; items: Found[]; maybe?: boolean };

/** Одинаковый вид для разных алфавитов: ö и o' → o, ş → sh, ё → е */
export const plain = (s: string) => s.toLowerCase().replace(/ş/g, "sh").replace(/ç/g, "ch").replace(/ö/g, "o").replace(/ğ/g, "g").replace(/ё/g, "е").replace(/['ʼ’‘`ʻ]/g, "").replace(/\s+/g, " ").trim();

const topics: [Topic, RegExp][] = [
  [{ faq: 3 }, /цен[аыуе]?(?![а-я])|прайс|стои[тм]|поч[её]м|расценк|narx|qancha turadi|necha pul|нарх|канча туради/],
  [{ faq: 4 }, /оплат|плат[иеё]|перечислен|наличн|безнал|рассрочк|предоплат|tolo[vw]|tola[ynm]|naqd|bolib|тулов|тулай/],
  [{ faq: 5 }, /достав(к|ля|ит)|привез(ете|ти|ёте)|привози|довез|куда вози|yetkaz|olib kel|етказ/],
  ["hours", /график|режим|час[ыов]+ работ|работаете|во сколько|ish vaqt|soat nechada|иш вакт/],
  ["contacts", /адрес|где вы|где наход|офис|контакт|телефон|номер|manzil|qayerda|telefon|raqam|манзил|каерда/],
  ["human", /оператор|менеджер|человек|позвон|перезвон|operator|menejer|odam bilan|qongiroq|кунгирок/],
  [{ faq: 0 }, /excel|эксел|pdf|word|файл|фото|как отправить|как заказать|в каком виде|как (сделать|оформить) заказ|fayl|surat|rasm|qanday .*(yubor|buyurtma)/],
  [{ faq: 1 }, /не знаю|неизвестн|аналог|bilma|oxshash/],
  [{ faq: 2 }, /нет (на сайте|в каталоге)|не нашел|не нашла|друг(ой|ие) товар|что (вы )?(продаете|поставляете)|ассортимент|saytda yoq|nima(lar)? (bor|sotasiz)/],
  ["thanks", /спасибо|благодар|рахмат|rahmat/],
  ["hello", /^(привет|здравствуй|добрый|добрая|салом|ассалом|salom|assalom)/],
];

const unitWords: [UnitId, string][] = [
  ["m3", "м3|м³|м\\^3|куб[а-я]*|m3|m³|kub"], ["m2", "м2|м²|м\\^2|кв\\.? ?м|квадрат[а-я]*|m2|m²|kv\\.? ?m"],
  ["bag", "меш[а-я]*|qop|коп"], ["roll", "рулон[а-я]*|[oö]ram"], ["pack", "упак[а-я]*|пач[а-я]*|quti"], ["sheet", "лист[а-я]*|varaq"], ["set", "компл[а-я]*|t[oö]plam"],
  ["kg", "кг|килограмм[а-я]*|kg"], ["t", "т|тонн[а-я]*|tonna|t"], ["pcs", "шт[а-я]*|dona|ta|дона"], ["m", "м|метр[а-я]*|m|metr"],
];
const anyUnit = unitWords.map(([, w]) => w).join("|");
// Перед числом не должно быть буквы или знака размера: D500, 600x300 и 3х2,5 это марка и размер, а не количество
const amount = new RegExp(`(?<![а-яёa-z0-9xх×.,/-])(\\d+(?: \\d{3})*(?:[.,]\\d+)?) ?(${anyUnit})?\\.?(?![а-яёa-z0-9]| ?[xх×] ?\\d)`, "gi");
const need = /(?<![а-яa-z])(нужн[аоы]?|нужен|надо|требу[а-я]*|хочу|хотим|заказать|закажу|купить|дайте|привезите|есть ли|kerak|kk|olmoqchi[a-z]*|bormi|керак)(?![а-яa-z])/gi;
const filler = /(?<![а-яa-z])(здравствуйте|привет|добрый день|добрый вечер|салом|salom|assalomu alaykum|пожалуйста|мне|нам|мы|я|у вас|еще|вот|список|в размере|по цене|сколько стоит|сколько стоят|цена|почем|на|menga|bizga|iltimos|yana|narxi|qan(?:ch|ç)a turadi|ne(?:ch|ç)a pul|как|можно|ли|будет|ещё)(?![а-яa-z])/gi;

const goods = categories.flatMap((c) => c.items);
/** Основа слова: «кирпича» и «кирпич» считаются одним */
const stem = (w: string) => (w.length > 5 ? w.slice(0, -2) : w.length > 3 ? w.slice(0, -1) : w);
const known = (text: string) => {
  const words = plain(text).split(/[^а-яa-z0-9]+/);
  return goods.find((g) => [g.name.ru, g.name.uz].some((n) => plain(n).split(" ").every((part) => words.some((w) => w.startsWith(stem(part))))));
};

function parseItem(part: string, lang: "ru" | "uz", wanted: boolean, asked: boolean): Found | undefined {
  const text = part.replace(/\s+/g, " ").trim(), found = [...text.matchAll(amount)], good = known(text);
  // Из нескольких чисел количество то, у которого есть единица, или последнее
  const hit = found.findLast((m) => m[2]) ?? found.at(-1);
  if (!good && (asked || (!hit && !wanted))) return;
  const cut = hit ? text.slice(0, hit.index) + " " + text.slice(hit.index + hit[0].length) : text;
  let name = cut.replace(need, " ").replace(filler, " ").replace(/\s+/g, " ").replace(/^[\s.,:;!?–-]+|[\s.,:;!?–-]+$/g, "");
  // Обычное название из каталога пишем как в каталоге, с маркой и размером оставляем как у клиента
  if (good && (asked || name.split(" ").length <= good.name[lang].split(" ").length)) name = good.name[lang];
  if (!/[а-яёa-zöğşç]{2}/i.test(name) || name.length > 80) return;
  const unit = hit?.[2] ? unitWords.find(([, w]) => new RegExp(`^(?:${w})$`, "i").test(hit[2]))![0] : (good?.unit ?? "pcs");
  return { name: name[0].toUpperCase() + name.slice(1), qty: hit ? hit[1].replace(/ /g, "").replace(",", ".") : "", unit };
}

export function answer(input: string, lang: "ru" | "uz"): Answer {
  const text = plain(input), topic = topics.find(([, re]) => re.test(text))?.[0], asked = !!topic && topic !== "hello";
  // Запятая внутри числа (2,5) список не делит
  const parts = input.split(/\n|;|,(?!\d)|,(?=\d+\s*[а-яa-z]{3})| и (?=[а-яa-z])| va /i).map((p) => p.trim()).filter(Boolean);
  const wanted = text.search(need) >= 0, parse = (force: boolean) => parts.map((p) => parseItem(p, lang, force, asked)).filter((i) => !!i);
  const items = parse(wanted);
  if (items.length) return { topic: asked ? topic : undefined, items };
  if (topic) return { topic, items };
  return input.length <= 60 && !input.includes("?") ? { items: parse(true), maybe: true } : { items };
}
