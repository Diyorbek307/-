import type { Metadata } from "next";
import { CategoryIndex } from "@/components/CategoryIndex";
import { PageHead } from "@/components/PageHead";
import { pageLang, pageMeta } from "@/lib/seo.ts";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { lang, t } = await pageLang(props);
  return pageMeta(lang, "/catalog", t.catalog.seoTitle, t.catalog.seoDescription);
}

export default async function Catalog(props: Props) {
  const { lang, t } = await pageLang(props);
  return (
    <>
      <PageHead lang={lang} title={t.catalog.title} lead={t.catalog.lead} path="/catalog" />
      <div className="wrap pb-20 lg:pb-28"><CategoryIndex lang={lang} heading="h2" /></div>
    </>
  );
}
