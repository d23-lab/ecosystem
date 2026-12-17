import type { Book } from './catalogue';
import { normal, digits, isbnKey } from './normalise';
import { credits } from './authors';
import { titles } from './works';
// One insertion, deletion, substitution or adjacent transposition.
function near(a: string, b: string) {
  if (a.length < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return (
    a.slice(i + 1) === b.slice(i) ||
    a.slice(i) === b.slice(i + 1) ||
    a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  );
}
export const missing = 'Not found in the catalogue. The owner may still have this book.';
export function search(books: Book[], input: string) {
  const q = normal(input),
    code = digits(input),
    key = isbnKey(input),
    parts = q.split(' ');
  const hits = books.map((book) => {
    let rank = 99;
    const names = titles(book),
      author = credits(book),
      pub = normal(book.publisher);
    const fields = [...names, ...author, pub, normal(book.category), ...(book.tags ?? []).map(normal)];
    if (!input.trim()) rank = 8;
    else if (key && isbnKey(book.isbn) === key) rank = 0;
    else if (q && normal(book.title) === q) rank = 1;
    else if (/^[\dX]{5,13}$/.test(code) && digits(book.isbn).includes(code)) rank = 2;
    else if (q && names.slice(1).includes(q)) rank = 2;
    else if (q && parts.every((p) => [...names, ...author].some((f) => f.includes(p)))) rank = 3;
    else if (q && parts.every((p) => fields.some((f) => f.includes(p)))) rank = 4;
    else if (
      q &&
      parts.every((p) => fields.some((f) => f.includes(p) || f.split(' ').some((w) => near(p, w))))
    )
      rank = 5;
    return { book, rank };
  });
  return hits
    .filter((h) => h.rank < 99)
    .sort((a, b) => a.rank - b.rank || a.book.title.localeCompare(b.book.title, 'en'));
}
