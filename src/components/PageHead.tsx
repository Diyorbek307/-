import Link from "next/link";
import { dictionaries, type Lang } from "@content/index.ts";
import { url } from "@/lib/seo.ts";
import { Render } from "./Render";

type Props = { lang: Lang; title: string; lead?: string; path: string; parent?: { path: string; label: string }; image?: string; photo?: string };

/** Хлебные крошки, заголовок страницы и вводный текст */
export function PageHead({ lang, title, lead, path, parent, image, photo }: Props) {
  const { nav } = dictionaries[lang];
  const trail = [{ path: "", label: nav.home }, ...(parent ? [parent] : [])];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [...trail, { path, label: title }].map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.label, item: url(lang, c.path) })),
  };
  return (
    <div className={photo && "bevel-b relative isolate overflow-hidden bg-[#0d1015] text-white"}>
    {photo && <img src={photo} width={1600} height={900} alt="" fetchPriority="high" className="photo-head absolute inset-0 -z-10 size-full object-cover object-[62%_50%] lg:object-[50%_72%]" />}
    <div className={photo ? "wrap flex min-h-[34rem] flex-col justify-between pb-16 pt-6 lg:min-h-[42rem] lg:pb-28 lg:pt-10" : "wrap pb-10 pt-6 lg:pb-14 lg:pt-10"}>
      <nav aria-label={nav.crumbs}>
        <ol className={`flex flex-wrap gap-x-2 ${photo ? "text-white/80" : "text-steel"}`}>
          {trail.map((c) => (
            <li key={c.path} className="flex gap-2"><Link href={`/${lang}${c.path}`} className="inline-block py-1.5 hover:underline">{c.label}</Link><span aria-hidden="true" className="py-1.5">/</span></li>
          ))}
          <li aria-current="page" className={photo ? "py-1.5" : "py-1.5 text-graphite"}>{title}</li>
        </ol>
      </nav>
      <div className={image && "grid items-center gap-x-10 sm:grid-cols-[1fr_18rem] lg:grid-cols-[1fr_26rem]"}>
        <div>
          {/* длинное слово не должно вылезать за край узкого телефона */}
          <h1 className={`h-page mt-6 max-w-5xl lg:mt-10 ${title.split(" ").some((w) => w.length > 14) ? "max-sm:text-[min(2.75rem,9.7vw)]" : ""}`}>{title}</h1>
          {lead && <p className={`mt-5 text-xl ${photo ? "max-w-md" : "max-w-2xl"}`}>{lead}</p>}
        </div>
        {image && <Render name={image} eager className="mx-auto w-64 sm:w-full" />}
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </div>
    </div>
  );
}
