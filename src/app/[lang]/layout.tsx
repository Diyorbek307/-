import type { Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { contacts, isFilled } from "@content/contacts.ts";
import { langs } from "@content/index.ts";
import { Header } from "@/components/Header";
import { Logo } from "@/components/Logo";
import { RequestSection } from "@/components/RequestSection";
import { tel } from "@/components/ContactLines";
import { pageLang, url } from "@/lib/seo.ts";
import { fontClass } from "../fonts";
import "../globals.css";

export const dynamicParams = false;
export const generateStaticParams = () => langs.map((lang) => ({ lang }));
export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover" };

export default async function Layout({ children, params }: { children: ReactNode; params: Promise<{ lang: string }> }) {
  const { lang, t } = await pageLang({ params });
  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "ENTERTRADE",
    legalName: contacts.company[lang],
    taxID: contacts.inn,
    url: url(lang),
    telephone: contacts.phone.replace(/\s/g, ""),
    ...(isFilled(contacts.email) && { email: contacts.email }),
    address: { "@type": "PostalAddress", streetAddress: contacts.street[lang], addressLocality: contacts.city[lang], addressCountry: "UZ" },
    areaServed: "UZ",
  };
  return (
    <html lang={t.htmlLang} className={fontClass} data-scroll-behavior="smooth">
      <body className="pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
        <a href="#main" className="sr-only z-50 bg-graphite p-4 text-white focus:not-sr-only focus:fixed focus:left-2 focus:top-2">{t.skip}</a>
        <Header lang={lang} nav={t.nav} request={t.cta.request} phone={contacts.phone} />
        <main id="main" tabIndex={-1} className="outline-none">
          {children}
          <RequestSection lang={lang} />
        </main>
        <footer className="wrap flex flex-col gap-6 py-10 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Logo />
            <p className="mt-3 max-w-sm text-steel">{t.footer}</p>
            <p className="mt-3 text-steel">{contacts.company[lang]}, {t.about.labels.inn} {contacts.inn}</p>
          </div>
          <ul className="flex flex-wrap gap-x-6">
            {[["catalog", t.nav.catalog], ["about", t.nav.about], ["contacts", t.nav.contacts], ["privacy", t.nav.privacy]].map(([path, label]) => (
              <li key={path}><Link href={`/${lang}/${path}`} className="inline-block py-2.5 hover:underline">{label}</Link></li>
            ))}
          </ul>
        </footer>
        <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 border-t border-graphite bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
          <a href={tel} className="grid h-16 place-items-center text-lg font-semibold active:bg-paper">{t.cta.call}</a>
          <a href="#request" className="grid h-16 place-items-center bg-accent text-lg font-semibold active:bg-accent-dark">{t.cta.requestShort}</a>
        </div>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organization).replace(/</g, "\\u003c") }} />
      </body>
    </html>
  );
}
