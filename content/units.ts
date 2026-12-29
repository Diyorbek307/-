// Единицы измерения в форме заявки
export const units = [
  { id: "pcs", ru: "шт", uz: "dona" },
  { id: "m", ru: "м", uz: "m" },
  { id: "m2", ru: "м²", uz: "m²" },
  { id: "m3", ru: "м³", uz: "m³" },
  { id: "kg", ru: "кг", uz: "kg" },
  { id: "t", ru: "т", uz: "t" },
  { id: "bag", ru: "мешок", uz: "qop" },
  { id: "roll", ru: "рулон", uz: "öram" },
  { id: "pack", ru: "упак.", uz: "quti" },
  { id: "sheet", ru: "лист", uz: "varaq" },
  { id: "set", ru: "компл.", uz: "töplam" },
] as const;

export type UnitId = (typeof units)[number]["id"];
