import { useRef, useState, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import '@d23/design-system/tokens.css';
import '@d23/design-system/fonts.css';
import mark from '@d23/design-system/wordmark-positive.svg';
import { study } from '@d23/design-system/studies.mjs';
import { catalogue, candidates, type Book } from '@d23/library-core/catalogue';
import { search, missing } from '@d23/library-core/search';
import { works } from '@d23/library-core/works';
import { sameAuthor } from '@d23/library-core/authors';
import { recommend } from '@d23/library-core/recommend';
import source from '../data/catalogue.json?url&no-inline';
import ideas from '../data/candidates.json';
import './style.css';
const root = createRoot(document.getElementById('root')!);
function info(b: Book) {
  return [
    b.publisher,
    b.publicationYear,
    b.language,
    b.isbn && 'ISBN ' + b.isbn,
    b.series,
    b.volume && 'Vol. ' + b.volume,
  ]
    .filter(Boolean)
    .join(' · ');
}
function App({ books }: { books: Book[] }) {
  const [q, setQ] = useState(''),
    [limit, setLimit] = useState(24),
    [selected, select] = useState<Book>(),
    [gifts, toggle] = useState(false);
  const input = useRef<HTMLInputElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const hits = useMemo(() => search(books, q), [books, q]);
  const same = selected ? books.filter((b) => sameAuthor(b, selected)) : [];
  function show(book: Book) {
    select(book);
    dialog.current?.showModal();
    if (dialog.current) dialog.current.scrollTop = 0;
    dialog.current?.querySelector('button')?.focus();
  }
  const count = works(same);
  const pool = useMemo(() => candidates.parse(ideas), []);
  const list = gifts ? recommend(books, pool.entries, pool.preferredLanguages) : [];
  const status = !q.trim()
    ? 'All books'
    : !hits.length
      ? missing
      : hits[0].rank <= 1
        ? 'Already in the library'
        : 'Possible matching work or alternative edition';
  return (
    <>
      <a className="skip" href="#query">
        Skip to search
      </a>
      <header className="wrap">
        <a href="/" aria-label="D23 Lab, home">
          <img src={mark} width="96" alt="D23 Lab" />
        </a>
        <span>LAB / LIBRARY</span>
        <a href="/archive/">Archive ↗</a>
      </header>
      <main>
        <section data-d23-theme="dark">
          <div className="wrap hero">
            <div aria-hidden="true" className="orbit" dangerouslySetInnerHTML={{ __html: study(1, 23) }} />
            <h1>Library</h1>
            <p>Check the collection before choosing a gift.</p>
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                document.getElementById('results')?.focus();
              }}
            >
              <label htmlFor="query">Search by title, author, ISBN or publisher</label>
              <div className="bar">
                <input
                  ref={input}
                  id="query"
                  type="search"
                  autoComplete="off"
                  value={q}
                  onFocus={() => toggle(false)}
                  onChange={(e) => {
                    toggle(false);
                    setQ(e.target.value);
                    setLimit(24);
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    setQ('');
                    setLimit(24);
                    input.current?.focus();
                  }}
                >
                  Clear
                </button>
              </div>
            </form>
          </div>
        </section>
        <div className="wrap">
          <nav aria-label="Library views">
            <button aria-pressed={!gifts} onClick={() => toggle(false)}>
              Catalogue <span>{books.length}</span>
            </button>
            <button aria-pressed={gifts} onClick={() => toggle(true)}>
              Gift ideas
            </button>
          </nav>
          {gifts ? (
            <section>
              <h2>Gift ideas</h2>
              <p>
                Suggestions use reviewed books, wishlist entries, series gaps, recorded authors and preferred
                languages. Check the edition before buying.
              </p>
              {!list.length && (
                <p role="status">
                  No reviewed gift ideas are available yet. You can still check a title in the catalogue.
                </p>
              )}
              {list.map(({ book, review, reasons, score }) => (
                <article key={book.id}>
                  <span>
                    {review ? 'Check with the owner' : 'Not found in the catalogue'} · {score} points
                  </span>
                  <h3>{book.title}</h3>
                  <p>
                    {book.authorCredit} {info(book)}
                  </p>
                  <p>{reasons.join(' · ')}</p>
                  {book.source && <small>Source · {book.source}</small>}
                </article>
              ))}
            </section>
          ) : (
            <section>
              <div role="status">
                <h2 tabIndex={-1} id="results">
                  {status}
                  {q.trim() && hits.length > 0 ? ' · ' + hits.length : ''}
                </h2>
              </div>
              {q.trim() && hits.length > 0 && (
                <p>
                  {hits[0].rank === 0
                    ? 'An ISBN matches a recorded edition.'
                    : hits[0].rank === 1
                      ? 'A title matches. Check the author and edition.'
                      : 'These records may be related. Check the details before buying.'}
                </p>
              )}
              {hits.slice(0, limit).map(({ book, rank }) => (
                <button className="entry" key={book.id} onClick={() => show(book)}>
                  <span>{book.id.toUpperCase()}</span>
                  <strong>
                    {book.title}
                    {rank === 5 && <small>Approximate match</small>}
                  </strong>
                  <div>{book.authorCredit || 'Author not recorded'}</div>
                  <span>{book.publicationYear} ↗</span>
                </button>
              ))}
              {hits.length > limit && (
                <button className="more" onClick={() => setLimit(limit + 24)}>
                  Show more books
                </button>
              )}
            </section>
          )}
        </div>
        <dialog ref={dialog} onClose={() => select(undefined)} aria-labelledby="book">
          <button className="close" onClick={() => dialog.current?.close()}>
            Close ×
          </button>
          {selected && (
            <>
              <span>{selected.id} / Recorded edition</span>
              <h2 id="book" aria-live="polite">
                {selected.title}
              </h2>
              <p>{selected.authorCredit || 'Author not recorded'}</p>
              <p>{info(selected)}</p>
              {selected.alternativeTitles?.length ? (
                <p>Alternative titles · {selected.alternativeTitles.join(' / ')}</p>
              ) : null}
              {same.length > 0 && (
                <>
                  <h3>Same author credit</h3>
                  <p>
                    {count} estimated distinct {count === 1 ? 'work' : 'works'} across {same.length}{' '}
                    {same.length === 1 ? 'record' : 'records'}.
                  </p>
                  {same
                    .filter((b) => b.id !== selected.id)
                    .map((b) => (
                      <button className="related" key={b.id} onClick={() => show(b)}>
                        {b.title} ↗
                      </button>
                    ))}
                </>
              )}
            </>
          )}
        </dialog>
      </main>
      <footer className="wrap">
        <a href="/">D23 Lab ↗</a>
        <span>Search runs on this device.</span>
      </footer>
    </>
  );
}
fetch(source)
  .then((r) => r.json())
  .then((data) => root.render(<App books={catalogue.parse(data).entries} />))
  .catch(() => root.render(<p role="alert">Catalogue unavailable. Reload to try again.</p>));
