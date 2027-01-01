# Template synchronization

## Template to sites

A site cloned as the README describes shares history with this template, so it absorbs updates with a
merge:

```bash
git pull --no-rebase template main
```

A site without shared history needs `--allow-unrelated-histories` once.

Resolve conflicts by owner:

- **Site-owned**: `README.md`, `cloudflare.config.ts`, `src/`, `public/` except `_headers`, `e2e/`,
  and `docs/adr/*.md`. Keep the site's version.
- **Template-owned**: everything else. Take the template's version, and move a generic improvement
  found in a site to the template first.
- **Hybrid**: `package.json`, `astro.config.ts`, `knip.jsonc`, `renovate.json`, and
  `public/_headers`. Apply the template's change and keep the site's additions. Regenerate
  `pnpm-lock.yaml` with `pnpm install` instead of merging it by hand.

The merge is done when `pnpm verify` passes.

## harnavel to this template

The two templates share conventions but no history, and most of harnavel is Laravel-specific, so
compare the listed files instead of merging:

```bash
git -C <harnavel checkout> fetch origin
node scripts/compare-harnavel.ts <harnavel checkout>
```

`scripts/harnavel-files.json` lists files that stay byte-identical and files adapted for static
sites. Copy the former as they are. For the latter, port the parts that do not depend on Laravel,
then set `syncedCommit` to the harnavel `origin/main` commit you reviewed.

Improvements that also suit Laravel apps land in harnavel first.
