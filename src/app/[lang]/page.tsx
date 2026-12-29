import type { Metadata } from "next";
import Link from "next/link";
import { contacts } from "@content/contacts.ts";
import { tel } from "@/components/ContactLines";
import { CategoryIndex } from "@/components/CategoryIndex";
import { Render } from "@/components/Render";
import { QuickList } from "@/components/QuickList";
import { Story } from "@/components/Story";
import { Hero3D } from "@/components/Hero3D";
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
      <section className="stage relative overflow-hidden rounded-b-[2.5rem] text-white lg:rounded-b-[5rem]">
        <Hero3D />
        <div className="wrap pointer-events-none relative pb-12 lg:flex lg:min-h-[44rem] lg:items-center lg:pb-40 lg:pt-14">
          <div className="*:pointer-events-auto lg:w-[46%]">
            <h1 className="text-[2.35rem] leading-none sm:text-6xl xl:text-7xl">{h.title}</h1>
            <p className="mt-4 font-display text-[2.1rem] font-extrabold leading-tight text-accent sm:text-5xl lg:mt-6">
              <span className="sr-only">{h.wordsPrefix} {h.wordsFinal}</span>
              <span aria-hidden="true" className="flex flex-wrap gap-x-[0.28em]">
                <span>{h.wordsPrefix}</span>
                <span className="grid whitespace-nowrap">
                  {h.words.map((w, i) => <span key={w} className="word" style={{ animationDelay: `${450 + i * 360}ms` }}>{w}</span>)}
                  <span className="word-last" style={{ animationDelay: `${450 + h.words.length * 360}ms` }}>{h.wordsFinal}</span>
                </span>
              </span>
            </p>
            <p className="mt-4 max-w-xl text-lg text-white/85 sm:text-xl lg:mt-6">{h.lead}</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-7 lg:mt-8">
              <a href="#request" className="btn-accent min-h-15 whitespace-nowrap px-9 text-lg">{t.cta.request}</a>
              <a href={tel} className="whitespace-nowrap py-2 text-center text-xl font-semibold hover:underline">{contacts.phone}</a>
            </div>
          </div>
        </div>
      </section>
      <div className="wrap relative pt-8 lg:-mt-24 lg:pt-0"><QuickList lang={lang} /></div>
      <div className="pt-16 lg:pt-24"><Story t={h.story} request={t.cta.request} /></div>

      <section aria-labelledby="cats" className="wrap py-16 lg:py-24">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 lg:mb-12">
          <h2 id="cats" className="h-section">{h.categoriesTitle}</h2>
          <Link href={`/${lang}/catalog`} className="link py-1 font-semibold">{h.categoriesAll}</Link>
        </div>
        <CategoryIndex lang={lang} heading="h3" />
      </section>

      <section aria-labelledby="steps" className="stage mx-2 overflow-hidden rounded-[2.5rem] text-white sm:mx-4 lg:rounded-[5rem]">
        <div className="wrap py-16 lg:py-24">
          <h2 id="steps" className="h-section">{h.stepsTitle}</h2>
          <ol className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:mt-10 lg:grid-cols-4">
            {h.steps.map((s, i) => (
              <li key={s.title} className="rise grid grid-cols-[8rem_1fr] items-center gap-5 sm:block">
                <Render name={`step-${i + 1}`} className="w-full sm:mx-auto sm:w-64" />
                <div className="sm:mt-4">
                  <h3 className="text-2xl leading-tight lg:text-3xl"><span className="text-accent">{i + 1}.</span> {s.title}</h3>
                  <p className="mt-2 text-lg text-white/80">{s.text}</p>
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
          <Render name="one" className="rise mx-auto -my-10 w-full max-w-xl" />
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
        <div className="space-y-3">
          {h.faq.map((f) => (
            <details key={f.q} className="group rounded-[1.75rem] bg-paper px-6 sm:px-8">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-xl font-semibold [&::-webkit-details-marker]:hidden">
                {f.q}
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent transition-transform group-open:rotate-45"><svg viewBox="0 0 16 16" className="size-4" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M8 2v12M2 8h12" /></svg></span>
              </summary>
              <p className="max-w-2xl pb-6 text-lg text-steel">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
