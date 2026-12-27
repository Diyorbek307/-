import type { Metadata } from "next";
import { categories } from "@content/categories.ts";
import { CategoryIndex } from "@/components/CategoryIndex";
import { PageHead } from "@/components/PageHead";
import { PriceButton } from "@/components/PriceButton";
import { fill, pageLang, pageMeta } from "@/lib/seo.ts";

type Props = { params: Promise<{ lang: string; slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => categories.map(({ slug }) => ({ slug }));

const find = async ({ params }: Props) => {
  const { slug } = await params;
  return categories.find((c) => c.slug === slug)!;
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { lang, t } = await pageLang(props);
  const c = await find(props);
  const values = { name: c.name[lang], items: c.items.map((i) => i.name[lang]).join(", ") };
  return pageMeta(lang, `/catalog/${c.slug}`, fill(t.catalog.categorySeo, values), fill(t.catalog.categorySeoDescription, values));
}

export default async function CategoryPage(props: Props) {
  const { lang, t } = await pageLang(props);
  const c = await find(props);
  return (
    <>
      <PageHead lang={lang} title={c.name[lang]} lead={c.intro[lang]} path={`/catalog/${c.slug}`} image={c.slug} parent={{ path: "/catalog", label: t.nav.catalog }} />
      <section aria-label={c.name[lang]} className="wrap pb-16 lg:pb-24">
        <p className="mb-6 max-w-2xl text-steel">{t.catalog.added}</p>
        <ul className="space-y-3">
          {c.items.map((i) => (
            <li key={i.name.ru} className="grid gap-x-8 gap-y-4 rounded-[2rem] bg-paper p-5 sm:px-8 sm:py-6 sm:grid-cols-[1fr_auto] sm:items-center">
              <div>
                <h2 className="text-3xl leading-tight">{i.name[lang]}</h2>
                <p className="mt-1 text-lg text-steel">{i.hint[lang]}</p>
              </div>
              <PriceButton name={i.name[lang]} unit={i.unit} label={t.cta.price} added={t.catalog.inRequest} />
            </li>
          ))}
        </ul>
        <a href="#request" className="btn-line mt-8 w-full sm:w-auto">{t.catalog.goToRequest}</a>
      </section>
      <section aria-labelledby="other" className="mx-2 mb-16 rounded-[2.5rem] bg-paper sm:mx-4 lg:rounded-[5rem]">
        <div className="wrap py-16 lg:py-24">
          <h2 id="other" className="h-section mb-8">{t.catalog.other}</h2>
          <CategoryIndex lang={lang} heading="h3" except={c.slug} />
        </div>
      </section>
    </>
  );
}
