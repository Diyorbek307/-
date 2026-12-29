"use client";
import { useId, useState } from "react";
import { categories } from "@content/categories.ts";
import type { Lang } from "@content/index.ts";
import type { Dictionary } from "@content/ru.ts";
import { units, type UnitId } from "@content/units.ts";
import { estimate, materials, multiply } from "@/lib/calc.ts";
import { setNamedItem, useDraft } from "@/lib/requestStore.ts";

const catalog = categories.flatMap((c) => c.items);
const names = catalog.map((i) => i.name);
const OTHER = materials.length;

/** Мини-расчёт. Для материалов с нормой считает по размерам, для любого другого товара по числу мест. Итог попадает в заявку. */
export function Calculator({ lang, t }: { lang: Lang; t: Dictionary["home"]["calc"] }) {
  const uid = useId();
  const [index, setIndex] = useState(0);
  const [option, setOption] = useState<number>(200);
  const [size, setSize] = useState({ length: "10", height: "3", openings: "" });
  const [own, setOwn] = useState<{ name: string; unit: UnitId; each: string; places: string; reserve: string }>({ name: "", unit: "pcs", each: "", places: "1", reserve: "" });
  const other = index === OTHER, m = materials[other ? 0 : index];
  const { area, amount: byArea } = estimate(other ? 0 : index, option, size.length, size.height, size.openings);
  const unitId = other ? own.unit : m.unit, amount = other ? multiply(own.each, own.places, own.reserve, own.unit) : byArea;
  const name = other ? own.name.trim() : names.find((n) => n.ru === m.key)![lang], unit = units.find((u) => u.id === unitId)![lang];
  const added = useDraft().items.some((i) => i.name === name && i.qty === String(amount) && i.unit === unitId);
  const show = (n: number) => n.toLocaleString("ru-RU");
  const pick = (i: number) => { setIndex(i); if (i < OTHER) setOption(materials[i].options[1] ?? 0); };
  // Товар из каталога сам подставляет свою единицу
  const rename = (v: string) => setOwn({ ...own, name: v, unit: catalog.find((c) => c.name[lang].toLowerCase() === v.trim().toLowerCase())?.unit ?? own.unit });
  const digits = (v: string) => v.replace(/[^\d.,]/g, "");
  const chip = "relative grid min-h-12 cursor-pointer place-items-center border border-field px-4 font-semibold transition-colors hover:border-graphite has-checked:border-graphite has-checked:bg-graphite has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent";

  return (
    <div className="plate grid [--cut:2.75rem] lg:grid-cols-[7fr_5fr]">
      <div className="space-y-6 p-5 sm:p-9">
        <fieldset>
          <legend className="mb-2 font-semibold">{t.material}</legend>
          <div className="flex flex-wrap gap-2">
            {materials.map((x, i) => (
              <label key={x.key} className={chip}>
                <input type="radio" name={`${uid}m`} className="sr-only" checked={i === index} onChange={() => pick(i)} />
                {names.find((n) => n.ru === x.key)![lang]}
              </label>
            ))}
            <label className={`${chip} border-accent bg-accent`}>
              <input type="radio" name={`${uid}m`} className="sr-only" checked={other} onChange={() => pick(OTHER)} />
              {t.other}
            </label>
          </div>
        </fieldset>
        {other && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div className="col-span-2">
              <label htmlFor={`${uid}n`} className="mb-1.5 block font-semibold">{t.otherName}</label>
              <input id={`${uid}n`} className="field" list={`${uid}l`} autoComplete="off" maxLength={200} value={own.name} placeholder={t.otherHint} onChange={(e) => rename(e.target.value)} />
              <datalist id={`${uid}l`}>{names.map((n) => <option key={n.ru} value={n[lang]} />)}</datalist>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label htmlFor={`${uid}u`} className="mb-1.5 block font-semibold">{t.unit}</label>
              <select id={`${uid}u`} className="field" value={own.unit} onChange={(e) => setOwn({ ...own, unit: e.target.value as UnitId })}>
                {units.map((u) => <option key={u.id} value={u.id}>{u[lang]}</option>)}
              </select>
            </div>
            {(["each", "places", "reserve"] as const).map((k) => (
              <div key={k} className={`flex flex-col justify-end ${k === "reserve" ? "col-span-2 sm:col-span-1" : ""}`}>
                <label htmlFor={`${uid}${k}`} className="mb-1.5 block font-semibold">{t[k]}</label>
                <input id={`${uid}${k}`} className="field" inputMode="decimal" autoComplete="off" maxLength={8} value={own[k]} placeholder="0" onChange={(e) => setOwn({ ...own, [k]: digits(e.target.value) })} />
              </div>
            ))}
            <p className="col-span-full text-steel">{t.otherNote}</p>
          </div>
        )}
        {!other && <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {(["length", "height", "openings"] as const).map((k) => (
            <div key={k} className={k === "openings" ? "col-span-2 sm:col-span-1" : ""}>
              <label htmlFor={`${uid}${k}`} className="mb-1.5 block font-semibold">{t[k]}</label>
              <input id={`${uid}${k}`} className="field" inputMode="decimal" autoComplete="off" maxLength={8} value={size[k]} placeholder="0" onChange={(e) => setSize({ ...size, [k]: digits(e.target.value) })} />
            </div>
          ))}
        </div>}
        {!other && m.kind !== "none" && (
          <fieldset>
            <legend className="mb-2 font-semibold">{m.kind === "wall" ? t.thickness : m.kind === "layer" ? t.layer : t.coats}</legend>
            <div className="flex flex-wrap gap-2">
              {m.options.map((o) => (
                <label key={o} className={chip}>
                  <input type="radio" name={`${uid}o`} className="sr-only" checked={o === option} onChange={() => setOption(o)} />
                  {o}
                </label>
              ))}
            </div>
          </fieldset>
        )}
      </div>
      <div className="flex flex-col bg-paper p-5 [clip-path:polygon(0_0,100%_0,100%_calc(100%_-_2.75rem),calc(100%_-_2.75rem)_100%,0_100%)] sm:p-9">
        <p className="text-steel">{other ? t.result : `${t.area}: ${show(area)} ${units.find((u) => u.id === "m2")![lang]}`}</p>
        <output aria-live="polite" className="mt-3 block font-display font-extrabold leading-none">
          <span className="block text-2xl [overflow-wrap:anywhere]">{name || t.other}</span>
          <span className="mt-1 block text-6xl tabular-nums sm:text-7xl">{show(amount)} <span className="text-3xl">{unit}</span></span>
        </output>
        <span aria-hidden="true" className="scale my-5 text-field" style={{ "--fill-x": Math.min(1, (other ? amount : area) / 100) } as React.CSSProperties} />
        <p className="mb-6 text-steel">{"bag" in m && !other && `${t.bag.replace("{kg}", String(m.bag))} `}{t.note}</p>
        <button type="button" disabled={!amount || !name} onClick={() => setNamedItem(name, String(amount), unitId)} className={`w-full disabled:cursor-not-allowed disabled:opacity-50 sm:mr-8 sm:w-auto sm:self-start lg:mt-auto [--icon-move:none] ${added ? "btn-dark [--icon:var(--icon-check)]" : "btn-accent [--icon:var(--icon-plus)]"}`}>
          {added ? t.added : t.add}
        </button>
      </div>
    </div>
  );
}
