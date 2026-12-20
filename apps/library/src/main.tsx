import { useEffect, useRef, useState, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import '@d23/design-system/tokens.css';
import '@d23/design-system/fonts.css';
import mark from '@d23/design-system/wordmark-positive.svg';
import { study } from '@d23/design-system/studies.mjs';
import { catalogue, candidates, type Book } from '@d23/library-core/catalogue';
import { browse, facets, labels, type Filters, type Sort } from './browse';
import { publicCSV } from '@d23/library-core/public-csv';
import { missing } from '@d23/library-core/search';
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
    b.category,
    b.tags?.join(' / '),
    b.series,
    b.volume && 'Vol. ' + b.volume,
  ]
    .filter(Boolean)
    .join(' · ');
}
const sortKey = 'd23.library.sort';
function initialSort(): Sort {
  try {
    const saved = localStorage.getItem(sortKey);
    if (saved === 'title' || saved === 'author') return saved;
  } catch { /* Storage is optional. */ }
  return 'relevance';
}
function download(books: Book[]) {
  const blob = new Blob(['\uFEFF', publicCSV(books)], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'd23-library.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const mentions: Record<string, {title:string; href:string}[]> =
  JSON.parse(document.getElementById('mentions')?.textContent || '{}');
const initialBook = new URLSearchParams(location.search).get('book');

function setEdition(id?: string) {
  const url = new URL(location.href);
  if (id) url.searchParams.set('book', id);
  else url.searchParams.delete('book');
  history.replaceState(null, '', url);
}

function App({ books }: { books: Book[] }) {
  const [q, setQ] = useState(''),
    [limit, setLimit] = useState(24),
    [selected, select] = useState<Book>(),
    [gifts, toggle] = useState(false);
  const input = useRef<HTMLInputElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const [sort, setSort] = useState<Sort>(initialSort);
  const [filters, setFilters] = useState<Filters>({});
  const fields = useMemo(() => facets(books), [books]);
  const { hits, best, applied } = useMemo(
    () => browse(books, q, filters, sort), [books, q, filters, sort],
  );
  const same = selected ? books.filter((b) => sameAuthor(b, selected)) : [];
  function show(book: Book) {
    setUnavailable(false);
    setEdition(book.id);
    select(book);
    dialog.current?.showModal();
    if (dialog.current) dialog.current.scrollTop = 0;
    dialog.current?.querySelector('button')?.focus();
  }
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    if (!initialBook) return;
    const match = books.find(b => b.id === initialBook);
    if (match) show(match);
    else setUnavailable(true);
  }, [books]);
  function dismissMissingEdition() {
    if (!unavailable) return;
    setUnavailable(false);
    setEdition();
  }
  const count = works(same);
  const pool = useMemo(() => candidates.parse(ideas), []);
  const list = gifts ? recommend(books, pool.entries, pool.preferredLanguages) : [];
  const status = !books.length ? 'The catalogue is empty'
    : !hits.length ? (applied ? 'No books match these filters' : missing)
    : !q.trim() ? (applied ? 'Filtered books' : 'All books')
    : best <= 1 ? 'Already in the library' : 'Possible matches';
  return (
    <>
      <a className="skip" href="#query">
        Skip to search
      </a>
      <header className="wrap">
        <a href="/" aria-label="D23 Lab, home">
          <img src={mark} width="96" height="31" alt="D23 Lab" />
        </a>
        <span>LAB / LIBRARY</span>
        <a href="/archive/">Archive ↗</a>
      </header>
      <main>
        {unavailable && <p className="wrap" role="alert">This edition is unavailable. Try searching by title.</p>}
        <section data-d23-theme="dark">
          <div className="wrap hero">
            <div aria-hidden="true" className="orbit" dangerouslySetInnerHTML={{ __html: study(1, 23) }} />
            <h1>Library</h1>
            <p>Search the collection or choose a book at random.</p>
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                document.getElementById('results')?.focus();
              }}
            >
              <label htmlFor="query">Search by title, author, ISBN or publisher{books.some(b => b.tags?.length) && ' or tag'}</label>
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
                    dismissMissingEdition();
                    setQ(e.target.value);
                    setLimit(24);
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    dismissMissingEdition();
                    setFilters({});
                    setQ('');
                    setLimit(24);
                    input.current?.focus();
                  }}
                >
                  Clear all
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
              <a href="https://www.amazon.es/hz/wishlist/ls/36ZEMBGT8YT9M?ref_=wl_share" rel="noreferrer">
                My Amazon wish list <span aria-hidden="true">↗</span>
              </a>
              <p>Thinking of another book? Search the catalogue to see if I already have it.</p>
              {list.length > 0 && (
                <p>
                  These suggestions use reviewed books, series gaps, recorded authors and preferred languages.
                  Check the edition before buying.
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
              <div className="controls">
                <details>
                  <summary>Filters{applied ? ' (' + applied + ')' : ''}</summary>
                  <div className="fields">
                    {fields.map(({field, options, missing}) => (
                      <label key={field}>{labels[field]}
                        <select value={filters[field] ?? ''} onChange={e => {
                          dismissMissingEdition();
                          setFilters({ ...filters, [field]: e.target.value });
                          setLimit(24);
                        }}>
                          <option value="">All</option>
                          {options.map(value => <option key={value} value={'value:' + value}>{value}</option>)}
                          {missing && <option value="missing">Not recorded</option>}
                        </select>
                      </label>
                    ))}
                  </div>
                </details>
                <label>Sort by
                  <select value={sort} onChange={e => {
                    const value = e.target.value as Sort;
                    setSort(value);
                    setLimit(24);
                    try { localStorage.setItem(sortKey, value); } catch { /* Session only. */ }
                  }}>
                    <option value="relevance">Relevance</option>
                    <option value="title">Title</option>
                    <option value="author">Author</option>
                  </select>
                </label>
                <button disabled={!hits.length} onClick={() => show(hits[Math.floor(Math.random() * hits.length)].book)}>
                  Random book
                </button>
                <button disabled={!hits.length} onClick={() => download(hits.map(h => h.book))}>
                  Export CSV
                </button>
              </div>
              <div role="status">
                <h2 tabIndex={-1} id="results">
                  {status}
                  {' · ' + hits.length}
                </h2>
              </div>
              {applied > 0 && !hits.length && (
                <button className="more" onClick={() => { setFilters({}); setLimit(24); }}>
                  Reset filters
                </button>
              )}
              {q.trim() && hits.length > 0 && (
                <p>
                  {best === 0
                    ? 'An ISBN matches a recorded edition.'
                    : best === 1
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
        <dialog ref={dialog} onClose={() => {
          select(undefined);
          setEdition();
          if (document.activeElement === document.body) input.current?.focus();
        }} aria-labelledby="book">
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
              {Object.hasOwn(mentions, selected.id) && <>
                <h3>In the archive</h3>
                <ul>{mentions[selected.id].map(link => <li key={link.href}><a href={link.href}>{link.title}</a></li>)}</ul>
              </>}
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
