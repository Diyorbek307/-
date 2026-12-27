import { categories } from "@content/categories.ts";
import type { Lang } from "@content/index.ts";
import { Render } from "./Render";
import { TiltLink } from "./TiltLink";

/** Карточки категорий с 3D-моделями. except: slug, который не показывать */
export function CategoryIndex({ lang, heading: H, except }: { lang: Lang; heading: "h2" | "h3"; except?: string }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-8 sm:gap-y-14 md:grid-cols-3 lg:grid-cols-4">
      {categories.filter((c) => c.slug !== except).map((c) => (
        <li key={c.slug} className="rise">
          <TiltLink href={`/${lang}/catalog/${c.slug}`} className="block h-full rounded-[2rem] text-center">
            <span className="relative block [transform-style:preserve-3d]">
              <span className="podium absolute inset-[7%] rounded-full" />
              <Render name={c.slug} className="pop-2 pointer-events-none relative w-full" />
            </span>
            <H className="pop-1 mt-3 text-[1.35rem] leading-[1.05] sm:text-3xl">{c.name[lang]}</H>
            <p className="pop-1 mx-auto mt-2 max-w-64 text-sm leading-snug text-steel sm:text-base">{c.items.map((i) => i.name[lang]).join(", ")}</p>
          </TiltLink>
        </li>
      ))}
    </ul>
  );
}
