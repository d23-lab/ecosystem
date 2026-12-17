# D23 technical baseline · 17 December 2026

Audited commit 3faafc5 on feat/library-v0.1 ([PR #8](https://github.com/d23-lab/ecosystem/pull/8)). The public release lacks the two book applications. Keep this audit based on that branch until integration.

## Domain and deployment

Astro sets site to https://d23-lab.es and base to / with D23_PAGES=true. The Pages HTTPS probe and deployment guide agree. There is no tracked CNAME. HTTP redirected to HTTPS and the .es home returned 200 with certificate verification enabled. The owner-supplied d23-lab.com failed DNS resolution from this environment. This establishes neither ownership nor long-term intent.

Retain .es pending owner confirmation. Before a switch, verify both domains, registrar records, Pages custom domain and certificate, HTTPS enforcement and redirects. A different origin would leave browser-local data behind. Back up Librarian before any move. No external settings changed. Authenticated Pages settings, CMS saves, certificate renewal and a real deployment remain unverified.

## Route inventory

| Paths | Local combined output | Public HTTPS |
| --- | --- | --- |
| /, /writing/, /workshop/, /experiments/, /archive/, /tools/, /about/, /design/ | Astro directory indexes | 200 |
| /entry/writing/, /entry/workshop/, /entry/experiments/, /entry/archive/, /entry/tools/ | Generated at audit time | Not individually probed |
| /press/ | Vite relative assets including Paged.js | 200 |
| /library/, /librarian/ | Vite with matching absolute bases | 404 pending release |
| /favicon.svg | Approved SVG | 200 |
| /404.html | Custom page with root link | Unknown path returned 404 |
| /design/review-02/ | Development only, absent from build | Not probed |

Additional /entry/{section}/{slug}/ pages depend on publishedEntries(). Never require a particular sample. Archive serves /_astro/ and public files from the root, including /media/ when populated. Public media are copied even if referenced only by drafts. Keep private material outside public directories. Atlas has no deployable application.

## Findings and changes

- CI, Pages and preview duplicated three copy operations. A shared assembly script copies only built applications into fresh Archive output. It embeds the existing SVG in the three missing favicon links without relaxing Librarian CSP or coupling standalone builds to Archive.
- The previous checker skipped relative Press links and CSS assets. It now resolves quoted HTML href/src, HTML fragment IDs and external stylesheet url() references against their source paths. It checks language, title, description, viewport, icon, Paged.js output and development route exclusion. Existing catalogue and Librarian checks remain.
- Manual dispatch could select another ref. Pages now builds only main. The public check requires the requested final HTTPS path, closing a false success on redirects to another Archive page.
- Static checks cover current generated markup. They cannot exhaustively verify runtime requests, srcset, external destinations or all HTML syntax. No per-page canonical links were added while the domain decision is open.

## Verification

Node 24.24.0 and pnpm 10.0.0 match workspace engines and Actions majors. Astro 5.18.2, Vite 6.4.6 and the existing Paged.js 0.4.3 patch built without dependency changes. Press exceeded the Vite 500 kB chunk warning threshold. No dependency upgrade or vulnerability assessment was attempted.

| Command or check | Result |
| --- | --- |
| pnpm install --frozen-lockfile | Passed with existing installation |
| pnpm check | Passed |
| pnpm test | 27 passed across five suites |
| D23_PAGES=true pnpm build | Passed |
| node scripts/assemble-pages.mjs followed by node scripts/check-archive-routes.mjs | Passed, 17 HTML files. A temporary broken relative Press script failed as expected, then passed after restoration |
| pnpm --filter @d23/{app} e2e | Press 7, Library 6, Librarian 4 passed individually in Chromium |
| Both workflow files | Parsed as YAML. Hosted execution pending |

Chromium loaded home, writing, tools, design and Press at 390 and 1280 CSS px on .es and locally. Local checks also covered Library, Librarian and 404.html. No console errors, HTTP errors, broken images or page-wide overflow observed on these loads. Reviewed home screenshots at both widths. The first Python preview timed out. Vite preview succeeded. These checks cover initial rendering on simulated viewports, without physical devices, cross-browser coverage or a full accessibility audit.

Reproduce the combined build using the [Archive instructions](../../apps/archive/README.md#design-review). Rebuild before repeating assembly to avoid stale files.
