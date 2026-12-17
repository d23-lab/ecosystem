# D23 release validation

17 December 2026 · Local production candidate · Quiet Radicalism v1.1

## 1. Implemented

- One optional Markdown `related` list in Studio links Writing, Workshop, Experiments, tools and publication records to one another and to stable Library edition IDs. The build creates direct and inverse links, checks targets and rejects self-links. Fanzines use an existing publication record with an optional approved PDF.
- Archive exposes the public tag vocabulary through **Topics** and reuses the existing shareable filters and single embedded text index. Library retains its specialised edition search. Opening an edition makes its URL shareable. Escape clears the edition parameter. Missing editions give a recoverable message.
- RSS 2.0 at /rss.xml uses the configured site for absolute URLs. Discovery is in the page head and footer. Only published non-example items are eligible. The five current entries are examples. The empty feed and empty edition lookup are intentional.
- Sharp 0.34.5, already installed with Astro, is now a direct build dependency for public media dimensions and a WebP derivative. Original URLs remain available. No additional client dependencies, tracking or backend.
- Press now focuses image selections synchronously and releases Paged.js page listeners after pagination. The application still controls proof revisions and keeps the existing patch.

## 2. Tested

Frozen offline installation, workspace checks, 46 unit and integration tests, the production build and combined route checks passed. The checks include metadata, HTML and CSS references, local assets, RSS URLs, edition IDs, return paths and Librarian isolation. The generated feed passed xmllint and the structural RSS check. The latter also accepted a one-item fixture and rejected malformed XML, HTML and a channel without mandatory fields. A temporary Studio build exercised related entries, a synthetic edition, inverse links, legacy URLs, escaped RSS categories, draft exclusion and intrinsic Markdown, cover, illustration and photograph dimensions.

Chromium passed 4 Librarian, 9 Library and 24 Press preview tests. All 24 Press tests also passed in development. Four extra illustrated-manuscript runs passed. Coverage includes imports, export, recovery and quota failures, slow reflow, resize, imposition, stale print prevention and keyboard interactions.

The combined audit loaded Home, Archive, a public entry, Writing, Workshop, Tools, Library and Press. No page exceptions, failing HTTP responses, external requests or unexpected Press requests occurred in the final run. Each application shell had one main heading, excluding editable manuscript content. Checked horizontal overflow at 320, 390, 768 and 1440 CSS pixels, a 720 × 450 reflow viewport and 200% CSS zoom on a 1440 × 900 viewport. Reviewed desktop and mobile captures. The audit checks sequential Tab order and :focus-visible for 176 visible, enabled controls and links in the initial views and exercises Topics, empty search and reset focus using the keyboard. Library tests cover direct links, Escape and dismissal of an invalid edition on search, reset and filter changes while retaining other URL parameters. Press checks the manuscript proof before and after CSS zoom. A separate Chromium profile at native 200% zoom verified a 720 CSS px viewport, device pixel ratio 2 and no horizontal document overflow on all eight routes. Shared token tests pass AA text and boundary contrast in both themes. These checks cover selected interactions and do not certify WCAG conformance.

## 3. Performance

One unthrottled loopback run on macOS arm64, Node 24.24.0, headless Chromium 160.0.8195.19. Fresh browser context per route, request interception enabled, desktop viewport 1440 × 900. Recorded after fonts and application readiness plus 300 ms. Byte counts are decoded main-frame bodies, including inline assets in HTML. They exclude transport overhead and iframe scripts.

| Route | HTML B | CSS B | External JS B | WOFF2 B | LCP ms | Initial shift sum |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| / | 6295 | 11056 | 0 | 192248 | 140 | 0.0008 |
| /archive/ | 10714 | 11056 | 0 | 261668 | 60 | 0.0146 |
| /entry/archive/ | 5251 | 11056 | 0 | 192248 | 28 | 0.0172 |
| /writing/ | 5301 | 11056 | 0 | 261668 | 44 | 0.0011 |
| /workshop/ | 5823 | 11056 | 0 | 261668 | 44 | 0.0136 |
| /tools/ | 5681 | 11056 | 0 | 261668 | 48 | 0.0013 |
| /library/ | 2376 | 7395 | 313411 | 321236 | 92 | 0.0027 |
| /press/ | 2256 | 7866 | 628841 | 137452 | 88 | 0.0113 |

Each page reported one blocking stylesheet. Local WOFF2 files dominate Archive loads. Its search module is inline, about 1.2 kB. The public media directories have no editorial photographs yet. On /design/ the lazy lunar study uses 305,946 B WebP at 1200 × 1210 px with matching HTML dimensions instead of the 1,205,528 B JPEG, a 74.6% reduction for that request. The original remains in the artefact. Covers load eagerly and secondary images defer.

Library loaded 84,739 B JSON with 362 editions. On the loaded catalogue at 1440 px, 30 successive exact titles were dispatched through the search input. The audit runs the production browse function separately in an in-memory Vite bundle, then submits the same query to the real interface. DOM timing includes the interface’s own search, React update and title check. The frame measurement includes the DOM interval plus two animation frames. These overlapping measurements should never be added together.

| Library measurement in ms | Median | p95 | Maximum |
| --- | ---: | ---: | ---: |
| Search calculation alone | 2.4 | 3.4 | 3.4 |
| Input to verified result in the DOM | 2.8 | 3.6 | 3.6 |
| Input through two animation frames | 30.9 | 32.1 | 32.1 |

