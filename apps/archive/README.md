# D23 Archive v0.1

Static Astro editorial archive. English interface and sample content; British English is the editorial default. Sample entries are explicitly marked and are not the author's work.

From repository root: `pnpm install`, then `pnpm --filter @d23/archive dev`. Open the URL printed by Astro. Run `pnpm check`, `pnpm test`, `pnpm build`. Preview: `pnpm --filter @d23/archive preview`.

## Publishing content
Use [D23 Studio](../../docs/CONTENT-MANAGEMENT.md) for website forms, Markdown publications and media. Keep the repository root .pages.yml aligned with src/site and src/content/entries/<section>. Only explicit draft: false publishes. Git history and public/media are public. Run pnpm test to check the editing contract and a temporary production build. The yaml development dependency parses the Pages configuration in these tests.

## Deployment and limits
Build output: apps/archive/dist. Production target: https://d23-lab.es/ via GitHub Pages; DNS and HTTPS must be validated independently. Local development uses the same root path. No local accounts, search, tag filtering or editing UI yet. Markdown is trusted repository content, not arbitrary public uploads. No external fonts or trackers. Sample articles are editorial placeholders. Automated checks cover structure, Astro typing, compilation and route existence; no browser accessibility or visual regression tests yet. The committed pnpm lockfile is used in CI and Pages with frozen installation. See ../../docs/deployment.md for deployment.

## Design review

Open / and /design/ in the local preview. The reference uses synthetic entries and an in-page search with no network service. The geometric study is original. The photographic specimen is [Apollo 11 bootprint, NASA / Buzz Aldrin](https://commons.wikimedia.org/wiki/File:Apollo_11_bootprint.jpg), public domain, served locally with a monochrome CSS treatment. Authored images retain their colours. The D23. artwork uses Archivo Black outlines with −0.055 em tracking and remains subject to owner and print proof. See [font versions and licences](../../packages/design-system/fonts/README.md).

Review at 320, 390, 768, 1280 and 1440 CSS pixels and at double zoom. Check Tab, skip navigation, Enter, search, empty results and Clear. Inspect actual rendered fonts, contrast and focus on both themes. Compare full-page screenshots before accepting changes. For a combined preview including Press, run the following from the repository root.

```sh
D23_PAGES=true pnpm build
mkdir -p apps/archive/dist/press
cp -a apps/press/dist/. apps/archive/dist/press/
node scripts/check-archive-routes.mjs
pnpm --filter @d23/archive preview
```
