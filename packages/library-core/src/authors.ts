import type { Book } from './catalogue';
import { normal } from './normalise';
export const credits = (b: Book) => [b.authorCredit, ...(b.authorAliases ?? [])].map(normal).filter(Boolean);
export function sameAuthor(a: Book, b: Book) {
  if (a.authorId && b.authorId) return a.authorId === b.authorId;
  return credits(a).some((c) => credits(b).includes(c));
}
