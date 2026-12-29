"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Lang } from "@content/index.ts";
import type { Dictionary } from "@content/ru.ts";
import { answer, type Found, type Topic } from "@/lib/assistant.ts";
import { addComment, addNamedItem, setNamedItem } from "@/lib/requestStore.ts";

type Props = { lang: Lang; t: Dictionary["bot"]; faq: Dictionary["home"]["faq"]; units: Record<string, string>; phone: string; address: string; call: string };
type Message = { id: number; mine?: boolean; text: string; items?: Found[]; question?: string; request?: boolean; phone?: boolean; done?: boolean };

/** Коробок: кнопка в углу и окно чата. Отвечает готовыми ответами (lib/assistant.ts), сообщения не покидают браузер. */
export function Assistant({ lang, t, faq, units, phone, address, call }: Props) {
  const [open, setOpen] = useState(false), [text, setText] = useState(""), [happy, setHappy] = useState(false), [away, setAway] = useState(true), [met, setMet] = useState(false);
  const [log, setLog] = useState<Message[]>([{ id: 0, text: t.hello }]);
  const next = useRef(1), list = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null), button = useRef<HTMLButtonElement>(null);

  const say = (...m: Omit<Message, "id">[]) => setLog((l) => [...l, ...m.map((x) => ({ ...x, id: next.current++ }))]);
  const fill = (s: string) => s.replace("{phone}", phone).replace("{address}", address);
  const close = () => { setOpen(false); requestAnimationFrame(() => button.current?.focus()); };

  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [log, open]);
  // На телефоне клавиатуру сразу не открываем: она закрыла бы вопросы
  useEffect(() => { if (open && matchMedia("(pointer: fine)").matches) input.current?.focus(); }, [open]);
  // На телефоне Коробок прячется там, где закрыл бы главную кнопку или поля заявки
  const pathname = usePathname();
  useEffect(() => {
    const shown = new Set<Element>();
    const seen = new IntersectionObserver((list) => { list.forEach((e) => (e.isIntersecting ? shown.add(e.target) : shown.delete(e.target))); setAway(shown.size > 0); }, { rootMargin: "-25% 0px -20% 0px" });
    document.querySelectorAll("[data-hero], #request").forEach((el) => seen.observe(el));
    return () => seen.disconnect();
  }, [pathname]);
  useEffect(() => { if (!happy) return; const timer = setTimeout(() => setHappy(false), 2500); return () => clearTimeout(timer); }, [happy]);

  const topicText = (topic: Topic) => (typeof topic === "object" ? faq[topic.faq].a : fill(t[topic]));
  const send = (raw: string) => {
    const q = raw.trim().slice(0, 1000);
    if (!q) return;
    setText("");
    const { topic, items, maybe } = answer(q, lang), reply: Omit<Message, "id">[] = [];
    if (topic) reply.push({ text: topicText(topic), phone: topic === "contacts" || topic === "human" || topic === "hours" });
    if (items.length) reply.push({ text: maybe ? t.maybe : t.list, items, question: maybe ? q : undefined });
    if (!reply.length) reply.push({ text: t.unknown, question: q, phone: true });
    say({ mine: true, text: q }, ...reply);
  };
  const finish = (id: number, reply: string) => { setLog((l) => l.map((m) => (m.id === id ? { ...m, done: true } : m))); setHappy(true); say({ text: reply, request: true }); };
  const add = (m: Message) => { m.items!.forEach((i) => (i.qty ? setNamedItem(i.name, i.qty, i.unit) : addNamedItem(i.name, i.unit))); finish(m.id, t.added); };

  if (!open) return (
    <button ref={button} type="button" onClick={() => { setOpen(true); setMet(true); }} data-met={met || undefined} aria-label={t.open} aria-haspopup="dialog" className={`bot-open ${away ? "max-lg:hidden" : ""} fixed bottom-[calc(5.4rem+env(safe-area-inset-bottom))] right-3 z-30 flex items-center gap-1 touch-manipulation lg:bottom-5 lg:right-6 lg:z-40`}>
      <span aria-hidden="true" className="bot-tag hidden bg-white px-3 py-2 font-semibold text-graphite shadow-[0_6px_20px_-6px_rgb(0_0_0/0.5)] lg:block">{t.tag}</span>
      <span aria-hidden="true" className="bot w-16 lg:w-24" />
    </button>
  );
  return (
    <div role="dialog" aria-label={t.name} onKeyDown={(e) => e.key === "Escape" && close()} className="bot-panel fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-50 flex h-[min(38rem,calc(100dvh-5.5rem))] flex-col bg-white text-graphite shadow-[0_24px_60px_-12px_rgb(0_0_0/0.6)] ring-1 ring-graphite sm:left-auto sm:w-[25rem] lg:bottom-6 lg:right-6">
      <div className="flex items-center gap-3 bg-graphite py-2 pl-3 pr-1 text-white">
        <span aria-hidden="true" className="bot w-16 shrink-0" data-mood={happy ? "happy" : undefined} />
        <p className="mr-auto leading-snug"><span className="block font-display text-2xl font-extrabold">{t.name}</span><span className="text-sm text-white/75">{t.role}</span></p>
        <button type="button" onClick={close} aria-label={t.close} className="grid size-12 shrink-0 place-items-center self-start hover:text-accent">
          <svg viewBox="0 0 24 24" className="size-6" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
        </button>
      </div>
      <div aria-hidden="true" className="h-1 shrink-0 bg-accent" />

      <div ref={list} role="log" aria-label={t.log} tabIndex={0} className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain bg-paper p-4">
        {log.map((m) => (
          <div key={m.id} className={`bot-msg max-w-[88%] ${m.mine ? "self-end bg-graphite text-white" : "self-start bg-white"} px-4 py-3`}>
            <span className="sr-only">{m.mine ? t.you : t.name}: </span>
            <p className="whitespace-pre-line break-words">{m.text}</p>
            {m.items && (
              <ul className="mt-3 border-t border-line">
                {m.items.map((i, n) => <li key={n} className="flex justify-between gap-3 border-b border-line py-2"><span className="min-w-0 break-words font-semibold">{i.name}</span><span className="shrink-0 text-steel">{i.qty ? `${i.qty.replace(".", ",")} ${units[i.unit]}` : t.noQty}</span></li>)}
              </ul>
            )}
            {!m.done && (m.items || m.question || m.phone || m.request) && (
              <div className="mt-3 flex flex-wrap gap-2">
                {m.items && <Act accent onClick={() => add(m)}>{t.add}</Act>}
                {m.phone && <a href={`tel:${phone.replace(/\s/g, "")}`} className="btn-accent min-h-11 px-4 py-2">{call}</a>}
                {m.question && <Act onClick={() => { addComment(m.question!); finish(m.id, t.asked); }}>{t.ask}</Act>}
                {m.request && <a href="#request" onClick={() => setOpen(false)} className="btn-accent min-h-11 px-4 py-2">{t.toRequest}</a>}
              </div>
            )}
          </div>
        ))}
        {log.length === 1 && (
          <div className="flex flex-wrap gap-2">
            {t.chips.map((c) => <button key={c} type="button" onClick={() => send(c)} className="min-h-11 border border-field bg-white px-3.5 py-2 text-left font-semibold hover:border-graphite hover:bg-graphite hover:text-white">{c}</button>)}
          </div>
        )}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex border-t border-line">
        <input ref={input} value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder={t.placeholder} aria-label={t.placeholder} enterKeyHint="send" autoComplete="off" className="h-14 min-w-0 flex-1 px-4 text-base placeholder:text-steel focus-visible:outline-offset-[-3px]" />
        <button type="submit" aria-label={t.send} className="grid w-14 shrink-0 place-items-center bg-accent hover:bg-[#ff7a30]">
          <svg viewBox="0 0 20 20" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="M2 10h15M11 4l6 6-6 6" /></svg>
        </button>
      </form>
    </div>
  );
}

const Act = ({ accent, onClick, children }: { accent?: boolean; onClick: () => void; children: ReactNode }) => (
  <button type="button" onClick={onClick} className={`${accent ? "btn-accent" : "btn-dark"} min-h-11 px-4 py-2`}>{children}</button>
);
