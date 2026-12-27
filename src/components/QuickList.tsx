import { dictionaries, type Lang } from "@content/index.ts";
import { ItemsEditor } from "./ItemsEditor";

/** Лист на первом экране: клиент начинает заявку, не прокручивая страницу */
export function QuickList({ lang }: { lang: Lang }) {
  const { home: t, request } = dictionaries[lang];
  const { item, itemPlaceholder, qty, unit, addItem, removeItem } = request;
  return (
    <div className="rounded-[2rem] bg-white shadow-[0_30px_60px_-25px_rgb(27_30_34/0.5)] ring-1 ring-line sm:rounded-[2.5rem]">
      <div className="px-5 pt-6 sm:px-9 sm:pt-8">
        <h2 className="text-3xl leading-none">{t.sheetTitle}</h2>
        <p className="mt-1.5 text-steel">{t.sheetText}</p>
      </div>
      <div className="p-5 sm:px-9 sm:pb-8">
        <ItemsEditor lang={lang} t={{ item, itemPlaceholder, qty, unit, addItem, removeItem }} />
        <a href="#request" className="btn-line mt-5 w-full">{t.sheetNext}</a>
        <p className="mt-3 text-steel">{t.sheetFile}</p>
      </div>
    </div>
  );
}
