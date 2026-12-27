import type { Metadata } from "next";
import Link from "next/link";
import { contacts } from "@content/contacts.ts";
import { tel } from "@/components/ContactLines";
import { CategoryIndex } from "@/components/CategoryIndex";
import { Converge } from "@/components/Converge";
import { QuickList } from "@/components/QuickList";
import { TruckScene } from "@/components/TruckScene";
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
      <section className="overflow-hidden bg-graphite text-white">
        <div className="wrap grid items-center gap-x-12 gap-y-6 pb-12 pt-5 lg:grid-cols-[6fr_6fr] lg:pb-32 lg:pt-16">
          <div className="lg:order-2"><TruckScene /></div>
          <div>
            <h1 className="text-[2.35rem] leading-none sm:text-6xl xl:text-7xl">{h.title}</h1>
            <p className="mt-4 font-display text-[2.1rem] font-extrabold leading-tight text-accent sm:text-5xl lg:mt-6">
              <span className="sr-only">{h.wordsPrefix} {h.wordsFinal}</span>
              <span aria-hidden="true" className="flex flex-wrap gap-x-[0.28em]">
                <span>{h.wordsPrefix}</span>
                <span className="grid whitespace-nowrap">
                  {h.words.map((w, i) => <span key={w} className="word" style={{ animationDelay: `${680 + i * 360}ms` }}>{w}</span>)}
                  <span className="word-last" style={{ animationDelay: `${680 + h.words.length * 360}ms` }}>{h.wordsFinal}</span>
                </span>
              </span>
            </p>
            <p className="mt-4 max-w-xl text-lg text-white/85 sm:text-xl lg:mt-6">{h.lead}</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-7 lg:mt-8">
              <a href="#request" className="btn min-h-15 bg-accent px-9 text-lg text-graphite hover:bg-white">{t.cta.request}</a>
              <a href={tel} className="py-2 text-center text-xl font-semibold hover:underline">{contacts.phone}</a>
            </div>
          </div>
        </div>
      </section>
      <div className="wrap relative pt-8 lg:-mt-20 lg:pt-0"><QuickList lang={lang} /></div>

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
