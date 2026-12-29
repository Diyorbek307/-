import type { UnitId } from "../../content/units.ts";

// Мини-расчёт материалов. Нормы обычные для стройки, запас уже внутри. Результат примерный.

/** key: русское название товара в content/categories.ts. options: толщина стены в мм, число слоёв или ничего. */
export const materials = [
  { key: "Газоблок", unit: "m3", kind: "wall", options: [100, 200, 300, 400], waste: 1.05, per: (mm: number) => mm / 1000 },
  // кирпич 250 × 120 × 65 со швом 10 мм: 51 штука на м² стены в полкирпича
  { key: "Кирпич", unit: "pcs", kind: "wall", options: [120, 250, 380], waste: 1.05, per: (mm: number) => 51 * Math.round(mm / 125) },
  { key: "Плитка", unit: "m2", kind: "none", options: [], waste: 1.1, per: () => 1 },
  { key: "Краска", unit: "kg", kind: "coats", options: [1, 2, 3], waste: 1, per: (coats: number) => 0.15 * coats },
  // лист 1200 × 2500, одна сторона
  { key: "Гипсокартон", unit: "sheet", kind: "none", options: [], waste: 1.1, per: () => 1 / 3 },
  // гипсовая: 0,85 кг на м² при слое 1 мм
  { key: "Штукатурка", unit: "bag", bag: 30, kind: "layer", options: [5, 10, 20, 30], waste: 1.05, per: (mm: number) => (0.85 * mm) / 30 },
  { key: "Шпаклёвка", unit: "bag", bag: 25, kind: "layer", options: [1, 2, 3], waste: 1.05, per: (mm: number) => mm / 25 },
  { key: "Минеральная вата", unit: "m2", kind: "none", options: [], waste: 1.05, per: () => 1 },
  { key: "XPS", unit: "m2", kind: "none", options: [], waste: 1.05, per: () => 1 },
  { key: "Ламинат", unit: "m2", kind: "none", options: [], waste: 1.1, per: () => 1 },
] as const satisfies { key: string; unit: UnitId; bag?: number; kind: "wall" | "layer" | "coats" | "none"; options: readonly number[]; waste: number; per: (option: number) => number }[];

export const toNumber = (v: string) => { const n = Number(v.trim().replace(",", ".")); return Number.isFinite(n) && n > 0 && n < 100000 ? n : 0; };

/** Площадь за вычетом проёмов и нужное количество. Округляется вверх: м² и м³ до десятых, остальное до целых. */
export function estimate(index: number, option: number, length: string, height: string, openings: string) {
  const m = materials[index], area = Math.max(0, toNumber(length) * toNumber(height) - toNumber(openings));
  return { area: Math.round(area * 100) / 100, amount: roundUp(area * m.per(option) * m.waste, m.unit) };
}

/** Любой другой товар: сколько нужно на одно место, сколько таких мест и запас в процентах */
export const multiply = (each: string, places: string, reserve: string, unit: UnitId) => roundUp(toNumber(each) * toNumber(places) * (1 + toNumber(reserve) / 100), unit);

function roundUp(raw: number, unit: UnitId) {
  const step = ["m2", "m3", "t"].includes(unit) ? 10 : 1;
  return raw ? Math.ceil(raw * step - 1e-6) / step : 0;
}
