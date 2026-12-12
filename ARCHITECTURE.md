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
