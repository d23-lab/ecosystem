import type { Book, Candidate } from './catalogue';
import { normal } from './normalise';
import { sameAuthor } from './authors';
import { match, works } from './works';
export function recommend(owned: Book[], pool: Candidate[], languages: string[]) {
  return pool
    .flatMap((book) => {
      const matches = owned.map((b) => match(b, book));
      if (matches.includes('owned')) return [];
      const review = !!book.review || matches.includes('possible');
      const reasons: string[] = [];
      let score = 0;
      function add(n: number, reason: string) {
        score += n;
        reasons.push(reason + ' (+' + n + ')');
      }
      if (book.wishlist) add(100, 'On the wishlist');
      if (
        book.series &&
        book.volume &&
        owned.some((b) => normal(b.series) === normal(book.series) && b.volume && b.volume !== book.volume) &&
        !owned.some((b) => normal(b.series) === normal(book.series) && b.volume === book.volume)
      )
        add(40, 'Series volume not recorded');
      const count = works(owned.filter((b) => sameAuthor(b, book)));
      if (count)
        add(
          count >= 5 ? 30 : count >= 2 ? 20 : 10,
          count + ' recorded ' + (count === 1 ? 'work' : 'works') + ' by this author',
        );
      if (book.language && languages.map(normal).includes(normal(book.language)))
        add(10, 'Preferred language');
      if (!score && !review) return [];
      if (review) reasons.unshift('Check the work, translation or edition with the owner.');
      return [{ book, review, reasons, score }];
    })
    .sort(
      (a, b) =>
        Number(a.review) - Number(b.review) || b.score - a.score || a.book.id.localeCompare(b.book.id, 'en'),
    );
}
