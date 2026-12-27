import Link from "next/link";
import { categories } from "@content/categories.ts";
import type { Lang } from "@content/index.ts";

/** Список категорий крупными строками. except: slug, который не показывать */
export function CategoryIndex({ lang, heading: H, except }: { lang: Lang; heading: "h2" | "h3"; except?: string }) {
  return (
    <ul className="border-t-2 border-graphite">
      {categories.filter((c) => c.slug !== except).map((c) => (
        <li key={c.slug} className="border-b border-line">
          <Link href={`/${lang}/catalog/${c.slug}`} className="group grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1.5 py-5 transition-colors hover:bg-accent sm:px-4 lg:grid-cols-[5fr_6fr_auto] lg:py-6">
            <H className="text-[1.9rem] leading-none lg:text-4xl">{c.name[lang]}</H>
            <p className="col-start-1 text-steel group-hover:text-graphite lg:col-start-2 lg:text-lg">{c.items.map((i) => i.name[lang]).join(", ")}</p>
            <svg viewBox="0 0 24 24" className="col-start-2 row-span-2 row-start-1 size-7 lg:col-start-3 lg:row-span-1" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="M3 12h17M13 5l7 7-7 7" /></svg>
          </Link>
        </li>
      ))}
    </ul>
  );
}
