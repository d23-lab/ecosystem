# D23 Library v0.1

Read-only discovery at `/library/`. From the repository root use Node 24, pnpm 10 and `pnpm install --frozen-lockfile`. Run `pnpm --filter @d23/library dev` and open the printed URL with `/library/`. For a built preview run `pnpm --filter @d23/library build` then `pnpm --filter @d23/library preview --host 127.0.0.1 --port 4291`. The [Archive preview](../archive/README.md) includes navigation to the other tools.

The build validates the public files in data/. Vite serves catalogue.json as a hashed static asset. Loading needs local or deployed site assets. Searching, opening editions and finding gifts require no further requests. No private import interface, credentials, analytics, external fonts or API calls. Search terms stay in memory.

## Finding and exporting books

Search works immediately on the loaded catalogue. Use Filters to combine exact language, publisher, year and category values with the query. Only populated fields appear. Choose Not recorded to find missing values. Clear all removes the query and filters. Reset filters keeps a failed query for another search. Search also covers recorded tags and category. Tags and categories are absent from the initial data.

Relevance is the default. Title and Author use case- and accent-insensitive collation. Author uses the complete credit and puts absent credits last. Only this sort choice is saved in localStorage (d23.library.sort). Queries and filters stay in memory. Storage restrictions do not block use. Loading the page initially needs access to the site. No offline reload is guaranteed.

Select a row to inspect an edition. Escape closes the dialogue. Random book opens one of the full filtered results. Export CSV downloads that same set in display order, including results beyond the first 24. UTF-8 CSV includes public bibliographic columns with tags joined by a vertical bar and spreadsheet formula protection. Import ISBNs as text in spreadsheets to retain leading zeroes. Use JSON for lossless updates, as the CSV omits aliases, alternative titles and relationship IDs.

## Public master and updates

The only public master is [data/catalogue.json](data/catalogue.json). The hashed build asset is disposable. The reviewed gifts file contains separate candidates. Never edit dist. The repository contains the privacy-filtered JSON migration. No original workbook is tracked. Keep private backups and original spreadsheets outside Git.

Each v1 entry requires a stable id and title. See the [schema](../../packages/library-core/catalogue.schema.json) for the public allowlist. Keep unknown fields absent or null. Use only reviewed public subject labels in category and tags. Never add locations, notes, reading history, source files or copy data. Schema checks cannot detect a private note entered into a permitted string.

From apps/library with Node 24 and the frozen workspace installation, run the following in order. Supply a complete reviewed public JSON export from Librarian or a locally edited copy of the current master.

```sh
pnpm catalogue
pnpm catalogue /absolute/path/to/reviewed.json
# After reviewing all warnings and comparing with the current master
pnpm catalogue /absolute/path/to/reviewed.json --apply
git diff -- data/catalogue.json
pnpm check
pnpm test
pnpm build
```

The first command audits the master. The second runs a dry import. The third replaces the local master via a temporary file and leaves the input alone. Nothing is uploaded. Start with a clean working tree. Invalid structure, unknown fields, duplicate IDs, invalid ISBN checksums or omitted existing IDs block import. Possible duplicate ISBNs (including equivalent ISBN-10/13), normalised titles and title/credit pairs produce ID warnings. Review them as possible editions. No automatic merging or deletion occurs. Check each changed ID for altered or missing metadata, as a complete replacement can change optional fields.

Commit only the reviewed master on a branch and inspect CI and preview before approval. [Pages CMS](../../docs/CONTENT-MANAGEMENT.md#library-publication) targets that same file. Direct GitHub or CMS saves bypass the importer's old-ID comparison, so compare against the previous master before saving. Local validation is safer for bulk replacements. Restore a previous approved version from Git history if required.

## Catalogue and matching

The original privacy-filtered migration has 362 titled records with 265 valid ISBNs. The remaining 97 have no ISBN. Of the initial entries, 329 have credits, 259 have a language, 243 have a publication year and 88 have a publisher. Four pairs share a normalised title, two with the same recorded credit. All 265 ISBNs are distinct. The 359 different title strings are not a count of works. Repeated titles and original credits stay intact. Future updates may change these totals.

Search ignores case, combining accents and punctuation. Equivalent valid ISBN-10 and ISBN-13 values rank first, then exact titles, alternative titles or partial ISBNs, all search terms in title or author, publisher-inclusive matches, then approximate words. Approximate queries of four or more characters allow one insertion, deletion, substitution or neighbouring transposition per word. Ties use title order. A title hit confirms a title in the catalogue. It does not identify a particular edition. No result cannot rule out ownership.

The edition dialogue groups complete credits and declared aliases. When both sides have canonical author IDs those take precedence. Commas never split credits. The count estimates works using confirmed work IDs, matching valid ISBNs and otherwise matching titles including recorded alternatives. Two distinct work IDs remain separate even with the same title unless the ISBN is identical. Missing credits provide no inferred relationships.

## Reviewed gifts

**Gift ideas** links to the owner’s shared Amazon.es wish list. The link is public and opens in the same tab. Library contacts no Amazon service while browsing. List contents stay on Amazon and are not imported into the catalogue or ranked suggestions.

The owner curates candidates.json separately in [Studio](../../docs/CONTENT-MANAGEMENT.md#library-publication). Inclusion means human review. Keep it empty until there is evidence. Each candidate uses the edition fields plus optional wishlist and review booleans and public source text. The root preferredLanguages array contains explicitly chosen language names. The initial list and preferences are empty.

* A valid matching ISBN or shared confirmed work ID excludes the candidate.
* Matching titles or alternatives, a shared series volume, a title extended by a subtitle for the same credit, differing languages for the same credit without both work IDs, or a manual review flag require confirmation. Unknown translations cannot be inferred. Add explicit alternative titles or mark review when uncertain.
* Wishlist adds 100. A specified volume absent from a series with another recorded volume adds 40. Author affinity adds 10 for one estimated work, 20 for two to four, 30 for five or more. A preferred language adds 10.
* Show the evidence for each score. Omit unflagged zero scores. Put review cases last, sort by descending points then ID. No generated books, inferred preferences or remote recommendations.

See [shared formats](../../packages/library-core/README.md) and [Librarian](../librarian/README.md). Run `pnpm --filter @d23/library test` and, after building, `pnpm --filter @d23/library e2e` with Playwright Chromium installed.

## Future work

Consider an editorial review of repeated titles and a controlled subject vocabulary when verified labels become available. Measure query time before introducing indexing for larger collections.

## Share and follow an edition

Opening an edition updates the address to `/library/?book=<id>`. Copy that address to share the edition. Escape closes it. An unknown ID leaves search available. Searching, clearing or applying a filter dismisses the notice and removes only the invalid edition parameter. In a combined release, **In the archive** lists public articles and publications that reference the edition. Maintain those links in [Studio](../../docs/CONTENT-MANAGEMENT.md#connect-a-publication-to-other-work). Keep edition IDs stable during catalogue updates.
