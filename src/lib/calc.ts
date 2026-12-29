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
] as const satisfies { key: string; unit: UnitId; kind: "wall" | "coats" | "none"; options: readonly number[]; waste: number; per: (option: number) => number }[];

export const toNumber = (v: string) => { const n = Number(v.trim().replace(",", ".")); return Number.isFinite(n) && n > 0 && n < 100000 ? n : 0; };

/** Площадь за вычетом проёмов и нужное количество. Штуки, листы и килограммы округляются вверх. */
export function estimate(index: number, option: number, length: string, height: string, openings: string) {
  const m = materials[index], area = Math.max(0, toNumber(length) * toNumber(height) - toNumber(openings));
  const raw = area * m.per(option) * m.waste, step = m.unit === "m3" || m.unit === "m2" ? 10 : 1;
  return { area: Math.round(area * 100) / 100, amount: raw ? Math.ceil(raw * step - 1e-6) / step : 0 };
}
