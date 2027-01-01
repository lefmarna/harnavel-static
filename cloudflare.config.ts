import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "harnavel-static",
    compatibilityDate: "2026-12-17",
    assets: {
      notFoundHandling: "404-page",
    },
    // ドメインを指定すると workers.dev では公開されず、検索結果が2つの URL に分かれない。
    domains: ["example.com"],
  },
});
