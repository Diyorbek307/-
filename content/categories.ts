import type { UnitId } from "./units.ts";

// Категории каталога.
// slug: адрес страницы латиницей. name: название. intro: текст под заголовком.
// items: подкатегории. hint: что указать в заявке. unit: единица, которая сразу подставится в форму.

type Text = { ru: string; uz: string };
export type CategoryItem = { name: Text; hint: Text; unit: UnitId };
export type Category = { slug: string; name: Text; intro: Text; items: CategoryItem[] };

export const categories: Category[] = [
  {
    slug: "steny-i-kladka",
    name: { ru: "Стены и кладка", uz: "Devor va ğişt teriş" },
    intro: {
      ru: "Материалы для несущих стен и перегородок, а также всё для кладки.",
      uz: "Yuk kötaruvçi va oraliq devorlar uçun mollar hamda ğişt teriş uçun barça kerakli mahsulotlar.",
    },
    items: [
      { name: { ru: "Газоблок", uz: "Gazoblok" }, unit: "m3", hint: { ru: "Размер блока, плотность и объём.", uz: "Blok ölçami, ziçligi va hajmi." } },
      { name: { ru: "Кирпич", uz: "Ğişt" }, unit: "pcs", hint: { ru: "Вид, марка и количество.", uz: "Turi, markasi va soni." } },
      { name: { ru: "Клей для блоков", uz: "Blok uçun yelim" }, unit: "bag", hint: { ru: "Тип блока и число мешков или площадь кладки.", uz: "Blok turi va qoplar soni yoki devor maydoni." } },
      { name: { ru: "Кладочные смеси", uz: "Ğişt teriş qorişmalari" }, unit: "bag", hint: { ru: "Марка смеси и объём.", uz: "Qorişma markasi va hajmi." } },
    ],
  },
  {
    slug: "suhie-smesi-i-himiya",
    name: { ru: "Сухие смеси и химия", uz: "Quruq qorişmalar va kimyo" },
    intro: {
      ru: "Смеси и составы для выравнивания, подготовки поверхностей и монтажа.",
      uz: "Yuzalarni tekislaş, tayyorlaş va örnatiş işlari uçun qorişma va vositalar.",
    },
    items: [
      { name: { ru: "Штукатурка", uz: "Suvoq" }, unit: "bag", hint: { ru: "Гипсовая или цементная, площадь и толщина слоя.", uz: "Gipsli yoki sementli, maydoni va qatlam qalinligi." } },
      { name: { ru: "Шпаклёвка", uz: "Şpaklyovka" }, unit: "bag", hint: { ru: "Стартовая или финишная, количество мешков.", uz: "Boşlanğiç yoki yakunlovçi, qoplar soni." } },
      { name: { ru: "Грунтовка", uz: "Astar (gruntovka)" }, unit: "pcs", hint: { ru: "Тип основания, объём канистры и количество.", uz: "Yuza turi, idiş hajmi va soni." } },
      { name: { ru: "Монтажная пена", uz: "Montaj köpigi" }, unit: "pcs", hint: { ru: "Бытовая или профессиональная, объём баллона.", uz: "Maişiy yoki professional, ballon hajmi." } },
    ],
  },
  {
    slug: "uteplenie-i-gidroizolyaciya",
    name: { ru: "Утепление и гидроизоляция", uz: "Issiqlik va namlikdan himoya" },
    intro: {
      ru: "Теплоизоляция и защита от влаги для кровли, фасада, пола и фундамента.",
      uz: "Tom, fasad, pol va poydevor uçun issiqlik izolyatsiyasi va namlikdan himoya.",
    },
    items: [
      { name: { ru: "Минеральная вата", uz: "Mineral paxta" }, unit: "m2", hint: { ru: "Толщина, плотность и площадь.", uz: "Qalinligi, ziçligi va maydoni." } },
      { name: { ru: "Базальтовый утеплитель", uz: "Bazalt paxta" }, unit: "m2", hint: { ru: "Для фасада, кровли или пола, толщина и площадь.", uz: "Fasad, tom yoki pol uçun, qalinligi va maydoni." } },
      { name: { ru: "XPS", uz: "XPS" }, unit: "m2", hint: { ru: "Толщина плиты и площадь.", uz: "Plita qalinligi va maydoni." } },
      { name: { ru: "Мембраны", uz: "Membranalar" }, unit: "roll", hint: { ru: "Назначение мембраны и площадь или число рулонов.", uz: "Membrana vazifasi va maydoni yoki öramlar soni." } },
    ],
  },
  {
    slug: "inzhenernye-sistemy",
    name: { ru: "Инженерные системы", uz: "Muhandislik tizimlari" },
    intro: {
      ru: "Комплектующие для водоснабжения, отопления и канализации.",
      uz: "Suv taʼminoti, isitiş va kanalizatsiya uçun butlovçi qismlar.",
    },
    items: [
      { name: { ru: "Трубы", uz: "Quvurlar" }, unit: "m", hint: { ru: "Материал, диаметр, давление и длина.", uz: "Materiali, diametri, bosimi va uzunligi." } },
      { name: { ru: "Фитинги", uz: "Ulagiçlar (fitinglar)" }, unit: "pcs", hint: { ru: "Тип, диаметр и количество. Удобнее приложить спецификацию.", uz: "Turi, diametri va soni. Röyxatni fayl qilib ilova qiliş qulayroq." } },
      { name: { ru: "Канализация", uz: "Kanalizatsiya" }, unit: "m", hint: { ru: "Внутренняя или наружная, диаметр и длина.", uz: "Içki yoki taşqi, diametri va uzunligi." } },
      { name: { ru: "Трубопроводная арматура", uz: "Jömrak va klapanlar" }, unit: "pcs", hint: { ru: "Краны, задвижки, клапаны: тип, диаметр, количество.", uz: "Jömrak, zulfin, klapanlar: turi, diametri, soni." } },
    ],
  },
  {
    slug: "elektrika-i-osveschenie",
    name: { ru: "Электрика и освещение", uz: "Elektr va yoritiş" },
    intro: {
      ru: "Материалы для электромонтажа и освещения объектов.",
      uz: "Obyektlarda elektr örnatiş va yoritiş uçun mollar.",
    },
    items: [
      { name: { ru: "Кабель", uz: "Kabel" }, unit: "m", hint: { ru: "Марка, число жил, сечение и длина.", uz: "Markasi, tomirlar soni, kesimi va uzunligi." } },
      { name: { ru: "Щиты", uz: "Elektr şçitlari" }, unit: "pcs", hint: { ru: "Размер или число модулей. Можно приложить схему.", uz: "Ölçami yoki modullar soni. Çizmani ilova qiliş mumkin." } },
      { name: { ru: "Светильники", uz: "Yoritgiçlar" }, unit: "pcs", hint: { ru: "Тип, мощность, место установки и количество.", uz: "Turi, quvvati, örnatiş joyi va soni." } },
    ],
  },
  {
    slug: "otdelka",
    name: { ru: "Отделка", uz: "Pardozlaş" },
    intro: {
      ru: "Материалы для стен, пола и потолка: от чернового этапа до чистового.",
      uz: "Devor, pol va şift uçun mollar: qora işlardan yakuniy pardozgaça.",
    },
    items: [
      { name: { ru: "Гипсокартон", uz: "Gipsokarton" }, unit: "sheet", hint: { ru: "Обычный или влагостойкий, толщина, число листов.", uz: "Oddiy yoki namlikka çidamli, qalinligi, varaqlar soni." } },
      { name: { ru: "Плитка", uz: "Kafel" }, unit: "m2", hint: { ru: "Для пола или стен, размер, цвет и площадь.", uz: "Pol yoki devor uçun, ölçami, rangi va maydoni." } },
      { name: { ru: "Ламинат", uz: "Laminat" }, unit: "m2", hint: { ru: "Класс, толщина, оттенок и площадь.", uz: "Sinfi, qalinligi, rangi va maydoni." } },
      { name: { ru: "Краска", uz: "Böyoq" }, unit: "kg", hint: { ru: "Для каких поверхностей, цвет и площадь.", uz: "Qaysi yuzalar uçun, rangi va maydoni." } },
    ],
  },
  {
    slug: "instrument-i-specodezhda",
    name: { ru: "Инструмент и спецодежда", uz: "Asboblar va maxsus kiyim" },
    intro: {
      ru: "Всё, чтобы бригада могла выйти на объект и начать работу.",
      uz: "Brigada obyektga çiqib, iş boşlaşi uçun kerakli jihozlar.",
    },
    items: [
      { name: { ru: "Инструмент", uz: "Asboblar" }, unit: "pcs", hint: { ru: "Название или задача, для которой он нужен, и количество.", uz: "Nomi yoki qaysi iş uçun kerakligi va soni." } },
      { name: { ru: "Спецодежда", uz: "Maxsus kiyim" }, unit: "set", hint: { ru: "Сезон, размеры и число комплектов.", uz: "Mavsumi, ölçamlari va töplamlar soni." } },
    ],
  },
  {
    slug: "orgtehnika-i-kompyutery",
    name: { ru: "Оргтехника и компьютеры", uz: "Ofis texnikasi va kompyuterlar" },
    intro: {
      ru: "Техника для офиса, штаба строительства и учреждения.",
      uz: "Ofis, quriliş ştabi va muassasalar uçun texnika.",
    },
    items: [
      { name: { ru: "Ноутбуки", uz: "Noutbuklar" }, unit: "pcs", hint: { ru: "Для каких задач, экран, память и количество.", uz: "Qanday vazifalar uçun, ekrani, xotirasi va soni." } },
      { name: { ru: "Компьютеры", uz: "Kompyuterlar" }, unit: "pcs", hint: { ru: "Конфигурация или задачи, нужен ли монитор.", uz: "Tarkibi yoki vazifalari, monitor kerakmi." } },
      { name: { ru: "Принтеры", uz: "Printerlar" }, unit: "pcs", hint: { ru: "Цветной или чёрно-белый, формат и объём печати.", uz: "Rangli yoki oq-qora, qoğoz ölçami va çop etiş hajmi." } },
      { name: { ru: "МФУ", uz: "Köp vazifali printerlar" }, unit: "pcs", hint: { ru: "Формат, цвет, нужна ли сеть, и количество.", uz: "Qoğoz ölçami, rangi, tarmoq kerakmi va soni." } },
      { name: { ru: "Офисная мебель", uz: "Ofis mebeli" }, unit: "pcs", hint: { ru: "Столы, кресла или шкафы, размеры, цвет и количество.", uz: "Stol, kreslo yoki şkaf, ölçami, rangi va soni." } },
    ],
  },
];

/** Перечисление товаров категории: первое слово с большой буквы, остальные с маленькой, сокращения (XPS, МФУ) не меняются */
export const listItems = (c: Category, lang: "ru" | "uz") =>
  c.items.map(({ name }, i) => (i && !/^\p{Lu}{2}/u.test(name[lang]) ? name[lang][0].toLowerCase() + name[lang].slice(1) : name[lang])).join(", ");
