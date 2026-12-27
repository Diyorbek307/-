// Единицы измерения в форме заявки
export const units = [
  { id: "pcs", ru: "шт", uz: "дона" },
  { id: "m", ru: "м", uz: "м" },
  { id: "m2", ru: "м²", uz: "м²" },
  { id: "m3", ru: "м³", uz: "м³" },
  { id: "kg", ru: "кг", uz: "кг" },
  { id: "t", ru: "т", uz: "т" },
  { id: "bag", ru: "мешок", uz: "қоп" },
  { id: "roll", ru: "рулон", uz: "рулон" },
  { id: "pack", ru: "упак.", uz: "қадоқ" },
  { id: "sheet", ru: "лист", uz: "варақ" },
  { id: "set", ru: "компл.", uz: "тўплам" },
] as const;

export type UnitId = (typeof units)[number]["id"];
