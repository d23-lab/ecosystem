# D23 Press v0.1

Local-first editorial studio in English. Import DOCX, Markdown or TXT, edit continuous rich text, select A4/A5/A6, typeface, font size, margins and line spacing, preview automatic Paged.js pagination, save/open a versioned JSON project and print or save PDF via browser print dialog.

From root: pnpm install --frozen-lockfile; pnpm --filter @d23/press dev. Build: pnpm --filter @d23/press build. Tests: pnpm --filter @d23/press test; pnpm --filter @d23/press exec playwright install chromium; pnpm --filter @d23/press e2e (after build).

## Project format
A .press.json file contains type d23-press, schemaVersion 1, title, sanitised HTML and layout. Embedded raster images are data URLs. Explicit save is required; no autosave or cloud storage. Import replaces the current document after confirmation. Files are processed locally; remote image URLs are removed. Limits: 20 MB document/image input, 30 MB project text; browser memory and pagination performance also constrain large documents.

## Limitations
Semantic DOCX conversion, not fidelity to Word layout. Complex tables, equations, footnotes, tracked changes and floating objects are not faithfully supported; review imported text. Continuous editor, not direct editing on paginated sheets. Two-column pagination experimental. Browser print dialog creates PDF, not direct PDF generation. No booklet imposition, bleed, crop marks, custom fonts, cover designer, undo across imports or manual page positioning yet. Physical print dimensions and cross-browser behaviour need manual verification. No backend, accounts, telemetry or paid AI APIs.

Deployment: Vite build uses relative assets and can run independently. Initial public route /press/ is assembled into the Archive Pages artifact; no additional DNS or hosting needed.
