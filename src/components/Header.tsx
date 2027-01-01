"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Lang } from "@content/index.ts";
import type { Dictionary } from "@content/ru.ts";
import { Logo } from "./Logo";

type Props = { lang: Lang; nav: Dictionary["nav"]; request: string; phone: string };

export function Header({ lang, nav, request, phone }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  // Переход по якорю (#request) стирает служебную запись Next в истории, и кнопка «Назад» с другой страницы меняла бы только адрес. Возвращаем запись на место.
  useEffect(() => {
    let state: unknown;
    const save = () => { state = history.state ?? state; }, restore = () => { if (!history.state && state) history.replaceState(state, ""); };
    addEventListener("click", save, true);
    addEventListener("hashchange", restore);
    return () => { removeEventListener("click", save, true); removeEventListener("hashchange", restore); };
  }, []);

  const links = [
    { href: `/${lang}/catalog`, label: nav.catalog },
    { href: `/${lang}/about`, label: nav.about },
    { href: `/${lang}/contacts`, label: nav.contacts },
  ];
  const current = (href: string) => (pathname === href ? "page" : pathname.startsWith(href + "/") ? "true" : undefined);
  const switchTo = (l: Lang) => pathname.replace(/^\/(ru|uz)(?=\/|$)/, `/${l}`);

  return (
    <header
      className="sticky top-0 z-40 border-b border-line bg-white"
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
    >
      <div className="wrap flex h-16 items-center gap-4 lg:gap-6 xl:gap-9">
        <Link href={`/${lang}`} aria-label={`ENTERTRADE, ${nav.home}`} className="mr-auto py-2">
          <Logo />
        </Link>
        <nav aria-label={nav.main} className="hidden self-stretch lg:block">
          <ul className="flex h-full">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} aria-current={current(l.href)} className="nav-link flex h-full items-center whitespace-nowrap px-3.5 font-display text-xl font-extrabold tracking-wide xl:px-5">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <a href={`tel:${phone.replace(/\s/g, "")}`} className="hidden whitespace-nowrap font-display text-xl font-extrabold tracking-wide hover:text-accent-dark xl:block">{phone}</a>
        <div role="group" aria-label={nav.lang} className="flex text-sm font-semibold">
          {(["ru", "uz"] as const).map((l) => (
            <Link
              key={l}
              href={switchTo(l)}
              scroll={false}
              hrefLang={l === "uz" ? "uz-Latn" : "ru"}
              lang={l === "uz" ? "uz-Latn" : "ru"}
              aria-current={l === lang ? "true" : undefined}
              aria-label={l === "ru" ? "Русский" : "Özbekça"}
              className="grid size-11 place-items-center text-steel hover:text-graphite aria-[current]:text-graphite aria-[current]:shadow-[inset_0_0_0_1px_var(--color-field)] lg:size-10"
            >
              {l === "ru" ? "Ру" : "Öz"}
            </Link>
          ))}
        </div>
        <a href="#request" className="btn-accent hidden self-stretch whitespace-nowrap px-6 lg:inline-flex xl:px-7">{request}</a>
        <button type="button" aria-expanded={open} aria-controls="menu" aria-label={nav.menu} onClick={() => setOpen(!open)} className="-mr-2 grid size-11 place-items-center lg:hidden">
          <svg viewBox="0 0 24 24" className="size-7" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
            <path d={open ? "M5 5l14 14M19 5L5 19" : "M3 6h18M3 12h18M3 18h18"} />
          </svg>
        </button>
      </div>
      <nav id="menu" aria-label={nav.menu} hidden={!open} className="border-t border-line lg:hidden">
        <ul className="wrap py-2">
          {links.map((l) => (
            <li key={l.href} className="border-b border-line last:border-0">
              <Link href={l.href} aria-current={current(l.href)} onClick={() => setOpen(false)} className="block py-4 font-display text-3xl font-extrabold">{l.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
