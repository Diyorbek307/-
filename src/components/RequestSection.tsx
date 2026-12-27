import { contacts } from "@content/contacts.ts";
import { dictionaries, type Lang } from "@content/index.ts";
import { contactValue, tel } from "./ContactLines";
import { RequestForm } from "./RequestForm";

export function RequestSection({ lang }: { lang: Lang }) {
  const t = dictionaries[lang];
  const extra = [contactValue("telegram"), contactValue("email")].filter(Boolean);
  return (
    <section id="request" aria-labelledby="request-title" className="scroll-mt-16 rounded-t-[2.5rem] bg-graphite text-white lg:rounded-t-[5rem]">
      <div className="wrap grid gap-10 py-16 lg:grid-cols-[5fr_7fr] lg:gap-16 lg:py-24">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 id="request-title" className="h-section">{t.request.title}</h2>
          <p className="mt-5 max-w-md text-lg text-white/80">{t.request.lead}</p>
          <p className="mt-10 text-white/70">{t.request.orCall}</p>
          <a href={tel} className="font-display text-4xl font-extrabold hover:text-accent">{contacts.phone}</a>
          <address className="mt-4 space-y-2 not-italic text-white/80">
            <p>{contacts.address[lang]}</p>
            {extra.map((x, i) => <p key={i}>{x}</p>)}
          </address>
        </div>
        <div className="relative overflow-hidden rounded-[2rem] sm:rounded-[2.5rem]">
          <RequestForm lang={lang} t={t.request} phone={contacts.phone} />
        </div>
      </div>
    </section>
  );
}
