import type { Metadata } from "next";
import type { ReactNode } from "react";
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
      <PageHead lang={lang} title={t.about.title} lead={t.about.lead} path="/about" />
      <div className="wrap grid gap-12 pb-20 lg:grid-cols-2 lg:gap-20 lg:pb-28">
        <div className="space-y-5 text-lg">{t.about.paragraphs.map((p) => <p key={p}>{p}</p>)}</div>
        <section aria-labelledby="req">
          <h2 id="req" className="text-4xl leading-none">{t.about.requisites}</h2>
          <dl className="mt-6 border-t-2 border-graphite">
            {rows.filter(([, v]) => v).map(([label, value]) => (
              <div key={label} className="grid grid-cols-[7.5rem_1fr] gap-4 border-b border-line py-3.5 text-lg sm:grid-cols-[11rem_1fr]">
                <dt className="text-steel">{label}</dt>
                <dd className="font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  );
}
