import type { NextConfig } from "next";
import { contacts } from "./content/contacts.ts";

if (contacts.siteUrl.endsWith(".example")) {
  console.warn("⚠ В content/contacts.ts не указан домен (siteUrl). Без него SEO и карта сайта работать не будут.");
}

const config: NextConfig = {
  poweredByHeader: false,
  agentRules: false,
  experimental: { globalNotFound: true },
  async redirects() {
    return [{ source: "/", destination: "/ru", permanent: false }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default config;
