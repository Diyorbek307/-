"use client";
import { useId, useState } from "react";
import { categories } from "@content/categories.ts";
import type { Lang } from "@content/index.ts";
import type { Dictionary } from "@content/ru.ts";
import { units } from "@content/units.ts";
import { estimate, materials } from "@/lib/calc.ts";
import { setNamedItem, useDraft } from "@/lib/requestStore.ts";

const names = categories.flatMap((c) => c.items.map((i) => i.name));

/** Мини-расчёт: размеры стены или пола превращаются в количество и попадают в заявку */
export function Calculator({ lang, t }: { lang: Lang; t: Dictionary["home"]["calc"] }) {
  const uid = useId();
  const [index, setIndex] = useState(0);
  const [option, setOption] = useState<number>(200);
  const [size, setSize] = useState({ length: "10", height: "3", openings: "" });
  const m = materials[index];
  const { area, amount } = estimate(index, option, size.length, size.height, size.openings);
  const name = names.find((n) => n.ru === m.key)![lang], unit = units.find((u) => u.id === m.unit)![lang];
  const added = useDraft().items.some((i) => i.name === name && i.qty === String(amount) && i.unit === m.unit);
  const show = (n: number) => n.toLocaleString("ru-RU");
  const pick = (i: number) => { setIndex(i); setOption(materials[i].options[1] ?? 0); };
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
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {(["length", "height", "openings"] as const).map((k) => (
            <div key={k} className={k === "openings" ? "col-span-2 sm:col-span-1" : ""}>
              <label htmlFor={`${uid}${k}`} className="mb-1.5 block font-semibold">{t[k]}</label>
              <input id={`${uid}${k}`} className="field" inputMode="decimal" autoComplete="off" maxLength={8} value={size[k]} placeholder="0" onChange={(e) => setSize({ ...size, [k]: e.target.value.replace(/[^\d.,]/g, "") })} />
            </div>
          ))}
        </div>
        {m.kind !== "none" && (
          <fieldset>
            <legend className="mb-2 font-semibold">{m.kind === "wall" ? t.thickness : t.coats}</legend>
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
        <p className="text-steel">{t.area}: {show(area)} {units.find((u) => u.id === "m2")![lang]}</p>
        <output aria-live="polite" className="mt-3 block font-display font-extrabold leading-none">
          <span className="block text-2xl">{name}</span>
          <span className="mt-1 block text-6xl tabular-nums sm:text-7xl">{show(amount)} <span className="text-3xl">{unit}</span></span>
        </output>
        <span aria-hidden="true" className="scale my-5 text-field" style={{ "--fill-x": Math.min(1, area / 100) } as React.CSSProperties} />
        <p className="mb-6 text-steel">{t.note}</p>
        <button type="button" disabled={!amount} onClick={() => setNamedItem(name, String(amount), m.unit)} className={`w-full disabled:cursor-not-allowed disabled:opacity-50 sm:mr-8 sm:w-auto sm:self-start lg:mt-auto [--icon-move:none] ${added ? "btn-dark [--icon:var(--icon-check)]" : "btn-accent [--icon:var(--icon-plus)]"}`}>
          {added ? t.added : t.add}
        </button>
      </div>
    </div>
  );
}
