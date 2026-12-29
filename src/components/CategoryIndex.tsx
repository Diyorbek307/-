import { categories } from "@content/categories.ts";
import type { Lang } from "@content/index.ts";
import { Render } from "./Render";
import { TiltLink } from "./TiltLink";

/** Карточки категорий с 3D-моделями. except: slug, который не показывать */
export function CategoryIndex({ lang, heading: H, except }: { lang: Lang; heading: "h2" | "h3"; except?: string }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 md:grid-cols-3 lg:grid-cols-4">
      {categories.filter((c) => c.slug !== except).map((c) => (
        <li key={c.slug} className="rise">
          <TiltLink href={`/${lang}/catalog/${c.slug}`} className="cat plate flex h-full flex-col p-3 pt-0 [--cut:2.75rem] sm:p-5 sm:pt-0 sm:[--cut:3.5rem]">
            <Render name={c.slug} className="pointer-events-none -mt-3 w-full sm:-mt-5" />
            <span aria-hidden="true" className="scale mt-1 text-field" />
            <H className="mt-3 text-[1.3rem] leading-[1.05] [overflow-wrap:anywhere] sm:text-[1.7rem]">{c.name[lang]}</H>
            <p className="mt-2 pb-9 text-sm leading-snug text-steel sm:pb-8 sm:pr-8 sm:text-base">{c.items.map((i) => i.name[lang]).join(", ")}</p>
            <span aria-hidden="true" className="go absolute bottom-0 right-0 size-11 [clip-path:polygon(100%_0,100%_0,0_100%,0_100%)] sm:size-14" />
          </TiltLink>
        </li>
      ))}
    </ul>
  );
}
