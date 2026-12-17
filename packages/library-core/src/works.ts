import type { Book } from './catalogue';
import { normal, isbnKey } from './normalise';
import { sameAuthor } from './authors';
export const titles = (b: Book) => [b.title, ...(b.alternativeTitles ?? [])].map(normal).filter(Boolean);
export function match(a: Book, b: Book) {
  if (isbnKey(a.isbn) && isbnKey(a.isbn) === isbnKey(b.isbn)) return 'owned';
  if (a.workId && a.workId === b.workId) return 'owned';
  if (titles(a).some((t) => titles(b).includes(t))) return 'possible';
  if (a.series && normal(a.series) === normal(b.series) && a.volume && a.volume === b.volume)
    return 'possible';
  if (sameAuthor(a, b)) {
    if (a.language && b.language && normal(a.language) !== normal(b.language) && !(a.workId && b.workId))
      return 'possible';
    const [x, y] = [normal(a.title), normal(b.title)];
    if (x && y && (x.startsWith(y + ' ') || y.startsWith(x + ' '))) return 'possible';
  }
  return 'different';
}
export function works(books: Book[]) {
  const known: Book[] = [];
  for (const b of books) {
    if (
      !known.some(
        (k) =>
          match(k, b) === 'owned' ||
          (!(k.workId && b.workId) && titles(k).some((t) => titles(b).includes(t))),
      )
    )
      known.push(b);
  }
  return known.length;
}
