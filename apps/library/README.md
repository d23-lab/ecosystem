# D23 Library v0.1

Read-only discovery at `/library/`. From the repository root use Node 24, pnpm 10 and `pnpm install --frozen-lockfile`. Run `pnpm --filter @d23/library dev` and open the printed URL with `/library/`. For a built preview run `pnpm --filter @d23/library build` then `pnpm --filter @d23/library preview --host 127.0.0.1 --port 4291`. The [Archive preview](../archive/README.md) includes navigation to the other tools.

The build validates the public files in data/. Vite serves catalogue.json as a hashed static asset. Loading needs local or deployed site assets. Searching, opening editions and finding gifts require no further requests. No private import interface, credentials, analytics, external fonts or API calls. Search terms stay in memory.

## Catalogue and matching

The original privacy-filtered migration has 362 titled records with 265 valid ISBNs. The remaining 97 have no ISBN. The 359 different title strings are not a count of works. Repeated titles and original credits stay intact. Future updates may change these totals.

Search ignores case, combining accents and punctuation. Equivalent valid ISBN-10 and ISBN-13 values rank first, then exact titles, alternative titles or partial ISBNs, all search terms in title or author, publisher-inclusive matches, then approximate words. Approximate queries of four or more characters allow one insertion, deletion, substitution or neighbouring transposition per word. Ties use title order. A title hit confirms a title in the catalogue. It does not identify a particular edition. No result cannot rule out ownership.

The edition dialogue groups complete credits and declared aliases. When both sides have canonical author IDs those take precedence. Commas never split credits. The count estimates works using confirmed work IDs, matching valid ISBNs and otherwise matching titles including recorded alternatives. Two distinct work IDs remain separate even with the same title unless the ISBN is identical. Missing credits provide no inferred relationships.

## Reviewed gifts

The owner curates candidates.json separately in [Studio](../../docs/CONTENT-MANAGEMENT.md#library-publication). Inclusion means human review. Keep it empty until there is evidence. Each candidate uses the edition fields plus optional wishlist and review booleans and public source text. The root preferredLanguages array contains explicitly chosen language names. The initial list and preferences are empty.

* A valid matching ISBN or shared confirmed work ID excludes the candidate.
* Matching titles or alternatives, a shared series volume, a title extended by a subtitle for the same credit, differing languages for the same credit without both work IDs, or a manual review flag require confirmation. Unknown translations cannot be inferred. Add explicit alternative titles or mark review when uncertain.
* Wishlist adds 100. A specified volume absent from a series with another recorded volume adds 40. Author affinity adds 10 for one estimated work, 20 for two to four, 30 for five or more. A preferred language adds 10.
* Show the evidence for each score. Omit unflagged zero scores. Put review cases last, sort by descending points then ID. No generated books, inferred preferences or remote recommendations.

See [shared formats](../../packages/library-core/README.md) and [Librarian](../librarian/README.md). Run `pnpm --filter @d23/library test` and, after building, `pnpm --filter @d23/library e2e` with Playwright Chromium installed.
