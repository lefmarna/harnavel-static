import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

import { site } from "./src/site.ts";

export default defineConfig({
  site: site.url,
  trailingSlash: "always",
  integrations: [react(), sitemap()],
  security: {
    // スクリプトとスタイルのハッシュを各ページの meta に書き出す。残りの制限は public/_headers が持つ。
    csp: {
      scriptDirective: {
        resources: [
          "'self'",
          // コードには現れない。Cloudflare Web Analytics が本番の HTML に差し込む。
          "https://static.cloudflareinsights.com",
        ],
      },
    },
  },
  markdown: {
    // 既定の Shiki はインラインスタイルを使い、CSP で表示が崩れる。
    syntaxHighlight: "prism",
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
