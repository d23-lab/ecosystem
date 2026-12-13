import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@d23/design-system/tokens.css';
import '@d23/design-system/fonts.css';
import mark from '@d23/design-system/wordmark-positive.svg';
import { create, publish, snapshot, type RecordData } from '@d23/library-core/private';
import { exportCSV } from '@d23/library-core/exchange';
import { search } from '@d23/library-core/search';
import { open, save } from './storage';
import { Editor } from './Editor';
import { Import } from './Import';
import './style.css';
function download(name: string, data: unknown) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob([typeof data === 'string' ? data : JSON.stringify(data, null, 2)], {
      type: name.endsWith('csv') ? 'text/csv' : 'application/json',
    }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function App() {
  const [records, setRecords] = useState<RecordData[]>(),
    [panel, setPanel] = useState<'list' | 'import' | 'export' | RecordData>('list');
  const [q, setQ] = useState(''),
    [message, setMessage] = useState('Opening local storage…'),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    // Fetch the list face before the first private import, even for an empty collection.
    Promise.all([open(), document.fonts.load('700 19px "Source Serif 4"').catch(() => [])])
      .then(([r]) => {
        setRecords(r);
        setMessage('Local collection ready.');
      })
      .catch(() =>
        setMessage('Could not open the collection. Check IndexedDB access and backup compatibility.'),
      );
  }, []);
  async function commit(next: RecordData[]) {
    setBusy(true);
    try {
      await save(next);
      setRecords(next);
      setPanel('list');
      setQ('');
      setMessage('Saved in this browser. The public website has not changed.');
    } catch (e) {
      setMessage(String(e));
    } finally {
      setBusy(false);
      window.scrollTo(0, 0);
    }
  }
  const results = records
    ? search(
        records.map((r) => r.edition),
        q,
      )
    : [];
  return (
    <>
      <header>
        <img src={mark} width="96" alt="D23 Lab" />
        <span>LAB / PRIVATE</span>
      </header>
      <main>
        <h1>Librarian</h1>
        <p role="status">{message}</p>
        <p>
          Books stay in this browser profile on this site. Clearing site data or using private browsing can
          erase them. Export a private backup regularly and keep it somewhere safe.
        </p>
        {records && (
          <div inert={busy}>
            {panel === 'list' ? (
              <>
                <nav>
                  <button onClick={() => setPanel(create({ id: 'book-' + crypto.randomUUID(), title: '' }))}>
                    Add book
                  </button>
                  <button onClick={() => setPanel('import')}>Import or restore</button>
                  <button onClick={() => setPanel('export')}>Export</button>
                </nav>
                <label>
                  Search {records.length} editions
                  <input type="search" value={q} onChange={(e) => setQ(e.target.value)} />
                </label>
                <div aria-live="polite">{q && results.length + ' matching editions'}</div>
                {results.map(({ book }) => (
                  <button
                    className="row"
                    key={book.id}
                    onClick={() => {
                      setPanel(records.find((r) => r.edition.id === book.id)!);
                      window.scrollTo(0, 0);
                    }}
                  >
                    {book.title}
                    <small>{[book.authorCredit, book.isbn, book.id].filter(Boolean).join(' · ')}</small>
                  </button>
                ))}
              </>
            ) : (
              <>
                <button onClick={() => setPanel('list')}>← Back to collection</button>
                {panel === 'import' ? (
                  <Import records={records} commit={commit} />
                ) : panel === 'export' ? (
                  <section>
                    <h2>Export collection</h2>
                    <p>
                      The private backup contains all copies, source values and notes. Store it securely.
                      Never upload it to Studio.
                    </p>
                    <button onClick={() => download('librarian.private.json', snapshot(records))}>
                      Download private backup
                    </button>
                    <h3>Public files · {records.length} editions</h3>
                    <p>
                      Review the JSON below before sharing. Downloads do not publish anything. Check that
                      public fields contain no private information.
                    </p>
                    <button onClick={() => download('catalogue.json', publish(records))}>
                      Export public JSON
                    </button>
                    <button onClick={() => download('catalogue.csv', exportCSV(records))}>
                      Export public CSV
                    </button>
                    <details>
                      <summary>Preview public JSON</summary>
                      <pre>{JSON.stringify(publish(records), null, 2)}</pre>
                    </details>
                  </section>
                ) : (
                  <Editor initial={panel} records={records} commit={commit} />
                )}
              </>
            )}
          </div>
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
