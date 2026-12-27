import { contacts } from "../../content/contacts.ts";

export const domainMissing = contacts.siteUrl.endsWith(".example");

/** Домен из contacts.ts. Пока он не заполнен, на Render берётся временный адрес вида https://....onrender.com */
export const siteUrl = (domainMissing && process.env.RENDER_EXTERNAL_URL) || contacts.siteUrl;
