import Link from "next/link";
import { dictionaries, type Lang } from "@content/index.ts";
import { url } from "@/lib/seo.ts";

type Props = { lang: Lang; title: string; lead?: string; path: string; parent?: { path: string; label: string } };

/** Хлебные крошки, заголовок страницы и вводный текст */
export function PageHead({ lang, title, lead, path, parent }: Props) {
  const { nav } = dictionaries[lang];
  const trail = [{ path: "", label: nav.home }, ...(parent ? [parent] : [])];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [...trail, { path, label: title }].map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.label, item: url(lang, c.path) })),
  };
  return (
    <div className="wrap pb-10 pt-6 lg:pb-14 lg:pt-10">
      <nav aria-label={nav.crumbs}>
        <ol className="flex flex-wrap gap-x-2 text-steel">
          {trail.map((c) => (
            <li key={c.path} className="flex gap-2"><Link href={`/${lang}${c.path}`} className="inline-block py-1.5 hover:underline">{c.label}</Link><span aria-hidden="true" className="py-1.5">/</span></li>
          ))}
          <li aria-current="page" className="py-1.5 text-graphite">{title}</li>
        </ol>
      </nav>
      <h1 className="h-page mt-6 max-w-5xl lg:mt-10">{title}</h1>
      {lead && <p className="mt-5 max-w-2xl text-xl">{lead}</p>}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </div>
  );
}
