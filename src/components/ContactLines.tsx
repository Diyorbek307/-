import type { ReactNode } from "react";
import { contacts, isFilled } from "@content/contacts.ts";

export const tel = `tel:${contacts.phone.replace(/\s/g, "")}`;

/** Незаполненную заглушку видно только при разработке, посетителям она не показывается */
export function Placeholder({ value }: { value: string }) {
  return <span className="border-2 border-dashed border-accent px-2 py-0.5 text-base">{value}</span>;
}

export function contactValue(kind: "email" | "telegram"): ReactNode {
  const value = contacts[kind];
  if (!isFilled(value)) return value && process.env.NODE_ENV !== "production" ? <Placeholder value={value} /> : null;
  return kind === "email"
    ? <a className="link" href={`mailto:${value}`}>{value}</a>
    : <a className="link" href={`https://t.me/${value}`} rel="noopener">@{value}</a>;
}
