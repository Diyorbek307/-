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
      <PageHead lang={lang} title={c.title} path="/contacts" photo="/video/site/3-end.webp?v=1" />
      <div className="wrap relative grid gap-4 pb-20 pt-8 lg:-mt-20 lg:grid-cols-[5fr_7fr] lg:pb-28 lg:pt-0">
        <div className="plate flex flex-col justify-between p-6 [--cut:2.75rem] sm:p-10">
          <dl className="space-y-6 text-xl">
            {rows.filter(([, v]) => v).map(([label, value]) => (
              <div key={label}><dt className="text-base text-steel">{label}</dt><dd className="mt-1">{value}</dd></div>
            ))}
          </dl>
          <a href={`https://yandex.com/maps/?${point}`} target="_blank" rel="noopener noreferrer" className="btn-dark mt-10 w-full sm:w-auto sm:self-start">{c.route}</a>
        </div>
        <iframe src={`https://yandex.com/map-widget/v1/?${point}&lang=ru_RU`} title={c.mapTitle} loading="lazy" allowFullScreen className="h-[26rem] w-full bg-paper [clip-path:polygon(0_0,100%_0,100%_calc(100%_-_2.75rem),calc(100%_-_2.75rem)_100%,0_100%)] lg:h-auto lg:min-h-[34rem]" />
        <section aria-labelledby="call" className="grid gap-6 pt-12 lg:col-span-2 lg:grid-cols-[5fr_7fr] lg:gap-4 lg:pt-16">
          <div><h2 id="call" className="text-4xl leading-none sm:text-5xl">{c.callTitle}</h2><p className="mt-4 max-w-sm text-lg text-steel">{c.callNote}</p></div>
          <ul className="grid border-t-2 border-graphite sm:grid-cols-2 sm:gap-x-10">
            {c.call.map((x) => <li key={x} className="border-b border-line py-5 font-display text-2xl font-extrabold leading-tight">{x}</li>)}
          </ul>
        </section>
      </div>
    </>
  );
}
