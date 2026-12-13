import { describe, it, expect } from 'vitest';
import { backup, migrate, snapshot, publish } from '@d23/library-core/private';
import { preview, mapping, apply, csv, exportCSV, json } from '@d23/library-core/exchange';
import seed from '../../library/data/catalogue.json';
const text =
  'ISBN,Title,Quantity,Description,Authors,Publisher,Published,Pages,Language,Location,Date\n9780306406157,Test book,2,SECRET,Example,Publisher,2021,333,English,GPS123,1999-02-01';
const file = csv('PRIVATE.csv', text);
const initial = apply([], preview([], file, mapping(file)).changes);
describe('private collection', () => {
  it('migrates the sanitised catalogue losslessly', () => {
    const records = migrate(seed);
    expect(publish(records)).toEqual(seed);
    expect(new Set(records.flatMap((r) => r.copies.map((c) => c.id))).size).toBe(records.length);
    const input = json('catalogue.json', seed);
    expect(preview(records, input, mapping(input)).changes.every((c) => c.kind === 'Unchanged')).toBe(true);
  });
  it('keeps metadata, separates copies, backs up private values and exports only public fields', () => {
    expect(initial[0].copies).toHaveLength(2);
    expect(initial[0].notes).toBe('SECRET');
    expect(initial[0].sources[0].values.quantity).toBe('2');
    expect(backup.parse(JSON.parse(JSON.stringify(snapshot(initial)))).records).toEqual(initial);
    expect(() => backup.parse(snapshot(initial.slice(0, 0)).records)).toThrow();
    expect(() => snapshot([...initial, ...initial])).toThrow();
    for (const output of [JSON.stringify(publish(initial)), exportCSV(initial)])
      expect(output).not.toMatch(/PRIVATE|SECRET|GPS123|1999|333|quantity|location|notes|date|sources/i);
  });
  it('keeps IDs, skips repeated rows and ambiguous editions and ignores empty updates', () => {
    const next = preview(initial, file, mapping(file));
    expect(next.changes[0].kind).toBe('Unchanged');
    const update = csv(
      'x.csv',
      text.replace('Publisher,2021', 'Updated,2021').replace('Example', '').replace('SECRET', ''),
    );
    const result = apply(initial, preview(initial, update, mapping(update)).changes);
    expect(result[0].edition).toMatchObject({
      publisher: 'Updated',
      authorCredit: 'Example',
      id: initial[0].edition.id,
    });
    expect(result[0].notes).toBe('SECRET');
    expect(result[0].copies).toEqual(initial[0].copies);
    const other = csv('x.csv', text.replace('9780306406157', '123'));
    const review = preview(initial, other, mapping(other));
    expect(review.changes[0]).toMatchObject({
      kind: 'Duplicate',
      decision: 'skip',
      warnings: ['Invalid ISBN'],
    });
    expect(apply(initial, review.changes)).toEqual(initial);
    review.changes[0].decision = 'new';
    expect(apply(initial, review.changes)).toHaveLength(2);
  });
  it('requires title mapping and rejects private fields in public JSON', () => {
    expect(() => preview([], file, {})).toThrow();
    expect(() =>
      migrate({ schemaVersion: 1, entries: [{ id: 'one', title: 'Title', notes: 'private' }] }),
    ).toThrow();
  });
});

it('requires a decision for an ID with a conflicting ISBN and preserves both records on request', () => {
  const row = { ...initial[0].edition, isbn: '9788437631257' };
  const t = json('conflict.json', { schemaVersion: 1, entries: [row] });
  const { changes } = preview(initial, t, mapping(t));
  expect(changes[0]).toMatchObject({ kind: 'Duplicate', decision: 'skip' });
  changes[0].decision = 'new';
  const result = apply(initial, changes);
  expect(result[0]).toEqual(initial[0]);
  expect(result[1].edition.id).not.toEqual(row.id);
});

it('rejects private columns mapped to public fields and escapes spreadsheet formulas', () => {
  expect(() => preview([], file, { title: 1, publisher: 9 })).toThrow(/Private columns/);
  const input = csv('x.csv', 'Title,Authors\n=42,Example');
  const saved = apply([], preview([], input, mapping(input)).changes);
  expect(exportCSV(saved)).toContain("'=42");
  expect(publish(saved).entries[0].title).toBe('=42');
});

it('reuses copy IDs after adding copies and never removes them during import', () => {
  const changed = csv('quantity.csv', text.replace(',2,', ',3,'));
  const extra = apply(initial, preview(initial, changed, mapping(changed)).changes);
  expect(extra[0].copies.slice(0, 2)).toEqual(initial[0].copies);
  expect(extra[0].copies).toHaveLength(3);
  expect(apply(extra, preview(extra, file, mapping(file)).changes)[0].copies).toEqual(extra[0].copies);
});

it('handles spreadsheet zero placeholders without erasing metadata or inventing titles', () => {
  const t = csv(
    'sample.csv',
    'Title,ISBN,Authors,Publisher,Quantity\nTest book,9780306406157,0,0,2\n0,123,0,0,1',
  );
  const result = preview(initial, t, mapping(t), true);
  expect(result.errors).toHaveLength(1);
  expect(result.changes[0].kind).toBe('Unchanged');
  expect(apply(initial, result.changes)).toEqual(initial);
  expect(preview([], t, mapping(t)).changes[1].item.edition.title).toBe('0');
});
