"use client";
import type { UnitId } from "@content/units.ts";
import type { Lang } from "@content/index.ts";
import type { Dictionary } from "@content/ru.ts";
import { addNamedItem, removeItem, useDraft } from "@/lib/requestStore.ts";
import { ItemsEditor, type ItemLabels } from "./ItemsEditor";
import { Render } from "./Render";

type Texts = Pick<Dictionary["home"], "sheetTitle" | "sheetText" | "sheetCount" | "sheetFile" | "sheetNext">;

export type Good = { slug: string; name: string; unit: UnitId };

/** Накладная под первым экраном: клиент нажимает на товары или вписывает свои, строки сразу попадают в заявку */
export function QuickList({ lang, t, labels, goods }: { lang: Lang; t: Texts; labels: ItemLabels; goods: Good[] }) {
  const { items } = useDraft();
  const count = items.filter((i) => i.name.trim()).length;
  return (
    <div className="waybill">
      <div className="waybill-main">
        <h2 className="text-4xl leading-none lg:text-5xl">{t.sheetTitle}</h2>
        <p className="mt-2 text-lg text-steel">{t.sheetText}</p>
        <ul className="-mx-2 mb-6 mt-4 grid grid-cols-4 gap-x-1 sm:mx-0 gap-y-2 xl:grid-cols-8">
          {goods.map(({ slug, name, unit }) => {
            const row = items.find((i) => i.name === name);
            return (
              <li key={slug}>
                <button type="button" aria-pressed={!!row} className="good font-display text-[0.82rem] sm:text-lg" onClick={() => (row ? removeItem(row.id) : addNamedItem(name, unit))}>
                  <Render name={slug} />
                  {name}
                  <span aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
        <ItemsEditor lang={lang} t={labels} />
      </div>
      <div className="waybill-stub">
        <p aria-live="polite" className="flex items-end gap-4 lg:block">
          <span className="block font-display text-7xl font-extrabold leading-[0.85] lg:text-[9rem]">{count}</span>
          <span className="block text-lg font-semibold leading-tight lg:mt-4">{t.sheetCount}</span>
        </p>
        <div className="lg:mt-auto">
          <a href="#request" className="btn-dark w-full">{t.sheetNext}</a>
          <p className="mt-4">{t.sheetFile}</p>
        </div>
      </div>
    </div>
  );
}
