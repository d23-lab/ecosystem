import { it, expect } from 'vitest';
import { catalogue, candidates, type Book } from '@d23/library-core/catalogue';
import { isbnKey } from '@d23/library-core/normalise';
import { search, missing } from '@d23/library-core/search';
import { sameAuthor } from '@d23/library-core/authors';
import { works } from '@d23/library-core/works';
import { recommend } from '@d23/library-core/recommend';
import source from '../data/catalogue.json';
import pool from '../data/candidates.json';
const books = catalogue.parse(source).entries;
const fixture: Book = {
  id: 'a',
  title: 'One',
  authorCredit: 'López, Alba',
  isbn: '0306406152',
  authorId: 'alba',
  workId: 'first',
  authorAliases: ['Alba Lopez'],
  language: 'Spanish',
  alternativeTitles: ['Uno'],
  series: 'Numbers',
  volume: 1,
};
it('validates the live datasets and finds every available valid ISBN', () => {
  candidates.parse(pool);
  expect(books.length).toBe(source.entries.length);
  expect(books.every((b) => b.title.trim())).toBe(true);
  const valid = books.filter((b) => isbnKey(b.isbn));
  for (const b of valid)
    expect(search(books, b.isbn!).some((h) => h.rank === 0 && h.book.id === b.id)).toBe(true);
  console.log('Validated records and ISBNs', books.length, valid.length);
});
it('ranks exact ISBN equivalents, titles, credits, aliases and typos', () => {
  expect(isbnKey('0-306-40615-2')).toEqual('9780306406157');
  expect(isbnKey('9780306406158')).toBe('');
  const list = [{ title: 'One story', id: 's', publisher: 'Cátedra' }, fixture];
  for (const q of ['9780306406157', 'one', 'uno', 'ONE LOPEZ', 'Alba Lopez', 'lóepz'])
    expect(search(list, q)[0].book.id).toBe('a');
  expect(search(list, 'cated')[0].book.id).toBe('s');
  expect(search(list, 'NotARealBook')).toEqual([]);
  expect(missing).toContain('may still have');
  expect(sameAuthor(fixture, { id: 'x', title: 'x', authorCredit: 'Alba' })).toBe(false);
  expect(sameAuthor(fixture, { id: 'x', title: 'x', authorCredit: 'Alba Lopez' })).toBe(true);
  expect(works([fixture, { ...fixture, id: 'b', title: 'Uno' }])).toBe(1);
});
it('excludes owned ISBNs and works, flags uncertain editions and translations', () => {
  const candidate = {
    id: 'b',
    title: 'Two',
    authorId: 'alba',
    wishlist: true,
    series: 'Numbers',
    volume: 2,
    language: 'Spanish',
  };
  expect(
    recommend(
      [fixture],
      [
        { ...candidate, isbn: '9780306406157' },
        { ...candidate, workId: 'first' },
      ],
      [],
    ),
  ).toEqual([]);
  for (const title of ['Uno', 'One', 'One revised'])
    expect(recommend([fixture], [{ ...candidate, title }], [])[0].review).toBe(true);
  expect(recommend([fixture], [{ ...candidate, language: 'English' }], [])[0].review).toBe(true);
  expect(recommend([fixture], [candidate], ['Spanish'])[0]).toMatchObject({ score: 160, review: false });
  for (const [n, score] of [
    [1, 10],
    [2, 20],
    [4, 20],
    [5, 30],
  ]) {
    const owned = Array.from({ length: n }, (_, i) => ({
      id: String(i),
      title: String(i),
      authorId: 'alba',
    }));
    expect(recommend(owned, [{ id: 'next', title: 'Other', authorId: 'alba' }], [])[0].score).toBe(score);
  }
  expect(recommend(books, [], [])).toEqual([]);
});

it('keeps canonical identifiers distinct for homonyms and groups confirmed translations', () => {
  const a = { id: 'a', title: 'Title', authorId: 'a', workId: 'one' };
  expect(works([a, { ...a, id: 'b', workId: 'two' }])).toBe(2);
  expect(works([a, { ...a, id: 'c', title: 'Título' }])).toBe(1);
});
