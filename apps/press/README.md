# D23 Press v0.1

Local-first editorial studio in English. Import DOCX, Markdown or TXT, edit continuous rich text, select A4/A5/A6, typeface, font size, margins and line spacing, preview automatic Paged.js pagination, save/open a versioned JSON project and print or save PDF via browser print dialog.

From root: pnpm install --frozen-lockfile; pnpm --filter @d23/press dev. Build: pnpm --filter @d23/press build. Tests: pnpm --filter @d23/press test; pnpm --filter @d23/press exec playwright install chromium; pnpm --filter @d23/press e2e (after build).

## Project format
A .press.json file contains type d23-press, schemaVersion 1, title, sanitised HTML and layout. Embedded raster images are data URLs. Explicit save is required; no autosave or cloud storage. Import replaces the current document after confirmation. Files are processed locally; remote image URLs are removed. Limits: 20 MB document/image input, 30 MB project text; browser memory and pagination performance also constrain large documents.

## Limitations
Semantic DOCX conversion, not fidelity to Word layout. Complex tables, equations, footnotes, tracked changes and floating objects are not faithfully supported; review imported text. Continuous editor, not direct editing on paginated sheets. Two-column pagination experimental. Browser print dialog creates PDF, not direct PDF generation. No booklet imposition, bleed, crop marks, custom fonts, cover designer, undo across imports or manual page positioning yet. Physical print dimensions and cross-browser behaviour need manual verification. No backend, accounts, telemetry or paid AI APIs.

Deployment: Vite build uses relative assets and can run independently. Initial public route /press/ is assembled into the Archive Pages artifact; no additional DNS or hosting needed.

## Pagination and local verification

Paged.js 0.4.3 ships `dist/paged.polyfill.js`. Its conditional exports do not expose that path as a package subpath. The original Vite string alias matched the bare alias but missed the appended `?url`. Matching the complete request alone still let the development optimiser try to pre-bundle the classic script as a module. The Vite configuration locates the file relative to the installed CommonJS entry, retains the URL query and excludes the asset from optimisation. Check this relative path when upgrading Paged.js.

Press loads the script locally inside the preview iframe with automatic pagination disabled. Each queued render rewrites the frame document and loads a new previewer. The generation check prevents earlier results from enabling print for a later edit. The editor remains the source for saved projects. Very long reflows can delay later edits while the active render finishes.

Run these commands from `apps/press` with Node 24 and pnpm 10. Stop any existing servers on ports 5187 and 4173 first for a cold test.

```sh
pnpm exec playwright install chromium
pnpm check
pnpm test
pnpm build
PRESS_DEV=1 pnpm e2e
pnpm e2e
```

The standalone test loads the installed bundle in a blank Chromium document. Integration tests exercise a synthetic DOCX, Markdown, long TXT, A5 → A4 → A6 → A5, an edit during pagination, project export and reopening. The proof comparison ignores whitespace at page breaks. Page totals depend on installed fonts. The print test checks the iframe's native `beforeprint` event and print styles. Verify the system dialogue, PDF output and physical paper size manually before production printing.
