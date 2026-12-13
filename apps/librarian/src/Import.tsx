import readXlsx from 'read-excel-file';
import { useState, useRef } from 'react';
import {
  mapping,
  columns,
  table,
  csv,
  json,
  preview,
  apply,
  type Table,
  type Field,
  type Change,
} from '@d23/library-core/exchange';
import { backup, type RecordData } from '@d23/library-core/private';
type Props = { records: RecordData[]; commit: (r: RecordData[]) => void };
export function Import({ records, commit }: Props) {
  const [data, setData] = useState<Table>(),
    [map, setMap] = useState<ReturnType<typeof mapping>>({});
  const [changes, setChanges] = useState<Change[]>(),
    [errors, setErrors] = useState<string[]>([]),
    [restore, setRestore] = useState<RecordData[]>();
  const [ignoreZeros, setIgnoreZeros] = useState(false);
  const reading = useRef(false);
  const [loading, setLoading] = useState(false);
  async function read(file: File) {
    if (reading.current) return;
    reading.current = true;
    setLoading(true);
    setIgnoreZeros(false);
    setData(undefined);
    setChanges(undefined);
    setRestore(undefined);
    setErrors([]);
    try {
      let t: Table;
      if (/\.json$/i.test(file.name)) {
        const parsed = JSON.parse(await file.text());
        if (parsed.type === 'd23-librarian') {
          setRestore(backup.parse(parsed).records);
          return;
        }
        t = json(file.name, parsed);
      } else if (/\.xlsx$/i.test(file.name)) {
        t = table(file.name, await readXlsx(file));
      } else if (/\.csv$/i.test(file.name)) t = csv(file.name, await file.text());
      else throw Error();
      setData(t);
      setMap(mapping(t));
    } catch {
      setErrors(['Cannot read this file. Check headings, format, schema version and unique IDs.']);
    } finally {
      reading.current = false;
      setLoading(false);
    }
  }
  function run(fn: () => void) {
    try {
      fn();
    } catch (e) {
      setErrors([String(e)]);
    }
  }
  return (
    <section>
      <h2>Import or restore</h2>
      <p>
        Files stay in this browser. Use the first sheet of an Excel workbook, a CSV, a public catalogue or a
        private backup.
      </p>
      <label>
        Choose a file
        <input
          type="file"
          disabled={loading}
          accept=".xlsx,.csv,.json"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void read(file);
            e.target.value = '';
          }}
        />
      </label>
      {restore && (
        <>
          <p>
            Restore {restore.length} editions and all private data? This replaces the entire local collection.
            Export a backup first.
          </p>
          <button
            onClick={() => {
              if (confirm('Replace the local collection with this backup?')) commit(restore);
            }}
          >
            Restore backup
          </button>
        </>
      )}
      {data && (
        <>
          <h3>
            {data.file} · {data.rows.length} {data.rows.length === 1 ? 'row' : 'rows'}
          </h3>
          {!data.books && data.rows.some((row) => row.includes('0')) && (
            <label>
              <input
                type="checkbox"
                checked={ignoreZeros}
                onChange={(e) => {
                  setIgnoreZeros(e.target.checked);
                  setChanges(undefined);
                }}
              />
              Treat 0 as missing metadata (except IDs and quantities). Rows without titles will be skipped.
            </label>
          )}
          {!data.books && (
            <div className="fields">
              {(Object.keys(columns) as Field[]).map((k) => (
                <label key={k}>
                  {columns[k]}
                  <select
                    value={map[k] ?? ''}
                    onChange={(e) => {
                      const next = { ...map };
                      if (e.target.value === '') delete next[k];
                      else next[k] = Number(e.target.value);
                      setMap(next);
                      setChanges(undefined);
                    }}
                  >
                    <option value="">Ignore</option>
                    {data.headers.map((h, i) => (
                      <option key={i} value={i}>
                        {h || 'Column ' + (i + 1)}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          )}
          <p>
            Only map public bibliographic values to Title, Authors, ISBN, Publisher, Published, Language and
            ID. Notes, dates, locations and quantities stay private.
          </p>
          <button
            onClick={() =>
              run(() => {
                const result = preview(records, data, map, ignoreZeros);
                setErrors(result.errors);
                setChanges(result.changes);
              })
            }
          >
            Preview changes
          </button>
        </>
      )}
      <div role="alert">
        {errors.map((e, i) => (
          <p key={i}>{e}</p>
        ))}
      </div>
      {changes && (
        <>
          <h3 role="status">
            {['New', 'Modified', 'Duplicate', 'Unchanged']
              .map((k) => k + ' ' + changes.filter((c) => c.kind === k).length)
              .join(' · ')}
          </h3>
          <p>Check possible duplicates individually. Skipped rows do not change the collection.</p>
          {changes.map(({ item, decision, kind, matches, warnings }, i) => (
            <details key={i} open={kind === 'Duplicate' || kind === 'Modified'}>
              <summary>
                {kind} · {item.edition.title} · {warnings.length} warnings
              </summary>
              <p>{warnings.join(' · ')}</p>
              {kind === 'Duplicate' && <p>Possible match · {matches.join(', ')}</p>}
              {data?.books && (
                <p>Public fields · {Object.values(item.edition).filter(Boolean).join(' / ')}</p>
              )}
              <p>
                Incoming ·{' '}
                {Object.entries(item.sources[0].values)
                  .map(([k, v]) => k + ' — ' + v)
                  .join(' / ')}
              </p>
              {records
                .filter((r) => matches.includes(r.edition.id))
                .map((r) => (
                  <p key={r.edition.id}>
                    Existing · {r.edition.id} · {Object.values(r.edition).filter(Boolean).join(' / ')} ·{' '}
                    {r.copies.length} copies · {r.notes} {r.pages}{' '}
                    {r.copies.map((c) => c.location + ' ' + c.date).join(' / ')}
                  </p>
                ))}
              <label>
                Decision for {item.edition.title}
                <select
                  value={decision}
                  onChange={(e) =>
                    setChanges(changes.map((c, j) => (i === j ? { ...c, decision: e.target.value } : c)))
                  }
                >
                  <option value="skip">Skip</option>
                  <option value="new">Keep separately</option>
                  {records
                    .filter((r) => matches.includes(r.edition.id))
                    .map((r) => (
                      <option key={r.edition.id} value={'update:' + r.edition.id}>
                        Update {r.edition.id}
                      </option>
                    ))}
                </select>
              </label>
            </details>
          ))}
          <button
            disabled={!changes.some((c) => c.decision !== 'skip')}
            onClick={() => run(() => commit(apply(records, changes)))}
          >
            Apply selected changes
          </button>
        </>
      )}
    </section>
  );
}
