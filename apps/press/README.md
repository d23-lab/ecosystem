# D23 Press v0.1

Local-first editorial studio in English. Import DOCX, Markdown or TXT, edit continuous rich text, select A4/A5/A6, typeface, font size, margins and line spacing, preview automatic Paged.js pagination, save/open a versioned JSON project and print or save PDF via browser print dialog.

From root: pnpm install --frozen-lockfile; pnpm --filter @d23/press dev. Build: pnpm --filter @d23/press build. Tests: pnpm --filter @d23/press test; pnpm --filter @d23/press exec playwright install chromium; pnpm --filter @d23/press e2e (after build).

## Start, recover and export

On first use Press opens the example. Choose **New project** for an empty publication with the default layout. **Open project** reads a version 1 `.press.json` file. **Import document** converts DOCX, Markdown or TXT. Confirming a replacement starts a fresh undo history and replaces the single recovery copy on the next successful local save. Export the old publication before replacing it. An unreadable project leaves the current editor intact. Edits made while a file is being read cancel the replacement.

Press checks IndexedDB before opening the editor and restores the most recent committed title, manuscript, embedded images and layout automatically. The local indicator and file indicator answer separate questions.

| Indicator | What to do |
| --- | --- |
| Saving locally | Keep this tab open until the transaction finishes. |
| Saved locally or Local copy restored | This browser profile can recover the last committed version on this origin. |
| Changes not exported | Choose **Save project** for a portable backup. |
| File export requested | Check that the download completed and keep the file somewhere safe. The browser does not confirm that a file was written. |
| Opened from file | Keep the original file. Further edits require another download. |

Edits are grouped for about 450 ms. Press also tries to save when the tab becomes hidden. A crash or forced close can lose the latest changes. Browser exit prompts are best effort. While recovery is pending or unavailable, Press can still warn on exit after a download request. Verify the downloaded file before leaving. Private windows, clearing site data, eviction, a different origin or browser profile can make a local copy unavailable. The copy is accessible to other users of the same profile and scripts on the same origin. Avoid shared profiles for private manuscripts.

Use one tab. A conflicting tab cannot silently replace a newer snapshot. Export its work before reloading. On a storage failure, keep the page open and export immediately. If quota is full, free space without deleting this site's data and use **Retry local save**. If startup storage access is blocked or times out after four seconds, the editor works without automatic saving. Export before reloading to retry. Press leaves unreadable recovery data untouched.

## Project format

[Press project format](../../docs/project-format.md) documents the unchanged version 1 contract. Only embedded raster images are retained. External image URLs are removed. A document or individual image may be up to 20 MiB. The complete JSON file must fit within 30,000,000 UTF-8 bytes, including base64 expansion. If the combined project grows too large, keep the editor open, undo the last insertion, use smaller images or split the manuscript. Local saving and export cannot complete over that limit. Keep the original assets separately.

## Preview and print

**Auto preview** waits for a pause in editing. Turn it off when working on long or illustrated publications and choose **Update preview** when ready. Changes still save locally in manual mode. An older proof may remain visible with an out-of-date notice. **Print / PDF** is available only for the current completed proof. On narrow screens the finished proof fits the frame. Print uses the chosen physical page size. Disable headers, footers and page scaling in the browser print dialogue.

## Limitations
Semantic DOCX conversion, not fidelity to Word layout. Complex tables, equations, footnotes, tracked changes and floating objects are not faithfully supported; review imported text. Continuous editor, not direct editing on paginated sheets. Two-column pagination experimental. Browser print dialog creates PDF, not direct PDF generation. No booklet imposition, bleed, crop marks, custom fonts, cover designer, undo across imports or manual page positioning yet. Physical print dimensions and cross-browser behaviour need manual verification. No backend, accounts, telemetry or paid AI APIs.

Deployment: Vite build uses relative assets and can run independently. Initial public route /press/ is assembled into the Archive Pages artifact; no additional DNS or hosting needed.

## Pagination and local verification

Paged.js 0.4.3 ships `dist/paged.polyfill.js`. Its conditional exports do not expose that path as a package subpath. The original Vite string alias matched the bare alias but missed the appended `?url`. Matching the complete request alone still let the development optimiser try to pre-bundle the classic script as a module. The Vite configuration locates the file relative to the installed CommonJS entry, retains the URL query and excludes the asset from optimisation. Check this relative path when upgrading Paged.js.

Mammoth and Marked load on demand from the same site, so first use needs access to their built chunks. The editor serialises HTML on demand and shares the cached result across recovery, export and pagination until content changes. The proof consumes a sanitised DOM directly. Large documents still require memory for Tiptap history and paginated output. Vite still reports a main chunk above 500 kB.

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

Recovery tests cover closing and reopening a tab, conflict handling, blocked storage, a failed quota write and retry, invalid imports, manual reflow and keyboard movement at five screen widths. The standalone test loads the installed bundle in a blank Chromium document. Integration tests exercise a synthetic DOCX, Markdown, long TXT, A5 → A4 → A6 → A5, an edit during pagination, project export and reopening. The proof comparison ignores whitespace at page breaks. Page totals depend on installed fonts. The print test checks the iframe's native `beforeprint` event and print styles. Verify the system dialogue, PDF output and physical paper size manually before production printing.

## Typography and images

The manuscript follows the chosen typeface, point size and line spacing. The proof shows actual page breaks. Select an image in the manuscript to drag it between blocks or use Move up and Move down. Drag a corner horizontally or enter a width from 1 to 100 per cent of the available content width. Clear the width to return to automatic sizing. Alignment, replacement and the optional plain text caption are available in the same toolbar.

Version 1 keeps images in manuscript order as embedded img elements. Optional data-width (integer percentage), data-align (left, centre or right) and data-caption attributes survive sanitisation. Older images default to automatic width, left alignment and no caption. The editor uses a Tiptap node view and the proof builds in-flow figures from the same attributes.

Paged.js flows the children of the supplied container, so Press passes a wrapper around the styled article. The pnpm patch for the 0.4.3 browser bundle finds the last occurrence of a remaining text suffix when calculating a page break. The first occurrence can point backwards in repetitive passages. Recheck the single-paragraph typography regression before upgrading or removing this patch.
