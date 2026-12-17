import { useState } from 'react';
import { type Book } from '@d23/library-core/catalogue';
import { type RecordData } from '@d23/library-core/private';
import { isbnKey } from '@d23/library-core/normalise';
import { match } from '@d23/library-core/works';
export function Editor({
  initial,
  records,
  commit,
}: {
  initial: RecordData;
  records: RecordData[];
  commit: (r: RecordData[]) => void;
}) {
  const [draft, set] = useState(initial);
  const b = draft.edition;
  const others = records.filter((r) => r.edition.id !== b.id);
  const matches = others.filter((r) => match(r.edition, b) !== 'different');
  const field = (k: keyof Book, label: string, numeric = false) => (
    <label>
      {label}
      <input
        required={k === 'title'}
        type={numeric ? 'number' : 'text'}
        min={1}
        value={String(b[k] ?? '')}
        onChange={(e) =>
          set({
            ...draft,
            edition: {
              ...b,
              [k]: e.target.value ? (numeric ? Number(e.target.value) : e.target.value) : null,
            },
          })
        }
      />
    </label>
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!matches.length || confirm('Keep as a separate edition?'))
          commit([
            ...others,
            {
              ...draft,
              edition: {
                ...b,
                authorAliases: b.authorAliases?.filter((s) => s.trim()),
                alternativeTitles: b.alternativeTitles?.filter((s) => s.trim()),
              },
              workRef: b.workId || 'work-' + b.id,
            },
          ]);
      }}
    >
      <h2>{others.length === records.length ? 'New book' : 'Edit book'}</h2>
      <p>
        Edition · {b.id} / Work · {b.workId || 'work-' + b.id}
      </p>
      <h3>Public bibliography</h3>
      <div className="fields">
        {field('title', 'Title')}
        {field('authorCredit', 'Authors')}
        {field('isbn', 'ISBN')}
        {field('publisher', 'Publisher')}
        {field('publicationYear', 'Published', true)}
        {field('language', 'Language')}
        {field('workId', 'Confirmed work ID')}
        {field('authorId', 'Author ID')}
        {field('series', 'Series')}
        {field('volume', 'Volume', true)}
        {(['alternativeTitles', 'authorAliases'] as const).map((k) => (
          <label key={k}>
            {k === 'alternativeTitles' ? 'Alternative titles' : 'Author aliases'} · one per line
            <textarea
              value={b[k]?.join('\n') ?? ''}
              onChange={(e) => set({ ...draft, edition: { ...b, [k]: e.target.value.split('\n') } })}
            />
          </label>
        ))}
      </div>
      {b.isbn && !isbnKey(b.isbn) && <p role="alert">Invalid ISBN. Check the digits before saving.</p>}
      {matches.length > 0 && (
        <p>Possible duplicates · {matches.map((r) => r.edition.title + ' / ' + r.edition.id).join(', ')}</p>
      )}
      <h3>Private details</h3>
      <label>
        Notes
        <textarea value={draft.notes} onChange={(e) => set({ ...draft, notes: e.target.value })} />
      </label>
      <label>
        Pages
        <input value={draft.pages} onChange={(e) => set({ ...draft, pages: e.target.value })} />
      </label>
      {draft.copies.map((c, i) => (
        <fieldset key={c.id}>
          <legend>
            Copy {i + 1} · {c.id}
          </legend>
          {(['location', 'date'] as const).map((k) => (
            <label key={k}>
              {k === 'location' ? 'Location' : 'Acquisition date'}
              <input
                value={c[k]}
                onChange={(e) =>
                  set({
                    ...draft,
                    copies: draft.copies.map((x) => (x === c ? { ...x, [k]: e.target.value } : x)),
                  })
                }
              />
            </label>
          ))}
          {draft.copies.length > 1 && (
            <button
              type="button"
              onClick={() => set({ ...draft, copies: draft.copies.filter((x) => x !== c) })}
            >
              Remove copy
            </button>
          )}
        </fieldset>
      ))}
      <button
        type="button"
        onClick={() =>
          set({
            ...draft,
            copies: [...draft.copies, { id: 'copy-' + crypto.randomUUID(), date: '', location: '' }],
          })
        }
      >
        Add copy
      </button>
      <details>
        <summary>Import history ({draft.sources.length})</summary>
        <pre>{JSON.stringify(draft.sources, null, 2)}</pre>
      </details>
      <button>Save book</button>
      {others.length < records.length && (
        <button
          type="button"
          onClick={() => {
            if (confirm('Delete this edition and its copies?')) commit(others);
          }}
        >
          Delete book
        </button>
      )}
    </form>
  );
}
