"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Lang } from "@content/index.ts";
import type { Dictionary } from "@content/ru.ts";
import { resetDraft, setDraft, useDraft } from "@/lib/requestStore.ts";
import { EXTENSIONS, checkFileMeta, formatPhone, normalizePhone, parseRequest, validateRequest, type ErrorCode, type FieldErrors } from "@/lib/validation.ts";
import { ItemsEditor } from "./ItemsEditor";

type Props = { lang: Lang; t: Dictionary["request"]; phone: string };

export function RequestForm({ lang, t, phone }: Props) {
  const draft = useDraft();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<ErrorCode | null>(null);
  const [sending, setSending] = useState(false);
  const [number, setNumber] = useState<string | null>(null);
  const opened = useRef(0);
  const form = useRef<HTMLFormElement>(null);
  const honeypot = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const success = useRef<HTMLHeadingElement>(null);

  useEffect(() => { opened.current = Date.now(); }, []);
  useEffect(() => { if (number) success.current?.focus(); }, [number]);

  const showErrors = (fields: FieldErrors, code: ErrorCode) => {
    setErrors(fields);
    setFormError(code);
    // Переводим к первому полю с ошибкой
    requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    const { file, ...fields } = draft;
    const found = validateRequest(parseRequest(fields), file !== null);
    const fileError = file && checkFileMeta(file);
    if (fileError) found.file = fileError;
    if (Object.keys(found).length) return showErrors(found, "form");

    setErrors({});
    setFormError(null);
    setSending(true);
    const body = new FormData();
    body.set("data", JSON.stringify({ ...fields, lang, website: honeypot.current?.value, elapsed: Date.now() - opened.current }));
    if (file) body.set("file", file);
    try {
      const res = await fetch("/api/request", { method: "POST", body });
      const json = await res.json().catch(() => null);
      if (json?.ok) {
        setNumber(json.number);
        resetDraft();
      } else if (json?.error) showErrors(json.fields ?? {}, json.error);
      else setFormError(res.status === 413 ? "fileSize" : "delivery");
    } catch {
      setFormError("network");
    } finally {
      setSending(false);
    }
  };

  if (number) {
    return (
      <div className="border-t-8 border-accent bg-white p-6 text-graphite sm:p-10">
        <h3 ref={success} tabIndex={-1} className="text-4xl outline-none sm:text-5xl">{t.successTitle}</h3>
        <p className="mt-6 text-steel">{t.successNumber}</p>
        <p data-testid="number" className="font-display text-4xl font-extrabold tabular-nums sm:text-6xl">{number}</p>
        <p className="mt-6 max-w-md text-lg">{t.successText}</p>
        <button type="button" className="btn-line mt-8" onClick={() => { opened.current = Date.now(); setNumber(null); }}>{t.another}</button>
      </div>
    );
  }

  const error = (key: string) => errors[key] && <p id={`e-${key}`} className="mt-1.5 text-sm font-medium text-danger">{t.errors[errors[key]]}</p>;
  const invalid = (key: string) => ({ "aria-invalid": !!errors[key], "aria-describedby": errors[key] ? `e-${key}` : undefined });
  const text = (key: "name" | "company" | "city", autoComplete: string, maxLength: number) => (
    <div>
      <label htmlFor={`f-${key}`} className="mb-1.5 block font-semibold">{t[key]}</label>
      <input id={`f-${key}`} className="field" value={draft[key]} autoComplete={autoComplete} maxLength={maxLength} onChange={(e) => setDraft({ [key]: e.target.value })} {...invalid(key)} />
      {error(key)}
    </div>
  );

  return (
    <form ref={form} noValidate onSubmit={submit} aria-labelledby="request-title" className="space-y-7 bg-white p-5 text-graphite sm:p-8">
      <div>
        <label htmlFor="f-phone" className="mb-1.5 block font-semibold">{t.phone}</label>
        <input
          id="f-phone" className="field h-14 text-xl font-semibold" type="tel" autoComplete="tel" required maxLength={25}
          value={draft.phone}
          onChange={(e) => setDraft({ phone: e.target.value })}
          onBlur={() => { const n = normalizePhone(draft.phone); if (n) setDraft({ phone: formatPhone(n) }); }}
          {...invalid("phone")}
        />
        {error("phone")}
      </div>

      <div>
        <p className="mb-1.5 font-semibold" id="file-label">{t.file}</p>
        <div className="relative border-2 border-dashed border-field p-4 focus-within:border-graphite focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-accent hover:bg-paper">
          <p className="break-all font-semibold underline decoration-accent decoration-2 underline-offset-4">{draft.file ? draft.file.name : t.filePick}</p>
          <p className="mt-1 text-sm text-steel" id="file-hint">
            {draft.file ? `${(draft.file.size / 1048576).toFixed(2)} МБ` : t.fileHint}
          </p>
          {/* Прозрачное поле поверх рамки: работает и нажатие, и перетаскивание */}
          <input
            ref={fileInput} type="file" accept={EXTENSIONS.map((x) => "." + x).join(",")}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
            aria-labelledby="file-label" aria-invalid={!!errors.file}
            aria-describedby={errors.file ? "e-file" : "file-hint"}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const bad = checkFileMeta(file);
              const { file: _, content: __, ...rest } = errors;
              setErrors(bad ? { ...rest, file: bad } : rest);
              setDraft({ file: bad ? null : file });
              e.target.value = "";
            }}
          />
        </div>
        {draft.file && (
          <button type="button" className="mt-1 min-h-11 font-semibold hover:underline" onClick={() => { setDraft({ file: null }); fileInput.current?.focus(); }}>{t.fileRemove}</button>
        )}
        {error("file")}
      </div>

      <fieldset>
        <legend className="mb-1.5 font-semibold">{t.items}</legend>
        <ItemsEditor lang={lang} t={t} errors={errors} messages={t.errors} />
      </fieldset>

      <div>
        <label htmlFor="f-comment" className="mb-1.5 block font-semibold">{t.comment}</label>
        <textarea id="f-comment" rows={3} maxLength={2000} className="field h-auto py-3" placeholder={t.commentPlaceholder} value={draft.comment} onChange={(e) => setDraft({ comment: e.target.value })} {...invalid("comment")} />
        {error("comment")}
      </div>

      {errors.content && <p id="e-content" className="border-l-4 border-danger bg-[#fff5f4] p-3 font-medium text-danger">{t.errors[errors.content]}</p>}

      <fieldset>
        <legend className="mb-3 text-steel">{t.optional}</legend>
        <div className="grid gap-5 sm:grid-cols-3">
          {text("name", "name", 100)}
          {text("company", "organization", 150)}
          {text("city", "address-level2", 100)}
        </div>
      </fieldset>

      <div aria-hidden="true" className="absolute -left-[9999px]">
        <input ref={honeypot} name="hp_extra" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      <div>
        <label className="flex cursor-pointer items-start gap-3 py-1">
          <input type="checkbox" required className="mt-0.5 size-6 shrink-0 accent-graphite" checked={draft.consent} onChange={(e) => setDraft({ consent: e.target.checked })} {...invalid("consent")} />
          <span>{t.consentBefore}<Link href={`/${lang}/privacy`} target="_blank" className="link">{t.consentLink}</Link></span>
        </label>
        {error("consent")}
      </div>

      <div>
        <button type="submit" aria-disabled={sending} className="btn-accent min-h-15 w-full text-lg aria-disabled:cursor-wait aria-disabled:bg-line aria-disabled:text-graphite">
          {sending ? t.sending : t.submit}
        </button>
        <div role="alert">
          {formError && (
            <div className="mt-4 border-l-4 border-danger bg-[#fff5f4] p-4">
              <p className="font-medium text-danger">{t.errors[formError]}</p>
              {formError !== "form" && (
                <p className="mt-2">{t.failPhone} <a href={`tel:${phone.replace(/\s/g, "")}`} className="whitespace-nowrap font-semibold underline">{phone}</a></p>
              )}
            </div>
          )}
        </div>
      </div>
    </form>
  );
}
