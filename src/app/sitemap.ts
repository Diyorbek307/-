import type { MetadataRoute } from "next";
import { categories } from "@content/categories.ts";
import { langs } from "@content/index.ts";
import { alternates, url } from "@/lib/seo.ts";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", "/catalog", ...categories.map((c) => `/catalog/${c.slug}`), "/about", "/contacts", "/privacy"];
  return paths.flatMap((path) => langs.map((lang) => ({ url: url(lang, path), alternates: { languages: alternates(path) } })));
}
