import type { Metadata } from "next";
import { dictionaries, langs } from "@content/index.ts";
import { Logo } from "@/components/Logo";
import { fontClass } from "./fonts";
import "./globals.css";

export const metadata: Metadata = { title: "404 | ENTERTRADE", robots: { index: false } };

export default function NotFound() {
  return (
    <html lang="ru" className={fontClass}>
      <body>
        <main className="wrap py-10">
          <Logo />
          {langs.map((lang) => {
            const { htmlLang, notFound, nav } = dictionaries[lang];
            const H = lang === "ru" ? "h1" : "h2";
            return (
              <section key={lang} lang={htmlLang} className="mt-14">
                <H className="h-section">{notFound.title}</H>
                <p className="mt-4 text-lg text-steel">{notFound.text}</p>
                <p className="mt-6 flex flex-wrap gap-4">
                  <a href={`/${lang}/catalog`} className="btn-accent">{nav.catalog}</a>
                  <a href={`/${lang}`} className="btn-line">{nav.home}</a>
                </p>
              </section>
            );
          })}
        </main>
      </body>
    </html>
  );
}
