import { dictionaries, type Lang } from "@content/index.ts";
import { ItemsEditor } from "./ItemsEditor";

/** Лист на первом экране: клиент начинает заявку, не прокручивая страницу */
export function QuickList({ lang }: { lang: Lang }) {
  const { home: t, request } = dictionaries[lang];
  const { item, itemPlaceholder, qty, unit, addItem, removeItem } = request;
  return (
    <div className="border-2 border-graphite bg-white">
      <div className="bg-graphite px-5 py-4 text-white sm:px-6">
        <h2 className="text-3xl leading-none">{t.sheetTitle}</h2>
        <p className="mt-1.5 text-white/80">{t.sheetText}</p>
      </div>
      <div className="p-5 sm:p-6">
        <ItemsEditor lang={lang} t={{ item, itemPlaceholder, qty, unit, addItem, removeItem }} />
        <a href="#request" className="btn-line mt-5 w-full">{t.sheetNext}</a>
        <p className="mt-3 text-steel">{t.sheetFile}</p>
      </div>
    </div>
  );
}
