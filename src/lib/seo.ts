import type { Metadata } from "next";
import { contacts } from "@content/contacts.ts";
import { dictionaries, type Lang } from "@content/index.ts";

export const url = (lang: Lang, path = "") => `${contacts.siteUrl}/${lang}${path}`;
export const alternates = (path = "") => ({ ru: url("ru", path), "uz-Cyrl": url("uz", path), "x-default": url("ru", path) });
export const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, k) => values[k] ?? "");

export function pageMeta(lang: Lang, path: string, title: string, description: string): Metadata {
  const fullTitle = title.includes("ENTERTRADE") ? title : `${title} | ENTERTRADE`;
  return {
    metadataBase: new URL(contacts.siteUrl),
    title: fullTitle,
    description,
    alternates: { canonical: url(lang, path), languages: alternates(path) },
    openGraph: {
      type: "website",
      siteName: "ENTERTRADE",
      title: fullTitle,
      description,
      url: url(lang, path),
      locale: lang === "ru" ? "ru_RU" : "uz_UZ",
      images: [{ url: `/og-${lang}.png`, width: 1200, height: 630, alt: dictionaries[lang].home.title }],
    },
    twitter: { card: "summary_large_image" },
  };
}

type Params = { params: Promise<{ lang: string }> };
/** Язык и тексты текущей страницы */
export async function pageLang({ params }: Params) {
  const lang = (await params).lang as Lang;
  return { lang, t: dictionaries[lang] };
}
