import { dictionaries, type Lang } from "@content/index.ts";
import { ItemsEditor } from "./ItemsEditor";

/** Лист на первом экране: клиент начинает заявку, не прокручивая страницу */
export function QuickList({ lang }: { lang: Lang }) {
  const { home: t, request } = dictionaries[lang];
  const { item, itemPlaceholder, qty, unit, addItem, removeItem } = request;
  return (
    <div className="plate drop-shadow-[0_24px_30px_rgb(27_30_34/0.22)] [--cut:2.25rem]">
      <div className="px-5 pt-6 sm:px-9 sm:pt-8">
        <h2 className="text-3xl leading-none">{t.sheetTitle}</h2>
        <p className="mt-1.5 text-steel">{t.sheetText}</p>
      </div>
      <div className="p-5 sm:px-9 sm:pb-8">
        <ItemsEditor lang={lang} t={{ item, itemPlaceholder, qty, unit, addItem, removeItem }} />
        <div className="mt-5 flex flex-col gap-4 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between sm:pr-6">
          <p className="text-steel max-sm:order-1">{t.sheetFile}</p>
          <a href="#request" className="btn-dark max-sm:w-full">{t.sheetNext}</a>
        </div>
      </div>
    </div>
  );
}
