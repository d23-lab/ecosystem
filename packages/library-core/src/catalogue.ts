import { z } from 'zod';
const text = z.string().refine((s) => !!s.trim());
const id = z.string().regex(/^[A-Za-z0-9_-]+$/);
const optional = text.nullish();
export const book = z
  .object({
    id,
    title: text,
    authorCredit: optional,
    isbn: optional,
    publisher: optional,
    publicationYear: z.number().int().min(1).max(9999).nullish(),
    language: optional,
    category: optional,
    tags: z.array(text).nullish(),
    authorId: id.nullish(),
    authorAliases: z.array(text).nullish(),
    workId: id.nullish(),
    alternativeTitles: z.array(text).nullish(),
    series: optional,
    volume: z.number().int().positive().nullish(),
  })
  .strict();
export type Book = z.infer<typeof book>;
const candidate = book.extend({
  wishlist: z.boolean().nullish(),
  source: optional,
  review: z.boolean().nullish(),
});
export type Candidate = z.infer<typeof candidate>;
const unique = ({ entries }: { entries: Book[] }) =>
  new Set(entries.map((b) => b.id)).size === entries.length;
const base = z.object({ schemaVersion: z.literal(1), entries: z.array(book) }).strict();
export const catalogue = base.refine(unique, 'Duplicate record ID');
export const candidates = base
  .extend({
    entries: z
      .array(candidate)
      .nullish()
      .transform((v) => v ?? []),
    preferredLanguages: z
      .array(text)
      .nullish()
      .transform((v) => v ?? []),
  })
  .refine(unique, 'Duplicate candidate ID');
