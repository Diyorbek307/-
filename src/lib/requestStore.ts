"use client";
import { useSyncExternalStore } from "react";
import type { UnitId } from "@content/units.ts";

// Черновик заявки. Общий для списка на первом экране, каталога и формы,
// поэтому не теряется при переходе между страницами.

export type DraftItem = { id: number; name: string; qty: string; unit: UnitId };
export type Draft = {
  items: DraftItem[];
  phone: string; name: string; company: string; city: string; comment: string;
  consent: boolean;
  file: File | null;
};

let lastId = 1;
const blank = (id: number): DraftItem => ({ id, name: "", qty: "", unit: "pcs" });
const empty: Draft = {
  items: [blank(0), blank(1)],
  phone: "+998 ", name: "", company: "", city: "", comment: "", consent: false, file: null,
};

let draft = empty;
const listeners = new Set<() => void>();

export function setDraft(patch: Partial<Draft>) {
  draft = { ...draft, ...patch };
  listeners.forEach((l) => l());
}
export const resetDraft = () => setDraft({ ...empty, items: [blank(++lastId), blank(++lastId)] });
export const addItem = () => setDraft({ items: [...draft.items, blank(++lastId)] });
export const removeItem = (id: number) => {
  const left = draft.items.filter((i) => i.id !== id);
  setDraft({ items: left.length ? left : [blank(++lastId)] });
};
export const updateItem = (id: number, patch: Partial<DraftItem>) =>
  setDraft({ items: draft.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) });

/** Кладёт товар из каталога в первую пустую строку, без повторов */
export function addNamedItem(name: string, unit: UnitId) {
  if (draft.items.some((i) => i.name === name)) return;
  const free = draft.items.find((i) => !i.name && !i.qty);
  if (free) updateItem(free.id, { name, unit });
  else setDraft({ items: [...draft.items, { ...blank(++lastId), name, unit }] });
}

/** То же, но с количеством. Если товар уже в списке, меняет его количество. */
export function setNamedItem(name: string, qty: string, unit: UnitId) {
  addNamedItem(name, unit);
  updateItem(draft.items.find((i) => i.name === name)!.id, { qty, unit });
}

/** Дописывает вопрос в комментарий к заявке, без повторов */
export const addComment = (text: string) => { if (!draft.comment.includes(text)) setDraft({ comment: [draft.comment, text].filter(Boolean).join("\n") }); };

const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));
export const useDraft = () => useSyncExternalStore(subscribe, () => draft, () => empty);
