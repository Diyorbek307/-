import type { MetadataRoute } from "next";
import { contacts } from "@content/contacts.ts";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: "/api/" }, sitemap: `${contacts.siteUrl}/sitemap.xml` };
}
