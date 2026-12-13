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
Use GitHub pull requests and automated checks. Static deployment is the default target; select hosting when the first application is ready. Python services, PostGIS and cloud storage are deferred.

## Security
Validate inputs, sanitise untrusted rich text, constrain ZIP extraction, avoid unsafe remote URL fetching, and disclose third-party map/data requests. Never publish private content or employer materials. Respect dataset and basemap attribution.

## D23 Studio v0.1

[Pages CMS](https://pagescms.org/docs/configuration/) edits Git-tracked Archive content through GitHub. This keeps the static build independent of CMS availability and avoids a runtime database or credentials. The root .pages.yml follows the [configuration reference](https://pagescms.org/docs/reference/). Fixed forms use JSON and About uses Markdown in apps/archive/src/site. Publication directories determine section membership, avoiding a second editable section field. The original section/section.md files retain /entry/section/ URLs. Other entries use /entry/section/filename/.

Only explicit draft: false entries pass publishedEntries(). All public listings and generated entry pages use this boundary. Media under public/media is always copied, including files used by drafts. The build validates selected files and Markdown photographs. Only trusted repository editors should have write access. See [the editorial guide](docs/CONTENT-MANAGEMENT.md).

## Visual identity v1.1

All owned interfaces follow [Quiet Radicalism](brand/BRANDBOOK.md), the [implementation standards](brand/DESIGN-SYSTEM.md) and [agent rules](brand/AGENT-DESIGN-RULES.md). The private workspace package @d23/design-system owns tokens.json, its tested CSS mirror, self-hosted fonts and The Anomaly outlines and the deterministic study generator. Import tokens.css and fonts.css once in the application shell. Set data-d23-theme on sections and apply both semantic foreground and background. Keep app-specific layout in the app. Archive renders the living reference at /design/. Press remains on its existing styles pending separate review. Keep publication styles isolated from brand UI.

Update tokens, CSS, reference and documentation together. Run pnpm test to check parity and contrast. Obtain owner approval before changing identity fundamentals or accepting visual baselines.

## Library and Librarian v0.1

Library at /library/ is read-only and uses a static public catalogue plus a separate reviewed candidate list. Librarian is a local Vite application on a dedicated loopback origin with IndexedDB and explicit private backup and restore. Both consume [library-core](packages/library-core/README.md). The initial public file seeds local management in one direction. Only a deliberate reviewed export and [Studio publication](docs/CONTENT-MANAGEMENT.md#library-publication) updates the public catalogue. This avoids shared credentials, a server and accidental publication of local copies. Only Archive, Press and Library enter the Pages artifact.
