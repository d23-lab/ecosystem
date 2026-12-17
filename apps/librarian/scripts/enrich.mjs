// One manually chosen author. Never read or transmit collection files.
import { mkdirSync, existsSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
const [id, ...extra] = process.argv.slice(2);
if (!/^OL\d+A$/.test(id) || extra.length) throw Error('Supply one Open Library author ID, e.g. OL23919A');
const dir = new URL('../.openlibrary/', import.meta.url);
mkdirSync(dir, { recursive: true });
const cache = new URL(id + '.json', dir);
if (!existsSync(cache)) {
  const email = process.env.OPENLIBRARY_EMAIL;
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) throw Error('Set OPENLIBRARY_EMAIL to a contact address.');
  const lock = new URL('request.lock', dir);
  writeFileSync(lock, '', { flag: 'wx' });
  try {
    await wait(1100);
    const url = new URL('https://openlibrary.org/search.json');
    url.search = new URLSearchParams({
      q: 'author_key:' + id,
      fields: 'key,title,author_key,author_name',
      limit: '20',
    });
    const response = await fetch(url, {
      headers: { 'User-Agent': 'D23Librarian/0.1 (' + email + ')' },
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok)
      throw Error('Open Library ' + response.status + '. Stop and check usage limits before retrying.');
    const { docs } = await response.json();
    const works = docs.filter(
      (d) => /^\/works\/OL\d+W$/.test(d.key) && d.title && d.author_key?.includes(id),
    );
    writeFileSync(
      cache,
      JSON.stringify({ source: url.href, retrieved: new Date().toISOString(), works }, null, 2),
    );
  } finally {
    rmSync(lock);
  }
}
console.log(readFileSync(cache, 'utf8'));
