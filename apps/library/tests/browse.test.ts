import { expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, copyFileSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { catalogue, type Book } from '@d23/library-core/catalogue';
import { publicCSV } from '@d23/library-core/public-csv';
import { normal } from '@d23/library-core/normalise';
import { browse, facets } from '../src/browse';

const a = { id: 'a', title: 'Árbol', authorCredit: 'Zoë', language: 'Spanish', category: 'Art',
  publisher: 'One', tags: ['Técnica'], publicationYear: 2000 };
const books: Book[] = [a, { ...a, id: 'b', title: 'Dos', authorCredit: 'Ana', language: 'English' },
  { id: 'c', title: 'Blue' }, { ...a, id: 'd', title: 'Tree', publisher: 'Two', category: null }];

it('normalises accents, credits, tags and punctuation without changing the source', () => {
  expect(normal('  ÁRBOL—Zoë ')).toBe('arbol zoe');
  expect(browse(books, 'ARBOL zoe TECNICA', {}, 'title').hits.map(h => h.book.id)).toEqual(['a']);
  expect(books[0].title).toBe('Árbol');
});
it('intersects available fields with search and distinguishes missing metadata', () => {
  const filters = { category: 'value:Art', language: 'value:Spanish', publisher: 'value:One', publicationYear: 'value:2000' };
  expect(browse(books, 'tecnica', filters, 'title').hits.map(h => h.book.id)).toEqual(['a']);
  expect(browse(books, 'Blue', filters, 'title').hits).toEqual([]);
  expect(browse(books, '', { language: 'missing' }, 'author').hits[0].book.id).toBe('c');
  expect(facets([books[2]])).toEqual([]);
  expect(facets(books).find(f => f.field === 'category')).toMatchObject({options:['Art'], missing:true});
});
it('sorts by title or full credit, keeps missing credits last and preserves match evidence', () => {
  expect(browse(books, '', {}, 'title').hits.map(h => h.book.id)).toEqual(['a','c','b','d']);
  expect(browse(books, '', {}, 'author').hits.map(h => h.book.id)).toEqual(['b','a','d','c']);
  expect(browse([a, {...a, id:'e', title:'A árbol'}], 'arbol', {}, 'title').best).toBe(1);
});
it('rejects invalid public values, private keys, duplicate IDs and unknown versions', () => {
  for (const invalid of [{title:' '},{publicationYear:0},{tags:['']},{notes:'private'},{location:'private'}])
    expect(catalogue.safeParse({schemaVersion:1, entries:[{...a,...invalid}]}).success).toBe(false);
  expect(catalogue.safeParse({schemaVersion:1, entries:[a,a]}).success).toBe(false);
  expect(catalogue.safeParse({schemaVersion:2, entries:[]}).success).toBe(false);
});
it('imports a complete snapshot without dropping duplicates or overwriting invalid input', () => {
  const dir = mkdtempSync(join(tmpdir(), 'd23-library-'));
  try {
    const app = join(dir, 'apps/library');
    mkdirSync(join(app, 'scripts'), {recursive:true});
    mkdirSync(join(app, 'data'));
    symlinkSync(resolve('../../packages'), join(dir, 'packages'), 'dir');
    copyFileSync('scripts/catalogue.mjs', join(app, 'scripts/catalogue.mjs'));
    const master = join(app, 'data/catalogue.json');
    const file = join(dir, 'test.json');
    const run = (entries: Book[], apply = false) => {
      writeFileSync(file, JSON.stringify({schemaVersion:1, entries}));
      return spawnSync(process.execPath, ['scripts/catalogue.mjs',file,...(apply ? ['--apply'] : [])],
        {cwd:app, encoding:'utf8'});
    };
    const first = {...a, isbn:'0306406152'};
    const second = {...a, id:'b', isbn:'9780306406157', title:'arbol'};
    const original = JSON.stringify({schemaVersion:1, entries:[first]});
    writeFileSync(master, original);
    const repeated = run([first,second]);
    expect(repeated.status).toBe(0);
    expect(repeated.stderr).toContain('Review ISBN a b');
    expect(repeated.stderr).toContain('Review title/credit a b');
    expect(run([second], true).stderr).toContain('Refusing to remove');
    expect(run([{...first,isbn:'9780306406158'}], true).stderr).toContain('Invalid ISBN a');
    expect(readFileSync(master,'utf8')).toBe(original);
    expect(run([first,second], true).status).toBe(0);
    expect(JSON.parse(readFileSync(master,'utf8')).entries).toEqual([first,second]);
  } finally { rmSync(dir, {recursive:true, force:true}); }
});
it('exports only public columns and escapes formulae and delimiters', () => {
  const item = {...a, title:'=1+1', publisher:'A, B', notes:'secret'};
  const csv = publicCSV([item]);
  expect(csv).toContain("'=1+1");
  expect(csv).toContain('"A, B"');
  expect(csv).not.toContain('secret');
});
