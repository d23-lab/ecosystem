// Node 24 reads these shared TypeScript validators directly.
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { catalogue } from '../../../packages/library-core/src/catalogue.ts';
import { isbnKey, normal } from '../../../packages/library-core/src/normalise.ts';

const master = new URL('../data/catalogue.json', import.meta.url);
function read(file) {
  let data;
  try {
    data = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch {
    throw Error('Cannot read public JSON. Check the file path and syntax.');
  }
  const parsed = catalogue.safeParse(data);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) console.error(issue.path.join('.'), issue.message);
    throw Error('Invalid public catalogue');
  }
  return parsed.data;
}

function check(entries) {
  const seen = new Map();
  let invalid = 0, valid = 0;
  function compare(field, value, id) {
    if (!value) return;
    const key = field + ':' + value;
    if (seen.has(key)) console.warn('Review', field, seen.get(key), id);
    else seen.set(key, id);
  }
  for (const b of entries) {
    const isbn = isbnKey(b.isbn);
    if (isbn) valid++;
    else if (b.isbn) {
      console.error('Invalid ISBN', b.id);
      invalid++;
    }
    compare('ISBN', isbn, b.id);
    compare('title', normal(b.title), b.id);
    if (b.authorCredit) compare('title/credit', normal(b.title) + '/' + normal(b.authorCredit), b.id);
  }
  console.log(entries.length, 'records,', valid, 'valid ISBNs,', invalid, 'invalid ISBNs');
  if (invalid) throw Error('Review ISBNs before import');
}

try {
  const [file, flag, ...rest] = process.argv.slice(2);
  if (rest.length || (flag && flag !== '--apply') || file === '--apply')
    throw Error('Usage: pnpm catalogue [public.json [--apply]]');
  const next = read(file ?? master);
  check(next.entries);
  if (file) {
    const incoming = new Set(next.entries.map(b => b.id));
    const missing = read(master).entries.filter(b => !incoming.has(b.id));
    if (missing.length) throw Error('Refusing to remove ' + missing.length + ' existing IDs');
    if (flag) {
      const tmp = new URL('catalogue.json.tmp', master);
      writeFileSync(tmp, JSON.stringify(next, null, 2) + '\n', { flag: 'wx' });
      renameSync(tmp, master);
      console.log('Updated local master. Review the Git diff before publication.');
    }
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
