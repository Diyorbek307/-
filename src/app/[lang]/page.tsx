import type { Metadata } from "next";
import Link from "next/link";
import { contacts } from "@content/contacts.ts";
import { tel } from "@/components/ContactLines";
import { CategoryIndex } from "@/components/CategoryIndex";
import { Converge } from "@/components/Converge";
import { QuickList } from "@/components/QuickList";
import { pageLang, pageMeta } from "@/lib/seo.ts";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { lang, t } = await pageLang(props);
  return pageMeta(lang, "", t.home.seoTitle, t.home.seoDescription);
}

export default async function Home(props: Props) {
  const { lang, t } = await pageLang(props);
  const h = t.home;
  return (
    <>
      <section className="wrap grid items-center gap-12 pb-16 pt-10 lg:grid-cols-[7fr_5fr] lg:gap-14 lg:pb-24 lg:pt-20">
        <div>
          <h1 className="text-[2.9rem] leading-[0.95] sm:text-7xl xl:text-[5.5rem]">{h.title}</h1>
          <p className="mt-6 text-xl sm:text-2xl">{h.lead}</p>
          <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-7">
            <a href="#request" className="btn-accent min-h-15 px-9 text-lg">{t.cta.request}</a>
            <a href={tel} className="py-2 text-center text-xl font-semibold hover:underline">{contacts.phone}</a>
          </div>
        </div>
        <QuickList lang={lang} />
      </section>

      <section aria-labelledby="cats" className="wrap py-16 lg:py-24">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 lg:mb-12">
          <h2 id="cats" className="h-section">{h.categoriesTitle}</h2>
          <Link href={`/${lang}/catalog`} className="link py-1 font-semibold">{h.categoriesAll}</Link>
        </div>
        <CategoryIndex lang={lang} heading="h3" />
      </section>

      <section aria-labelledby="steps" className="bg-paper">
        <div className="wrap py-16 lg:py-24">
          <h2 id="steps" className="h-section">{h.stepsTitle}</h2>
          <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:mt-14 lg:grid-cols-4 lg:gap-6">
            {h.steps.map((s, i) => (
              <li key={s.title} className="grid grid-cols-[3.5rem_1fr] border-t-4 border-graphite pt-4 first:border-accent lg:block">
                <span aria-hidden="true" className="font-display text-5xl font-extrabold leading-none lg:text-7xl">{i + 1}</span>
                <div>
                  <h3 className="text-2xl leading-tight lg:mt-6 lg:text-3xl">{s.title}</h3>
                  <p className="mt-2 text-lg text-steel">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="why" className="wrap py-16 lg:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2 id="why" className="h-section">{h.whyTitle}</h2>
            <p className="mt-5 max-w-lg text-lg text-steel">{h.whyText}</p>
          </div>
          <Converge />
        </div>
        <ul className="mt-12 grid gap-8 lg:mt-16 lg:grid-cols-3">
          {h.why.map((w) => (
            <li key={w.title}>
              <h3 className="text-3xl leading-tight">{w.title}</h3>
              <p className="mt-2 text-lg text-steel">{w.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="faq" className="wrap grid gap-8 pb-20 lg:grid-cols-[5fr_7fr] lg:gap-16 lg:pb-28">
        <h2 id="faq" className="h-section">{h.faqTitle}</h2>
        <div className="border-t border-graphite">
          {h.faq.map((f) => (
            <details key={f.q} className="group border-b border-line">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-xl font-semibold [&::-webkit-details-marker]:hidden">
                {f.q}
                <svg viewBox="0 0 16 16" className="size-5 shrink-0 transition-transform group-open:rotate-45" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="M8 1v14M1 8h14" /></svg>
              </summary>
              <p className="max-w-2xl pb-6 text-lg text-steel">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
