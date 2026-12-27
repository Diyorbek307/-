import { ru, type Dictionary } from "./ru.ts";
import { uz } from "./uz.ts";

export const langs = ["ru", "uz"] as const;
export type Lang = (typeof langs)[number];
export const dictionaries: Record<Lang, Dictionary> = { ru, uz };
