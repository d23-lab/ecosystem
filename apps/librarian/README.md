# D23 Librarian v0.1

Local collection management. Run from the repository root with Node 24 and pnpm 10.

```sh
pnpm install --frozen-lockfile
pnpm --filter @d23/librarian build
pnpm --filter @d23/librarian preview
```

Open http://127.0.0.1:4292/librarian/ in a trusted browser profile. Use the same origin every time. New profiles start empty. Previously saved IndexedDB collections remain intact. The website at /librarian/ and local preview have separate storage. Use a private backup to transfer a collection. The website shares its origin with other D23 pages. For dedicated storage, use the local preview. The production app loads its own assets, blocks network connections with a content security policy and has no telemetry. Saving is local. Clearing site data, private browsing and loss of the device can lose the collection. IndexedDB and downloaded backups are unencrypted. Use a protected device and private backup storage. Avoid other services on this origin. There is no synchronisation or account.

## Manage and import

1. Choose **Export → Download private backup** before bulk changes. Only this JSON includes private information and all physical copies.
2. Use **Add book** or select an edition to edit. Enter a shared confirmed work ID only for known versions of one work. Separate copies of an edition have independent IDs, locations and acquisition dates. Removing a copy takes effect on Save. Deleting a book removes the edition and its copies after confirmation.
3. **Import or restore** accepts the first sheet of a trusted .xlsx workbook, UTF-8 CSV with a heading row, public catalogue JSON v1 or a private backup. Legacy .xls needs local conversion. Keep ISBNs as text, particularly leading zeroes. Excel may already have rounded or reformatted numeric cells. Use public JSON for a lossless bibliography.
4. Check the mapped columns. If the workbook uses zero placeholders, select **Treat 0 as missing metadata** before previewing. This also skips zero titles. Leave this off for a genuine title of 0. ID is optional. Defaults recognise ISBN, Title, Quantity, Description, Authors, Publisher, Published, Pages, Language, Location and Date. Missing titles or invalid quantities skip rows. Quantity defaults to one and accepts 1–1000. Published takes a four-digit year or a year-first date. Invalid ISBNs are flagged and retained as entered. Unknown columns are ignored. Inspect the preview for missing fields and check every mapping before applying.
5. Review new, modified, duplicate and unchanged rows. Explicit IDs or a unique valid ISBN with a matching title can suggest updates. Conflicting identifiers and ambiguous matches default to Skip. Compare a duplicate with existing records and select Update or Keep separately. When two incoming rows overlap, keep both or skip one and reconcile later. A lower quantity never removes copies. Existing copies match by position. Blank values cannot clear metadata through import. Non-empty mapped changes can replace existing values after review. Missing records are never deleted.
6. Apply selected changes to IndexedDB. Export a fresh private backup. To restore, select that JSON in Import or restore, check the edition count, then confirm **Restore backup**. This explicitly replaces the entire collection. A stale browser tab must reload before saving.
7. For publication use **Export → Preview public JSON**, inspect the data and download **Export public JSON**. Public CSV is a seven-column interchange file and escapes spreadsheet formulas. Neither download updates the website. Follow [Library publication](../../docs/CONTENT-MANAGEMENT.md#library-publication).

## Optional research

The browser makes no external lookups. The optional Node script only accepts one Open Library author ID chosen by a person. Before use, review the [API usage and registration guidance](https://openlibrary.org/developers/api) and [Search API](https://openlibrary.org/dev/docs/api/search). Register the use case as requested. Set OPENLIBRARY_EMAIL locally to your contact address. Running the following sends that contact in the User-Agent and the selected ID to Open Library.

```sh
node apps/librarian/scripts/enrich.mjs OL23919A
```

It requests at most 20 works in one search, serialises calls with a lock, waits 1.1 seconds before a network request and reuses a local ignored .openlibrary cache. Results retain source URL, retrieval time, author keys and work keys. Remove a stale cache file locally only for a deliberate refresh. Do not automate across the collection. Stop on rate limits. Use official data dumps for bulk research. No spreadsheet is read. Review the identities, editions and rights before adding any information by hand. This script never modifies the catalogue or wishlist.

Run `pnpm --filter @d23/librarian test` and `pnpm --filter @d23/librarian e2e` after building, on the separate test port 4392. Camera scanning, loans, reading history, automated enrichment and a private wishlist are outside v0.1. Only the public reviewed gift list is available.
