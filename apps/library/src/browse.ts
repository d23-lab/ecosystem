import type { Book } from '@d23/library-core/catalogue';
import { search } from '@d23/library-core/search';

export const labels = {
  language: 'Language',
  publisher: 'Publisher',
  publicationYear: 'Year',
  category: 'Category',
};
export type Field = keyof typeof labels;
export type Filters = Partial<Record<Field, string>>;
export type Sort = 'relevance' | 'title' | 'author';
const compare = new Intl.Collator('en', { sensitivity: 'base', numeric: true }).compare;

export function facets(books: Book[]) {
  return (Object.keys(labels) as Field[]).map(field => {
    const values = new Set(books.map(b => b[field]));
    const options = [...values].filter(v => v != null).map(String).sort(compare);
    if (field === 'publicationYear') options.reverse();
    return { field, options, missing: values.has(null) || values.has(undefined) };
  }).filter(f => f.options.length);
}

export function browse(books: Book[], query: string, filters: Filters, sort: Sort) {
  const active = (Object.keys(filters) as Field[]).filter(field => filters[field]);
  const matches = books.filter(b => active.every(field =>
    (b[field] == null ? 'missing' : 'value:' + b[field]) === filters[field]
  ));
  const hits = search(matches, query);
  const best = hits[0]?.rank;
  if (sort !== 'relevance') hits.sort(({book: a}, {book: b}) => {
    if (sort === 'author') {
      const byAuthor = Number(!a.authorCredit) - Number(!b.authorCredit)
        || compare(a.authorCredit ?? '', b.authorCredit ?? '');
      if (byAuthor) return byAuthor;
    }
    return compare(a.title, b.title) || compare(a.id, b.id);
  });
  return { hits, best, applied: active.length };
}
