// Контакты и реквизиты. Меняйте значения только внутри кавычек.
// Пустые кавычки "" означают «данных нет»: на сайте эта строка не появится.

export const contacts = {
  // ЗАПОЛНИТЬ: адрес сайта, с https:// и без косой черты в конце
  siteUrl: "https://your-domain.example",

  phone: "+998 98 273 16 10",

  // ЗАПОЛНИТЬ: пока здесь слово ЗАПОЛНИТЬ, посетители готового сайта эту строку не видят
  email: "ЗАПОЛНИТЬ: почта",
  // ЗАПОЛНИТЬ: имя без @, например entertrade_uz
  telegram: "ЗАПОЛНИТЬ: имя в Telegram",

  company: { ru: "ООО «ENTERTRADE»", uz: "«ENTERTRADE» MÇJ" },
  inn: "306889305",
  city: { ru: "Самарканд", uz: "Samarqand" },
  street: { ru: "ул. Гагарина, 48", uz: "Gagarin köçasi, 48" },
  address: {
    ru: "г. Самарканд, ул. Гагарина, 48",
    uz: "Samarqand ş., Gagarin köçasi, 48",
  },

  // Точка на карте. Проверьте, что метка стоит у вашего входа.
  map: { lon: 66.936787, lat: 39.667367, zoom: 17 },

  // Необязательные реквизиты для страницы «О компании»
  director: "",
  bankAccount: "",
  bankName: "",
  mfo: "",
  oked: "",
};

export const isFilled = (value: string) => value !== "" && !value.startsWith("ЗАПОЛНИТЬ");
