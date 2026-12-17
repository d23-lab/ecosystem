# Library core v1

The two apps share TypeScript modules through @d23/library-core subpaths. Only Librarian imports private and exchange. Library uses public-csv for filtered downloads. No storage, network or React dependency in the core.

## Public edition format

See [JSON Schema](catalogue.schema.json) and the [runtime validators](src/catalogue.ts). The root has schemaVersion 1 and entries. Each edition has a unique stable id and a non-blank title. IDs allow letters, digits, underscores and hyphens. Optional nullable fields are authorCredit, isbn, publisher, category, tags, publicationYear (integer 1–9999), language, authorId, authorAliases, workId, alternativeTitles, series and volume (positive integer). Tags, aliases and alternative titles are lists of strings. Keep ISBNs as strings. Unknown keys fail validation. The runtime additionally enforces unique IDs and verifies ISBN checksums for matching without discarding malformed source values.

A work is identified by its confirmed workId. Multiple editions can reference it. Without one, a private workRef defaults to work- plus the edition ID, isolating unconfirmed works. The edition ID remains constant through edits and imports. Generated editions use book- plus a UUID. The original book-NNNN identifiers remain unchanged. The migration assumes one provisional copy per source record until quantity is supplied. The first copy uses copy- plus the edition ID. Further copies use independent UUIDs. Work references never merge physical items.

## Private backup

The [backup validator](src/private.ts) accepts type d23-librarian, schemaVersion 1 and records. Each record contains edition, workRef, copies, notes, pages and sources. Every copy has a unique id, location and date. Sources preserve imported filename, parsed row number and mapped values before cleaning. These are parsed cell values, not the original workbook or formatting. Original public migration data contains no private source history. Backups preserve the whole saved collection.

The public projection selects only the edition and strips unknown keys through the public allowlist. It omits copy IDs, quantities, locations, dates, pages, descriptions, notes, filename and provenance. Mapping checks block known private headings in public fields. Free text can still contain sensitive information. Review exports before publication. Unknown versions fail closed. Keep a backup before migrations.

See [identity matching and scoring](../../apps/library/README.md) and [manual review](../../apps/librarian/README.md).
