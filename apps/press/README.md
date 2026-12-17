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

[Press project format](../../docs/project-format.md) documents the backwards-compatible version 1 contract. Only embedded raster images are retained. External image URLs are removed. A document or individual image may be up to 20 MiB. The complete JSON file must fit within 30,000,000 UTF-8 bytes, including base64 expansion. If the combined project grows too large, keep the editor open, undo the last insertion, use smaller images or split the manuscript. Local saving and export cannot complete over that limit. Keep the original assets separately.

## Preview and print

**Auto preview** waits for a pause in editing. Turn it off when working on long or illustrated publications and choose **Update preview** when ready. Changes still save locally in manual mode. An older proof may remain visible with an out-of-date notice. **Print / PDF** is available only for the current completed proof. On narrow screens the finished proof fits the frame. Print uses the chosen physical page size. Disable headers, footers and page scaling in the browser print dialogue.

## Make a publication

Export a backup, then choose **Editorial preset** and confirm the layout change. The manuscript stays editable. Microessay starts with Georgia on A5 for longer reading. Field notes uses compact A6 pages for notes and inline images. One-sheet minizine starts a fresh panel at each Heading 1. Adjust **New page at H1**, **Page numbers**, margins and type as needed. Long sections can span panels.

Use **Output → Reading order** to check every page, then select the imposed output to inspect the actual sheet faces. Blank panels are labelled on screen only. Choose **Print imposed sheets** and use the browser dialogue to print or save as PDF. Reopen the project JSON to edit again.

| Reading page | Landscape stock in mm | Printing |
| --- | --- | --- |
| Mini 74.25 × 105 | A4 297 × 210 | Single-sided |
| A6 | A5 210 × 148 | Duplex |
| A5 | A4 297 × 210 | Duplex |
| A4 | A3 420 × 297 | Duplex |

Choose actual size (100%), one page per side, zero added margins and no headers or footers. Disable fit, booklet and multiple-page modes in the driver. Check for clipping around the printer's unprintable edges.

### Single sheet

Open the [synthetic eight-page proof](../../examples/press/fold-test.press.json). Check pages 01–08 in reading order. Shorter manuscripts gain trailing blank panels for printing. A ninth page blocks single-sheet printing until you shorten the text or change format.

1. Print one imposed A4 face. With page 01 at bottom right, the top row reads 5, 4, 3, 2 upside down and the bottom row 6, 7, 8, 1 upright.
2. Follow **Fold and cut guide** on screen. Crease at 74.25, 148.5 and 222.75 mm from the left and 105 mm from the top (dashes). Unfold. Cut only the solid horizontal segment between the first and third vertical creases at mid-height.
3. Fold lengthwise with ink outside. Push the short ends together until the slit opens into a diamond, collapse into a cross and wrap page 01 around as the front cover. See the [San Diego Public Library folding guide](https://www.sandiego.gov/sites/default/files/2024-05/2024_handout_how-to-make-a-zine.pdf).

### Nested booklet

In the same proof change **Paper size** to A5, keep H1 breaks and enable page numbers. Select imposed booklet. Press pads to a multiple of four with blank pages after the text. Check the last page if you want a printed back cover.

Print landscape duplex, flipping on the short edge. Check the first sheet front (8, 1) and back (2, 7) before printing the inner sheet (6, 3 and 4, 5). If the back is inverted, change the driver's flip setting and retest. Fold each sheet down the vertical centre with the front outside. Nest sheet two inside sheet one and repeat in ascending sheet order.

**Physical validation pending.** Measure stock and folds with a ruler. A folded A4 half is 148.5 × 210 mm, with a 148 mm A5 page centred on each half. Check the printed panel spacing against the PDF at actual size, duplex registration, margins, upright TOP arrows, uninterrupted 01–08 order and cover positions before a print run. Automated Chromium PDF checks cannot verify printer scaling, feed direction or folding.

## Limitations
Semantic DOCX conversion, not fidelity to Word layout. Complex tables, equations, footnotes, tracked changes and floating objects are not faithfully supported; review imported text. Continuous editor, not direct editing on paginated sheets. Two-column pagination experimental. Browser print dialog creates PDF, not direct PDF generation. No creep compensation, bleed, crop marks, custom fonts, cover designer, undo across imports or manual page positioning yet. Physical print dimensions and cross-browser behaviour need manual verification. No backend, accounts, telemetry or paid AI APIs.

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

## Publish a finished zine

Check the reading-order proof and save a public copy through the browser print dialogue. Check its contents and metadata before attaching it to a publication in [Archive](../../docs/CONTENT-MANAGEMENT.md#connect-a-publication-to-other-work). Keep your editable JSON and local recovery copy private. The site never reads a Press session to generate editorial links.
