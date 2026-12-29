import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { categories } from "@content/categories.ts";
import { contacts, isFilled } from "@content/contacts.ts";
import { contactValue, tel } from "@/components/ContactLines";
import { PageHead } from "@/components/PageHead";
import { pageLang, pageMeta } from "@/lib/seo.ts";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { lang, t } = await pageLang(props);
  return pageMeta(lang, "/about", t.about.seoTitle, t.about.seoDescription);
}

export default async function About(props: Props) {
  const { lang, t } = await pageLang(props);
  const l = t.about.labels;
  const optional = (["director", "bankAccount", "bankName", "mfo", "oked"] as const)
    .filter((k) => isFilled(contacts[k]))
    .map((k): [string, ReactNode] => [l[k], contacts[k]]);
  const rows: [string, ReactNode][] = [
    [l.company, contacts.company[lang]],
    [l.inn, contacts.inn],
    ...optional,
    [l.address, contacts.address[lang]],
    [l.phone, <a key="p" href={tel} className="link whitespace-nowrap">{contacts.phone}</a>],
    [l.email, contactValue("email")],
  ];
  return (
    <>
      <PageHead lang={lang} title={t.about.title} lead={t.about.lead} path="/about" photo="/3d/story/7.webp?v=2" />
      <div className="wrap grid items-center gap-12 py-16 lg:grid-cols-[6fr_5fr] lg:gap-20 lg:py-24">
        <div>
          <p className="font-display text-3xl font-extrabold leading-[1.15] tracking-tight sm:text-4xl">{t.about.paragraphs[0]}</p>
          {t.about.paragraphs.slice(1).map((p) => <p key={p} className="mt-6 max-w-xl text-lg text-steel">{p}</p>)}
        </div>
        <section aria-labelledby="req" className="nameplate">
          {["left-4 top-4", "right-4 top-4", "bottom-4 left-4", "bottom-4 right-4"].map((c) => <i key={c} aria-hidden="true" className={c} />)}
          <h2 id="req" className="text-4xl leading-none">{t.about.requisites}</h2>
          <dl className="mt-6 border-t-2 border-graphite">
            {rows.filter(([, v]) => v).map(([label, value]) => (
              <div key={label} className="grid grid-cols-[6rem_1fr] gap-4 border-b border-graphite/25 py-3.5 text-lg last:border-0 sm:grid-cols-[8rem_1fr]">
                <dt className="text-graphite/75">{label}</dt>
                <dd className="font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
      <section aria-labelledby="order" className="bevel-x bg-graphite py-20 text-white lg:py-28">
        <div className="wrap">
          <h2 id="order" className="h-section">{t.about.orderTitle}</h2>
          <ol className="mt-10 lg:mt-14">
            {t.about.order.map((s, n) => (
              <li key={s.title} className="grid gap-x-10 gap-y-5 pb-10 md:grid-cols-2 lg:grid-cols-[4fr_4fr_4fr] lg:pb-12">
                <span aria-hidden="true" className="scale text-white/45 md:col-span-2 lg:col-span-3" style={{ "--fill-x": (n + 1) / 4 } as CSSProperties} />
                <h3 className="text-3xl leading-none md:col-span-2 lg:col-span-1"><span className="text-accent">{n + 1}.</span> {s.title}</h3>
                {[[t.about.you, s.you], [t.about.we, s.we]].map(([label, text]) => (
                  <div key={label}><p className="font-semibold text-white">{label}</p><p className="mt-1.5 text-lg text-white/75">{text}</p></div>
                ))}
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section aria-labelledby="whom" className="wrap py-20 lg:py-28">
        <h2 id="whom" className="h-section">{t.about.forTitle}</h2>
        <ul className="mt-10 grid gap-4 lg:grid-cols-2">
          {t.about.forWhom.map((x, n) => (
            <li key={x.title} className="shot relative isolate flex min-h-[26rem] flex-col justify-end overflow-hidden bg-graphite p-6 pr-14 text-white sm:min-h-[30rem] sm:p-10 sm:pr-16">
              <img src={`/3d/story/${[4, 6][n]}.webp?v=2`} width={1600} height={900} alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover" />
              <span aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-[#0d1015] from-25% to-transparent to-90%" />
              <h3 className="text-4xl leading-none">{x.title}</h3>
              <p className="mt-4 max-w-lg text-lg">{x.text}</p>
            </li>
          ))}
        </ul>
        <h2 className="h-section mt-20 lg:mt-28">{t.about.goodsTitle}</h2>
        <ul className="mt-10 grid border-t-2 border-graphite md:grid-cols-2 md:gap-x-12">
          {categories.map((c) => (
            <li key={c.slug} className="border-b border-line">
              <Link href={`/${lang}/catalog/${c.slug}`} className="group block py-5">
                <span className="flex items-baseline justify-between gap-4 font-display text-2xl font-extrabold leading-tight group-hover:underline group-hover:decoration-accent group-hover:underline-offset-4">{c.name[lang]}<span aria-hidden="true" className="text-accent">→</span></span>
                <span className="mt-1.5 block text-steel">{c.items.map((x) => x.name[lang]).join(", ")}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
