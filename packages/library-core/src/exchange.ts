import Papa from 'papaparse';
import { catalogue, type Book } from './catalogue';
import { isbnKey, normal } from './normalise';
import { create, publish, snapshot, type RecordData } from './private';
import { match } from './works';
export const columns = {
  id: 'ID',
  title: 'Title',
  authorCredit: 'Authors',
  isbn: 'ISBN',
  publisher: 'Publisher',
  publicationYear: 'Published',
  language: 'Language',
  quantity: 'Quantity',
  notes: 'Description',
  pages: 'Pages',
  location: 'Location',
  date: 'Date',
};
export type Field = keyof typeof columns;
export type Mapping = Partial<Record<Field, number>>;
export type Table = { file: string; headers: string[]; rows: string[][]; books?: Book[] };
export function table(file: string, rows: unknown[][]): Table {
  const [headers, ...data] = rows.map((r) =>
    r.map((v) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v ?? ''))),
  );
  if (!headers?.length || !data.length) throw Error('Include a heading row and at least one book.');
  return { file, headers, rows: data };
}
export function csv(file: string, text: string) {
  const parsed = Papa.parse<string[]>(text, {
    skipEmptyLines: 'greedy',
    delimitersToGuess: [',', ';', '\t'],
  });
  if (parsed.errors.some((e) => e.type !== 'Delimiter')) throw Error('Check the CSV quotes and separators.');
  return table(file, parsed.data);
}
export function json(file: string, input: unknown): Table {
  const books = catalogue.parse(input).entries;
  return {
    ...table(file, [
      Object.keys(columns),
      ...books.map((b) => Object.keys(columns).map((k) => b[k as keyof Book])),
    ]),
    books,
  };
}
export function mapping(t: Table) {
  const map: Mapping = {};
  for (const [k, label] of Object.entries(columns)) {
    const i = t.headers.findIndex((h) => [normal(k), normal(label)].includes(normal(h)));
    if (i >= 0) map[k as Field] = i;
  }
  return map;
}
export function exportCSV(records: RecordData[]) {
  return Papa.unparse(
    publish(records).entries.map((b) => ({
      ID: b.id,
      Title: b.title,
      Authors: b.authorCredit,
      ISBN: b.isbn,
      Publisher: b.publisher,
      Published: b.publicationYear,
      Language: b.language,
    })),
    { escapeFormulae: true },
  );
}
export type Change = {
  item: RecordData;
  kind: 'New' | 'Modified' | 'Duplicate' | 'Unchanged';
  matches: string[];
  warnings: string[];
  decision: string;
};
export function preview(existing: RecordData[], t: Table, map: Mapping, ignoreZeros = false) {
  if (map.title == null) throw Error('Map the title column first.');
  const mapped = Object.values(map);
  if (new Set(mapped).size !== mapped.length) throw Error('Use each column only once.');
  const privateHeadings = [
    'location',
    'date',
    'quantity',
    'description',
    'pages',
    'notes',
    'gps',
    'acquisition date',
    'latitude',
    'longitude',
  ];
  for (const k of [
    'id',
    'title',
    'isbn',
    'authorCredit',
    'publicationYear',
    'publisher',
    'language',
  ] as const) {
    if (privateHeadings.includes(normal(t.headers[map[k] ?? -1])))
      throw Error('Private columns cannot be mapped to public fields.');
  }
  const changes: Change[] = [],
    errors: string[] = [];
  const seen = new Set<string>();
  const pool = existing.map((r) => r.edition);
  t.rows.forEach((row, i) => {
    const value = (k: Field) => {
      const raw = row[map[k] ?? -1]?.trim() || '';
      return ignoreZeros && !t.books && raw === '0' && k !== 'id' && k !== 'quantity' ? '' : raw;
    };
    const warnings: string[] = [];
    const title = value('title'),
      isbn = value('isbn'),
      year = value('publicationYear');
    if (!title) {
      errors.push('Row ' + (i + 2) + ' skipped — missing title.');
      return;
    }
    if (isbn && !isbnKey(isbn)) warnings.push('Invalid ISBN');
    for (const k of ['isbn', 'authorCredit', 'publicationYear', 'publisher', 'language'] as const)
      if (!value(k)) warnings.push('Missing ' + columns[k]);
    const published = year.match(/^(\d{4})(?:[-/].*)?$/)?.[1];
    if (year && !published) warnings.push('Check publication year');
    const quantity = Number(value('quantity') || 1);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000) {
      errors.push('Row ' + (i + 2) + ' skipped — check quantity (1–1000).');
      return;
    }
    const id = value('id');
    if (id && !/^[\w-]+$/.test(id)) {
      errors.push('Row ' + (i + 2) + ' skipped — invalid ID.');
      return;
    }
    const b: Book = t.books?.[i] ?? {
      id: id || 'book-' + crypto.randomUUID(),
      title,
      authorCredit: value('authorCredit') || null,
      isbn: isbn || null,
      publisher: value('publisher') || null,
      publicationYear: Number(published) || null,
      language: value('language') || null,
    };
    const item = create(b);
    item.notes = value('notes');
    item.pages = value('pages');
    item.copies = Array.from({ length: quantity }, (_, j) => ({
      id: j ? 'copy-' + crypto.randomUUID() : item.copies[0].id,
      location: value('location'),
      date: value('date'),
    }));
    item.sources.push({
      file: t.file,
      row: i + 2,
      values: Object.fromEntries(Object.entries(map).map(([k, n]) => [k, row[n] ?? ''])),
    });
    const matches = pool.filter((x) => x.id === b.id || match(x, b) !== 'different');
    const direct = existing.filter((r) =>
      id ? r.edition.id === id : isbnKey(isbn) && isbnKey(isbn) === isbnKey(r.edition.isbn),
    );
    const target = direct.length === 1 ? direct[0] : undefined;
    const conflict =
      target &&
      ((target.edition.isbn &&
        isbn &&
        target.edition.isbn !== isbn &&
        (!isbnKey(isbn) || isbnKey(target.edition.isbn) !== isbnKey(isbn))) ||
        (target.edition.workId && b.workId && target.edition.workId !== b.workId) ||
        (target.edition.authorId && b.authorId && target.edition.authorId !== b.authorId));
    const safe =
      target &&
      !conflict &&
      !seen.has(target.edition.id) &&
      (id || (normal(target.edition.title) === normal(title) && matches.length === 1));
    if (conflict) warnings.push('Conflicting identifiers');
    const change: Change = {
      item,
      matches: matches.map((m) => m.id),
      warnings,
      kind: matches.length ? 'Duplicate' : 'New',
      decision: matches.length ? 'skip' : 'new',
    };
    if (safe) {
      const merged = merge(target, item);
      change.kind =
        JSON.stringify({ ...merged, sources: [] }) === JSON.stringify({ ...target, sources: [] })
          ? 'Unchanged'
          : 'Modified';
      change.decision = change.kind === 'Unchanged' ? 'skip' : 'update:' + target.edition.id;
      seen.add(target.edition.id);
    } else pool.push(b);
    changes.push(change);
  });
  return { changes, errors };
}
function filled<T extends object>(old: T, next: T) {
  return {
    ...old,
    ...Object.fromEntries(
      Object.entries(next).filter(([, v]) => v != null && v !== '' && (!Array.isArray(v) || v.length)),
    ),
  };
}
function merge(old: RecordData, next: RecordData): RecordData {
  const edition = { ...filled(old.edition, next.edition), id: old.edition.id };
  const copies = old.copies.map((c, i) => (next.copies[i] ? { ...filled(c, next.copies[i]), id: c.id } : c));
  return {
    ...filled(old, next),
    edition,
    workRef: edition.workId || old.workRef,
    copies: [...copies, ...next.copies.slice(copies.length)],
    sources: [...old.sources, ...next.sources],
  };
}
export function apply(existing: RecordData[], changes: Change[]) {
  const result = [...existing],
    updated = new Set<string>();
  for (const { item, decision } of changes) {
    if (decision === 'skip') continue;
    if (decision === 'new') {
      if (result.some((r) => r.edition.id === item.edition.id)) {
        const id = 'book-' + crypto.randomUUID();
        result.push({
          ...item,
          edition: { ...item.edition, id },
          workRef: item.edition.workId || 'work-' + id,
          copies: item.copies.map((c) => ({ ...c, id: 'copy-' + crypto.randomUUID() })),
        });
      } else result.push(item);
      continue;
    }
    const index = result.findIndex((r) => 'update:' + r.edition.id === decision);
    if (index < 0 || updated.has(decision)) throw Error('Review conflicting updates to ' + decision);
    updated.add(decision);
    result[index] = merge(result[index], item);
  }
  return snapshot(result).records;
}
