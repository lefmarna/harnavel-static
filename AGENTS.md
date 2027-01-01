# Project rules

A static-site starter template: Astro pages with React islands, deployed to Cloudflare Workers.

- Output stays static: no SSR adapter, Worker code, or bindings. Sites that need a server start from [harnavel](https://github.com/lefmarna/harnavel) ([TADR-0001](docs/adr/template/0001-astro-with-react-islands.md)).
- `.astro` files hold page skeletons only. Put logic and UI in `.ts`/`.tsx`, where every lint rule applies; type-aware and accessibility rules skip `.astro`.
- Style with Tailwind classes. The CSP blocks inline `style` attributes in built HTML, and only `pnpm test:e2e` shows it, because `astro dev` sends no CSP.
- Merging to `main` deploys to production.
- Behavior changes start with failing tests; keep only durable specs ([docs/testing-as-spec.md](docs/testing-as-spec.md)).
- Run `pnpm verify` before finishing. It runs every check CI runs except actionlint and shellcheck.
- Servers that `pnpm dev` or `pnpm preview` start for an agent stay in the background; stop them with `pnpm exec astro dev stop` or `pnpm exec astro preview stop`.
- README and code comments: Japanese; docs: English. Keep only those an agent would err without.

Before absorbing template updates into a site, or harnavel updates into this template, read [docs/template-sync.md](docs/template-sync.md).
