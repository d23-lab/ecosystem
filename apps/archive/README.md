# D23 Archive v0.1

Static Astro editorial archive. English interface and sample content; British English is the editorial default. Sample entries are explicitly marked and are not the author's work.

From repository root: `pnpm install`, then `pnpm --filter @d23/archive dev`. Open the URL printed by Astro. Run `pnpm check`, `pnpm test`, `pnpm build`. Preview: `pnpm --filter @d23/archive preview`.

## Publishing content
Use [D23 Studio](../../docs/CONTENT-MANAGEMENT.md) for website forms, Markdown publications and media. Keep the repository root .pages.yml aligned with src/site and src/content/entries/<section>. Only explicit draft: false publishes. Git history and public/media are public. Run pnpm test to check the editing contract and a temporary production build. The yaml development dependency parses the Pages configuration in these tests.

## Deployment and limits
Build output: apps/archive/dist. Production target: https://d23-lab.es/ via GitHub Pages; DNS and HTTPS must be validated independently. Local development uses the same root path. Archive search and section, tag and year filters run locally on the static list. Editing uses Pages CMS. Markdown is trusted repository content, not arbitrary public uploads. No external fonts or trackers. Sample articles are editorial placeholders. Automated checks cover structure, Astro typing, compilation and route existence; no browser accessibility or visual regression tests yet. The committed pnpm lockfile is used in CI and Pages with frozen installation. See ../../docs/deployment.md for deployment.

## Design review

Open / and /design/ in the local preview. The reference uses synthetic entries and an in-page search with no network service. The geometric study is original. The photographic specimen is [Apollo 11 bootprint, NASA / Buzz Aldrin](https://commons.wikimedia.org/wiki/File:Apollo_11_bootprint.jpg), public domain, served locally with a monochrome CSS treatment. Authored images retain their colours. The Anomaly and Offset Orbit use the approved Review 02 artwork in @d23/design-system. See [font versions and licences](../../packages/design-system/fonts/README.md).

Review at 320, 390, 768, 1280 and 1440 CSS pixels and at double zoom. Check Tab, skip navigation, Enter, search, empty results and Clear. Inspect actual rendered fonts, contrast and focus on both themes. Compare full-page screenshots before accepting changes. For a combined preview including Press, Library and Librarian, run the following from the repository root.

```sh
D23_PAGES=true pnpm build
node scripts/assemble-pages.mjs
node scripts/check-archive-routes.mjs
pnpm --filter @d23/archive preview
```

## Local creative review 02

Run `pnpm --filter @d23/archive dev` and open /design/review-02/. Astro injects this route only during development. The source lives in src/review-02 outside the page tree and public assets. Production builds omit the route. The review is a historical record. Its original v1.0 mark is retained locally. Only the approved wordmark and six studies belong in the shared package.

Compare A and B independently using the wordmark and drawing menus. Each frame loads the real homepage. Changes affect only its local header image and hero SVG. Print the review at actual size for the A4 mark sheet. Check the calibration line with a ruler. The 16 and 32 pixel squares are legibility trials below the normal 64 pixel minimum.

The experimental SVGs use outlined glyphs from the shared licensed fonts. Monolith and Anomaly use Archivo Black, Index uses Source Serif 4 Bold and Instrument uses IBM Plex Mono. The geometry generator takes a zero-based plate number and integer seed. Seed 23 chooses one exception by its remainder modulo each plate's element count. No runtime randomness or animation is used.

## Home and navigation

Home links directly to the built Library and Press apps. Use the combined preview above to open them. Archive alone serves neither application. Writing and Workshop each show up to three recent non-sample entries on Home. Workshop includes Experiments without moving publications or changing URLs. The active menu location follows the publication directory, including legacy single-segment paths. See the [editorial guide](../../docs/CONTENT-MANAGEMENT.md) for the corresponding Studio fields.

## Topics, links and subscriptions

Expand **Topics** on /archive/ to browse the public tag vocabulary. Topic links use the same search form and index as text, section and year. With JavaScript disabled the complete list and ordinary related links remain available. Subscribe via /rss.xml for non-example publications. Keep the adjacent Library public catalogue available when building Archive. See [reference maintenance](../../docs/CONTENT-MANAGEMENT.md#connect-a-publication-to-other-work).
