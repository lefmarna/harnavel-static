# Static sites use Astro with React islands on Cloudflare Workers

Login, databases, and other server features belong to harnavel apps, so this template only has to
emit light static files. Astro was chosen over Next.js static export because Next.js's server
features would go unused while their frequent security advisories still need triage, its bundler
shares nothing with harnavel, and it ships the React runtime even to pages without interaction.
Plain Vite was rejected because every site would maintain its own prerendering, metadata, and
sitemap.

Interactive parts stay React, as in harnavel, so components can be shared. Two costs follow:

- Oxlint's type-aware rules do not cover `.astro`, and stop when `tsconfig.json` registers the
  TypeScript content mapper that type-checks it. The mapper therefore lives in
  `tsconfig.astro.json`. Merge the two files once
  [Oxlint supports content mappers](https://github.com/oxc-project/oxc/issues/30721).
- Astro releases majors faster than Next.js and backports security fixes to one previous major
  only, so stay within one major of the latest.

Cloudflare Workers hosts the output because static asset requests are free and unlimited and the
sites' DNS is already there. `cf deploy ./dist` uploads the built directory as it is, which keeps the
output portable to any static host.
