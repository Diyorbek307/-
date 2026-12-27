import type { Metadata } from "next";
import type { ReactNode } from "react";
import { contacts } from "@content/contacts.ts";
import { contactValue, tel } from "@/components/ContactLines";
import { PageHead } from "@/components/PageHead";
import { pageLang, pageMeta } from "@/lib/seo.ts";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { lang, t } = await pageLang(props);
  return pageMeta(lang, "/contacts", t.contacts.seoTitle, t.contacts.seoDescription);
}

export default async function Contacts(props: Props) {
  const { lang, t } = await pageLang(props);
  const c = t.contacts;
  const { lon, lat, zoom } = contacts.map;
  const point = `ll=${lon}%2C${lat}&z=${zoom}&pt=${lon}%2C${lat}%2Cpm2rdm`;
  const rows: [string, ReactNode][] = [
    [c.phone, <a key="p" href={tel} className="whitespace-nowrap font-display text-4xl font-extrabold hover:underline">{contacts.phone}</a>],
    [c.address, contacts.address[lang]],
    [c.telegram, contactValue("telegram")],
    [c.email, contactValue("email")],
  ];
  return (
    <>
      <PageHead lang={lang} title={c.title} path="/contacts" />
      <div className="wrap grid gap-10 pb-20 lg:grid-cols-[5fr_7fr] lg:gap-16 lg:pb-28">
        <div>
          <dl className="space-y-6 text-xl">
            {rows.filter(([, v]) => v).map(([label, value]) => (
              <div key={label}><dt className="text-base text-steel">{label}</dt><dd className="mt-1">{value}</dd></div>
            ))}
          </dl>
          <a href={`https://yandex.com/maps/?${point}`} target="_blank" rel="noopener noreferrer" className="btn-line mt-8 w-full sm:w-auto">{c.route}</a>
        </div>
        <iframe src={`https://yandex.com/map-widget/v1/?${point}&lang=ru_RU`} title={c.mapTitle} loading="lazy" allowFullScreen className="h-[26rem] w-full rounded-[2rem] bg-paper lg:rounded-[3rem] lg:h-[34rem]" />
      </div>
    </>
  );
}
