import type { Metadata } from "next";
import { contacts } from "@content/contacts.ts";
import { PageHead } from "@/components/PageHead";
import { fill, pageLang, pageMeta } from "@/lib/seo.ts";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { lang, t } = await pageLang(props);
  return pageMeta(lang, "/privacy", t.privacy.seoTitle, t.privacy.seoDescription);
}

export default async function Privacy(props: Props) {
  const { lang, t } = await pageLang(props);
  const values = { company: contacts.company[lang], inn: contacts.inn, address: contacts.address[lang], phone: contacts.phone };
  return (
    <>
      <PageHead lang={lang} title={t.privacy.title} path="/privacy" />
      <div className="wrap space-y-10 pb-20 lg:pb-28">
        {t.privacy.sections.map((s) => (
          <section key={s.title} className="max-w-3xl">
            <h2 className="text-3xl leading-tight">{s.title}</h2>
            {s.text.map((p) => <p key={p} className="mt-3 text-lg">{fill(p, values)}</p>)}
          </section>
        ))}
      </div>
    </>
  );
}
