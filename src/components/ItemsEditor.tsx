"use client";
import { useId, useRef } from "react";
import { units, type UnitId } from "@content/units.ts";
import type { Lang } from "@content/index.ts";
import type { Dictionary } from "@content/ru.ts";
import { addItem, removeItem, updateItem, useDraft } from "@/lib/requestStore.ts";
import { MAX_ITEMS, type FieldErrors } from "@/lib/validation.ts";

export type ItemLabels = Pick<Dictionary["request"], "item" | "itemPlaceholder" | "qty" | "unit" | "addItem" | "removeItem">;
type Props = { lang: Lang; t: ItemLabels; errors?: FieldErrors; messages?: Dictionary["request"]["errors"] };

export function ItemsEditor({ lang, t, errors = {}, messages }: Props) {
  const { items } = useDraft();
  const uid = useId();
  const list = useRef<HTMLUListElement>(null);

  const add = () => {
    addItem();
    requestAnimationFrame(() => list.current?.querySelector<HTMLInputElement>("li:last-child input")?.focus());
  };

  return (
    <div>
      <div aria-hidden="true" className="mb-1.5 hidden grid-cols-[1fr_5.5rem_6.5rem_2.75rem] gap-2 text-sm text-steel sm:grid">
        <span>{t.item}</span><span>{t.qty}</span><span>{t.unit}</span>
      </div>
      <ul ref={list} className="space-y-4 sm:space-y-2">
        {items.map((item, i) => {
          const nameError = errors[`item-${i}-name`];
          const qtyError = errors[`item-${i}-qty`];
          const errorId = `${uid}-e${i}`;
          return (
            <li key={item.id}>
              <div className="grid grid-cols-[1fr_1fr_2.75rem] gap-2 sm:grid-cols-[1fr_5.5rem_6.5rem_2.75rem]">
                <input
                  className="field col-span-3 sm:col-span-1"
                  aria-label={`${t.item} ${i + 1}`}
                  placeholder={i === 0 ? t.itemPlaceholder : t.item}
                  value={item.name}
                  maxLength={200}
                  autoComplete="off"
                  aria-invalid={!!nameError}
                  aria-describedby={nameError ? errorId : undefined}
                  onChange={(e) => updateItem(item.id, { name: e.target.value })}
                />
                <input
                  className="field"
                  aria-label={`${t.qty} ${i + 1}`}
                  placeholder={t.qty}
                  inputMode="decimal"
                  value={item.qty}
                  maxLength={13}
                  autoComplete="off"
                  aria-invalid={!!qtyError}
                  aria-describedby={qtyError ? errorId : undefined}
                  onChange={(e) => updateItem(item.id, { qty: e.target.value })}
                />
                <select className="field px-2" aria-label={`${t.unit} ${i + 1}`} value={item.unit} onChange={(e) => updateItem(item.id, { unit: e.target.value as UnitId })}>
                  {units.map((u) => <option key={u.id} value={u.id}>{u[lang]}</option>)}
                </select>
                <button type="button" aria-label={`${t.removeItem} ${i + 1}`} onClick={() => removeItem(item.id)} className="grid h-12 place-items-center rounded-full text-steel hover:bg-paper hover:text-graphite">
                  <svg viewBox="0 0 16 16" className="size-4" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M2 2l12 12M14 2L2 14" /></svg>
                </button>
              </div>
              {(nameError || qtyError) && messages && (
                <p id={errorId} className="mt-1 text-sm font-medium text-danger">{messages[(nameError ?? qtyError)!]}</p>
              )}
            </li>
          );
        })}
      </ul>
      {items.length < MAX_ITEMS && (
        <button type="button" onClick={add} className="mt-2 inline-flex min-h-11 items-center gap-2 font-semibold hover:underline">
          <span aria-hidden="true" className="grid size-6 place-items-center rounded-full bg-accent text-lg leading-none">+</span>
          {t.addItem}
        </button>
      )}
    </div>
  );
}
