import Link from "next/link";
import { contacts } from "@content/contacts.ts";
import { dictionaries, type Lang } from "@content/index.ts";
import { tel } from "./ContactLines";
import { Render } from "./Render";

/** Подвал: грузовик едет по шкале рулетки, под ней название во всю ширину */
export function Footer({ lang }: { lang: Lang }) {
  const t = dictionaries[lang];
  return (
    <footer className="stage relative -mt-px overflow-hidden pb-[calc(5.5rem+env(safe-area-inset-bottom))] text-white lg:pb-0">
      <div className="wrap pt-4">
        <div className="ml-auto aspect-[1.85] w-56 overflow-hidden sm:w-96"><Render name="step-4" className="-mt-[23%] w-full" /></div>
        <span aria-hidden="true" className="scale block text-white/45 [--fill-x:1]" />
        <div className="grid gap-10 py-12 md:grid-cols-[5fr_4fr_3fr] lg:py-16">
          <div>
            <p className="max-w-sm font-display text-3xl font-extrabold leading-tight">{t.footer}</p>
            <p className="mt-5 text-white/70">{contacts.company[lang]}<br />{t.about.labels.inn} {contacts.inn}</p>
          </div>
          <div>
            <a href={tel} className="whitespace-nowrap font-display text-4xl font-extrabold hover:text-accent">{contacts.phone}</a>
            <p className="mt-3 max-w-64 text-white/70">{contacts.address[lang]}</p>
          </div>
          <ul className="font-display text-2xl font-extrabold">
            {[["catalog", t.nav.catalog], ["about", t.nav.about], ["contacts", t.nav.contacts]].map(([path, label]) => (
              <li key={path}><Link href={`/${lang}/${path}`} className="inline-block py-1.5 hover:text-accent">{label}</Link></li>
            ))}
            <li><Link href={`/${lang}/privacy`} className="inline-block py-2 font-sans text-base font-normal text-white/70 hover:text-white">{t.nav.privacy}</Link></li>
          </ul>
        </div>
      </div>
      <svg aria-hidden="true" viewBox="0 0 1000 128" className="block w-full px-5 sm:px-8"><text x="0" y="148" textLength="1000" lengthAdjust="spacingAndGlyphs" fontSize="205" className="fill-white/10 font-display font-extrabold">ENTERTRADE</text></svg>
    </footer>
  );
}
