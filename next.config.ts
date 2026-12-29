import type { NextConfig } from "next";
import { domainMissing } from "./src/lib/siteUrl.ts";

if (domainMissing) {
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
      // Ролики и картинки с номером версии в адресе не меняются: при повторном визите берутся из памяти браузера
      { source: "/video/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/3d/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    ];
  },
};

export default config;
