import Papa from 'papaparse';
import type { Book } from './catalogue';

export function publicCSV(books: Book[]) {
  return Papa.unparse(
    books.map(b => ({
      ID: b.id,
      Title: b.title,
      Authors: b.authorCredit,
      ISBN: b.isbn,
      Publisher: b.publisher,
      Published: b.publicationYear,
      Language: b.language,
      Category: b.category,
      Tags: b.tags?.join(' | '),
      Series: b.series,
      Volume: b.volume,
    })),
    { escapeFormulae: /^[\s]*[=+@-]|^[\t\r]/ },
  );
}
