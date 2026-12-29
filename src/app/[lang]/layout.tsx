import type { Viewport } from "next";
import type { ReactNode } from "react";
import { contacts, isFilled } from "@content/contacts.ts";
import { langs } from "@content/index.ts";
import { units } from "@content/units.ts";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Assistant } from "@/components/Assistant";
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
      <body>
        <a href="#main" className="sr-only z-50 bg-graphite p-4 text-white focus:not-sr-only focus:fixed focus:left-2 focus:top-2">{t.skip}</a>
        <Header lang={lang} nav={t.nav} request={t.cta.request} phone={contacts.phone} />
        <main id="main" tabIndex={-1} className="overflow-x-clip outline-none">
          {children}
          <RequestSection lang={lang} />
        </main>
        <Footer lang={lang} />
        <div className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 grid grid-cols-2 gap-1 bg-white p-1.5 shadow-[0_12px_32px_-6px_rgb(27_30_34/0.45)] ring-1 ring-line lg:hidden">
          <a href={tel} className="grid h-13 place-items-center text-lg font-semibold active:bg-paper">{t.cta.call}</a>
          <a href="#request" className="btn-accent text-lg">{t.cta.requestShort}</a>
        </div>
        <Assistant lang={lang} t={t.bot} faq={t.home.faq} units={Object.fromEntries(units.map((u) => [u.id, u[lang]]))} phone={contacts.phone} address={contacts.address[lang]} call={t.cta.call} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organization).replace(/</g, "\\u003c") }} />
      </body>
    </html>
  );
}