All three were below 100 ms locally. The last row approximates visible response and depends on the display refresh rate.

Press loaded a separate 921,706 B Paged.js iframe bundle. First default proof took 847 ms from navigation. One character to the next completed proof took 794 ms including Playwright actions and the 400 ms debounce. This measures a full preview cycle. It does not measure typing latency. Document import chunks remain demand-loaded.

The local LCP samples fall below 2.5 s. The sum of observed layout shifts without recent input is an early proxy for CLS, below 0.1 here. No field LCP, CLS or INP was measured. Confirm the 2.5 s, 0.1 and 200 ms targets respectively with representative user sessions. No telemetry was added.

## 4. Known issues

Before deployment, public HTTPS requests to /, /archive/ and /press/ returned 200. Both /library/ and /rss.xml returned 404 on the live domain. Both exist in the local combined build. Run the deployment smoke check after the stacked changes reach main.

Vite warns about the Press editor chunk above 500 kB. The proof engine adds a large separate download. Font cost and user-supplied photographs can dominate slower connections. An initial image drag test caught a hidden grip, and the initial combined run reproduced two Paged.js resize exceptions. Both cases passed after the fixes recorded above.

## 5. Limits

Only Chromium on one machine was timed. Local cold loads exclude public network latency. Native zoom was checked only in bundled headless Chromium. Keyboard checks cover the main document and skip disabled or collapsed controls. They cannot establish what a screen reader announces. Editorial identifiers depend on stable collection paths. Topic filters require JavaScript. Public Git history and public media remain accessible even for drafts. Library return links appear only in the combined build. No real book citations were invented. A temporary test build also verified the article to edition return trip by keyboard at 320 px.

CUPS confirmed both synthetic A4 jobs completed at actual-size settings, one single-sided sheet and two duplex sheets flipped on the short edge. Physical dimensions and fold order still require inspection.

## 6. Manual checks pending

- Review the first genuine book citation and public zine in both directions. Open the first non-empty RSS feed in a reader.
- Verify a Studio save with an authorised account, public HTTPS routes after deployment and physical duplex and minizine proofs.
- Check screen readers, physical mobile keyboards, Safari and Firefox, including long content and low-memory devices.

## 7. Updating and reproducing

Follow [Studio](../CONTENT-MANAGEMENT.md#connect-a-publication-to-other-work), [Library](../../apps/library/README.md) and [Press](../../apps/press/README.md). Preserve edition IDs and filenames. Withdraw incoming references before removing a target. Review the public master and attachment metadata. Revert the affected commit if a release fails. Rebuild all applications together from the repository root with Node 24, pnpm 10 and Python 3 for the standard-library RSS check.

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm test
D23_PAGES=true pnpm build
node scripts/assemble-pages.mjs
node scripts/check-archive-routes.mjs
python3 scripts/check-rss.py
pnpm -r --workspace-concurrency=1 --if-present e2e
PRESS_DEV=1 pnpm --filter @d23/press e2e
python3 -m http.server 4699 --bind 127.0.0.1 --directory apps/archive/dist
```

With both bundled Chromium and its headless shell installed via `pnpm --filter @d23/press exec playwright install chromium` and the server running, use another terminal to run `node scripts/measure-release.mjs`. Set `D23_SHOTS` to a local output directory for captures. Stop the server after verification.

## 8. Next checks by impact

1. Confirm real publishing, returns from Library, backup recovery and physical output before relying on them for an edition.
2. Repeat mobile and assistive technology checks on the deployed site. Prioritise observed accessibility barriers.
3. Profile cold Press loads on slower hardware before changing its bundle. Reassess responsive image variants when documentary photographs are available.

## Changed files

- `.github/workflows/ci.yml`
- `.github/workflows/pages.yml`
- `.pages.yml`
- `ARCHITECTURE.md`
- `README.md`
- `ROADMAP.md`
- `apps/archive/README.md`
- `apps/archive/media.mjs`
- `apps/archive/package.json`
- `apps/archive/src/components/ArchiveSearch.astro`
- `apps/archive/src/components/Photograph.astro`
- `apps/archive/src/content.config.ts`
- `apps/archive/src/layouts/Base.astro`
- `apps/archive/src/lib/entries.ts`
- `apps/archive/src/lib/relations.ts`
- `apps/archive/src/pages/design.astro`
- `apps/archive/src/pages/entry/[...id].astro`
- `apps/archive/src/pages/lunar-study.webp.ts`
- `apps/archive/src/pages/mentions.json.ts`
- `apps/archive/src/pages/rss.xml.ts`
- `apps/archive/src/site/general.json`
- `apps/archive/src/styles/global.css`
- `apps/archive/tests/editorial.test.mjs`
- `apps/archive/tests/studio.test.mjs`
- `apps/library/README.md`
- `apps/library/e2e/library.spec.ts`
- `apps/library/src/main.tsx`
- `apps/press/README.md`
- `apps/press/e2e/press.spec.ts`
- `apps/press/e2e/production.spec.ts`
- `apps/press/src/PublicationImage.tsx`
- `apps/press/src/pagination.ts`
- `docs/CONTENT-MANAGEMENT.md`
- `docs/audits/release-validation.md`
- `docs/deployment.md`
- `pnpm-lock.yaml`
- `scripts/assemble-pages.mjs`
- `scripts/check-archive-routes.mjs`
- `scripts/check-rss.py`
- `scripts/measure-release.mjs`
