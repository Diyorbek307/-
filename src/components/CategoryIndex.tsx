import { categories } from "@content/categories.ts";
import type { Lang } from "@content/index.ts";
import { Render } from "./Render";
import { TiltLink } from "./TiltLink";

/** Карточки категорий с 3D-моделями. except: slug, который не показывать */
export function CategoryIndex({ lang, heading: H, except }: { lang: Lang; heading: "h2" | "h3"; except?: string }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
      {categories.filter((c) => c.slug !== except).map((c) => (
        <li key={c.slug} className="rise">
          <TiltLink href={`/${lang}/catalog/${c.slug}`} className="flex h-full flex-col bg-[#dde1e6] p-3.5 hover:bg-accent sm:p-5">
            <Render name={c.slug} className="pop-2 pointer-events-none w-full" />
            <H className="pop-1 mt-2 text-[1.35rem] leading-[1.05] sm:text-3xl">{c.name[lang]}</H>
            <p className="pop-1 mt-2 text-sm leading-snug sm:text-base">{c.items.map((i) => i.name[lang]).join(", ")}</p>
          </TiltLink>
        </li>
      ))}
    </ul>
  );
}
