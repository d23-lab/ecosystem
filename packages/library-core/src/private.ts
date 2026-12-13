import { z } from 'zod';
import { book, catalogue, type Book } from './catalogue';
const copy = z.object({ id: book.shape.id, location: z.string(), date: z.string() }).strict();
const source = z.object({ file: z.string(), row: z.number().int(), values: z.record(z.string()) }).strict();
export const record = z
  .object({
    edition: book,
    workRef: book.shape.id,
    copies: z.array(copy).min(1),
    notes: z.string(),
    pages: z.string(),
    sources: z.array(source),
  })
  .strict();
export type RecordData = z.infer<typeof record>;
export const backup = z
  .object({ type: z.literal('d23-librarian'), schemaVersion: z.literal(1), records: z.array(record) })
  .strict()
  .refine(({ records }) => {
    const ids = records.flatMap((r) => r.copies.map((c) => c.id));
    return (
      new Set(ids).size === ids.length && new Set(records.map((r) => r.edition.id)).size === records.length
    );
  }, 'Duplicate edition or copy ID');
export function snapshot(records: RecordData[]) {
  return backup.parse({ type: 'd23-librarian', schemaVersion: 1, records });
}
export function create(edition: Book): RecordData {
  return {
    edition,
    workRef: edition.workId || 'work-' + edition.id,
    copies: [{ id: 'copy-' + edition.id, location: '', date: '' }],
    notes: '',
    pages: '',
    sources: [],
  };
}
export const migrate = (input: unknown) => catalogue.parse(input).entries.map(create);
// This projection is the only route from private records to the public file.
export function publish(records: RecordData[]) {
  return catalogue.parse({
    schemaVersion: 1,
    entries: records.map(({ edition }) => book.strip().parse(edition)),
  });
}
