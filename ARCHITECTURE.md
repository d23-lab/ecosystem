# Architecture

## Workspace
A pnpm monorepo with independent deployable applications under apps/ and reusable packages under packages/. No build orchestrator is needed yet.

| App | Proposed stack | Initial scope |
| --- | --- | --- |
| Archive | Astro, Markdown/MDX | Public collections and project pages |
| Press | React, Vite, TypeScript | Continuous rich-text editor, automatic pagination, print workflow |
| Atlas | React, Vite, TypeScript, MapLibre | GeoJSON, map styling, dashboard layout |

Press uses Tiptap, Paged.js, Mammoth, Marked and DOMPurify. Future candidates: pdf-lib, dnd-kit, ECharts, Turf.js, PMTiles. Select and verify licences, maintenance and suitability when implementing features.

## Boundaries
Apps own their UI, domain model and persistence. Packages must not depend on apps. Shared code is extracted only after demonstrated reuse. Each app must run and deploy independently.

## Data
Use local browser storage for convenience, explicit project exports for portability, and versioned JSON manifests. Large assets may be packaged in ZIP files. See docs/project-format.md. No account or cloud persistence in the initial scope.

## Delivery
Use GitHub pull requests and automated checks. GitHub Pages serves the combined static artefact. Python services, PostGIS and cloud storage are deferred.

## Security
Validate inputs, sanitise untrusted rich text, constrain ZIP extraction, avoid unsafe remote URL fetching, and disclose third-party map/data requests. Never publish private content or employer materials. Respect dataset and basemap attribution.

## D23 Studio v0.1

[Pages CMS](https://pagescms.org/docs/configuration/) edits Git-tracked Archive content through GitHub. This keeps the static build independent of CMS availability and avoids a runtime database or credentials. The root .pages.yml follows the [configuration reference](https://pagescms.org/docs/reference/). Fixed forms use JSON and About uses Markdown in apps/archive/src/site. Publication directories determine section membership, avoiding a second editable section field. The original section/section.md files retain /entry/section/ URLs. Other entries use /entry/section/filename/.

Only explicit draft: false entries pass publishedEntries(). All public listings and generated entry pages use this boundary. Media under public/media is always copied, including files used by drafts. The build validates selected files and Markdown photographs. Only trusted repository editors should have write access. See [the editorial guide](docs/CONTENT-MANAGEMENT.md).

## Editorial rendering and discovery

The directory selects the template. Writing uses a reading column with a language-aware word estimate. Workshop and Experiments reuse the summary as the objective and keep process notes in Markdown. Project status is independent of draft visibility. No migration or parallel document store is needed.

At build time Archive embeds a normalised search index in the HTML of /archive/ from the same ordered publishedEntries() result as the visible cards. The index includes rendered prose and selected public fields. It adds no requests or runtime service. With scripts disabled the full list remains available. Review page weight as the corpus grows. Search parameters appear in the address bar and may be saved in browser history or shared links.

### Public references

The stable entry key is the Astro collection ID (section and filename stem). The stored public edition ID has a `book:` prefix in Markdown. The build resolves only published entries and reviewed catalogue editions. Invalid public edges fail the build. Reciprocal declarations collapse to a single link. Publication and zine records use existing Archive Markdown and optional public PDF attachments. Private Press projects never participate.

The Archive build reads the public master in the adjacent Library directory. Only the linked titles and addresses go into the output. The assembler embeds the reverse edition lookup from `mentions.json` as inert JSON in the combined Library HTML. This avoids a runtime fetch and keeps standalone Library independent. Archive keeps one client search index for publications. Library retains its own ISBN and edition matching. The RSS endpoint shares the publication boundary and excludes examples.

## Visual identity v1.1

All owned interfaces follow [Quiet Radicalism](brand/BRANDBOOK.md), the [implementation standards](brand/DESIGN-SYSTEM.md) and [agent rules](brand/AGENT-DESIGN-RULES.md). The private workspace package @d23/design-system owns tokens.json, its tested CSS mirror, self-hosted fonts and The Anomaly outlines and the deterministic study generator. Import tokens.css and fonts.css once in the application shell. Set data-d23-theme on sections and apply both semantic foreground and background. Keep app-specific layout in the app. Archive renders the living reference at /design/. Press uses the shared wordmark, fonts and semantic tokens in its workspace. Its Tiptap manuscript and separate Paged.js document retain the publication layout. Keep publication styles isolated from brand UI.

Update tokens, CSS, reference and documentation together. Run pnpm test to check parity and contrast. Obtain owner approval before changing identity fundamentals or accepting visual baselines.

## Press recovery and proof revisions

Tiptap owns the current manuscript. A single IndexedDB session per origin and browser profile stores the validated version 1 project and file status. Writes are serialised and coalesced. A revision check inside the same read/write transaction prevents stale tabs from silently overwriting newer work. The previous snapshot survives an aborted transaction. The export request records user intent because browser downloads cannot confirm durable storage. See [Press](apps/press/README.md) for recovery limits.

Proof revisions advance synchronously on manuscript and layout changes. Only the matching completed revision can enable printing. Manual preview changes when pagination runs without delaying recovery. The Paged.js patch remains unchanged. Press removes the completed flow’s resize listeners before screen zoom or imposition can trigger unscheduled pagination. Recheck that lifecycle on any Paged.js upgrade.

Press computes sheet order separately from pagination. It moves the completed page nodes into fixed millimetre positions on each sheet and restores them in reading order on exit. This preserves embedded images and logical numbering without duplicating the manuscript. Browser printing supports the required stock sizes, so no PDF dependency is needed.

## Library and Librarian v0.1

Library at /library/ is read-only and uses a static public catalogue plus a separate reviewed candidate list. Librarian at /librarian/ is a generic static application with IndexedDB and explicit private backup and restore. A loopback preview remains available. Both consume [library-core](packages/library-core/README.md). New profiles start empty. The owner can explicitly import the reviewed public JSON to retain existing edition IDs. A reviewed Git or [Studio update](docs/CONTENT-MANAGEMENT.md#library-publication) changes the single public master in apps/library/data/catalogue.json. Library retains its independent React and Vite entry point so the existing edition dialogue, matching logic and gift views run together without a duplicate Astro route. The combined build mounts the static output alongside Archive. Only the sort preference persists locally in Library. This avoids shared credentials, a server and accidental publication of local copies. Only the built Librarian interface enters Pages alongside Archive, Press and Library. Storage is scoped to the origin, shared by paths on that origin. Keep all deployed scripts trusted.
