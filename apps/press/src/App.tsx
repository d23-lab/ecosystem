import { useRef, useState } from 'react';
import { useEditor, EditorContent, type Editor } from '@tiptap/react';
import { EditorState } from '@tiptap/pm/state';
import StarterKit from '@tiptap/starter-kit';
import { PublicationImage, ImageControls } from './PublicationImage';
import Link from '@tiptap/extension-link';
import mark from '@d23/design-system/wordmark-negative.svg';
import {
  defaultLayout,
  fontStack,
  fonts,
  paper,
  presets,
  parseProject,
  sample,
  type Layout,
  type Project,
} from './model';
import { clean, importDocument, readImage, MAX_FILE } from './imports';
import { encode, MAX_PROJECT, type FileState, type Session } from './recovery';
import { useProof } from './useProof';
import { useRecovery } from './useRecovery';

export default function App({ session }: { session: Session }) {
  const [initial] = useState(() =>
    session.project ? { ...session.project, html: clean(session.project.html) } : sample,
  );
  const [title, setTitle] = useState(initial.title);
  const [layoutValue, setLayout] = useState(initial.layout);
  const [notice, setNotice] = useState('');
  const [reading, setReading] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const file = useRef<HTMLInputElement>(null);
  const json = useRef<HTMLInputElement>(null);
  const image = useRef<HTMLInputElement>(null);
  const version = useRef(0);
  const active = useRef<Editor | null>(null);
  const meta = useRef({ title, layout: layoutValue });
  // Only materialise HTML when a consumer needs it. Tiptap owns the live document.
  const cached = useRef<string | undefined>(undefined);
  function snapshot(): Project {
    if (!active.current) throw Error('Editor unavailable');
    cached.current ??= active.current.getHTML();
    return { type: 'd23-press', schemaVersion: 1, ...meta.current, html: cached.current };
  }
  const proof = useProof(snapshot, layoutValue.size);
  const recovery = useRecovery(session, snapshot);
  function change(hasFile: FileState = null) {
    version.current++;
    recovery.changed(hasFile);
  }
  const editor = useEditor({
    extensions: [StarterKit, PublicationImage, Link.configure({ openOnClick: false })],
    content: initial.html,
    editorProps: {
      attributes: { 'aria-label': 'Publication content', role: 'textbox', 'aria-multiline': 'true' },
      transformPastedHTML: clean,
    },
    onUpdate: () => {
      cached.current = undefined;
      proof.invalidate();
      change();
    },
  });
  active.current = editor;
  function layout(next: Layout) {
    meta.current.layout = next;
    setLayout(next);
    proof.invalidate();
    change();
  }
  function replace(p: Project, hasFile = false) {
    if (!editor) return;
    encode(p);
    proof.setProduction(false);
    editor.commands.setContent(p.html, false);
    // Start a new undo history so undo cannot restore another publication.
    const { doc, plugins } = editor.state;
    editor.view.updateState(EditorState.create({ doc, plugins }));
    cached.current = undefined;
    meta.current = { title: p.title, layout: p.layout };
    setTitle(p.title);
    setLayout(p.layout);
    setWarnings([]);
    setNotice('');
    proof.invalidate();
    change(hasFile ? 'opened' : null);
    editor.commands.focus('start');
  }
  function confirmReplace() {
    return window.confirm(
      'Replace the manuscript and local recovery copy? Export a project file first to keep the current work.',
    );
  }
  async function load(f: File, kind: 'document' | 'project' | 'image') {
    if (!editor || reading) return;
    const start = version.current;
    try {
      if (kind !== 'image' && !confirmReplace()) return;
      setReading(true);
      setNotice('');
      if (kind === 'image') {
        const src = await readImage(f);
        if (start !== version.current) throw Error('The manuscript changed. Insert the image again.');
        if (snapshot().html.length + src.length > MAX_PROJECT)
          throw Error('Image would exceed the 30 MB project limit.');
        editor.chain().focus().setImage({ src, alt: f.name }).run();
      } else {
        if (f.size > (kind === 'project' ? MAX_PROJECT : MAX_FILE))
          throw Error(kind === 'project' ? 'Project exceeds 30 MB.' : 'Document exceeds 20 MB.');
        if (kind === 'project') {
          const p = parseProject(await f.text());
          if (start !== version.current) throw Error('Edits kept. Open the file again to replace them.');
          replace({ ...p, html: clean(p.html) }, true);
        } else {
          const imported = await importDocument(f);
          if (start !== version.current) throw Error('Edits kept. Import the file again to replace them.');
          replace({
            ...sample,
            layout: meta.current.layout,
            title: imported.title.slice(0, 200),
            html: imported.html,
          });
          setWarnings(imported.warnings);
        }
      }
    } catch (e) {
      setNotice(String(e));
    } finally {
      setReading(false);
    }
  }
  function save() {
    try {
      const project = snapshot();
      const encoded = encode(project);
      const data = new Blob([encoded], { type: 'application/json' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(data);
      link.download = (project.title.replace(/[^a-z0-9_-]+/gi, '-') || 'publication') + '.press.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      setNotice('');
      recovery.changed('requested');
      void recovery.flush(encoded);
    } catch (error) {
      setNotice(String(error));
    }
  }
  const button = (label: string, action: () => void, active?: boolean) => (
    <button type="button" aria-pressed={active} onClick={action}>
      {label}
    </button>
  );
  return (
    <>
      <a className="skip" href="#manuscript">
        Skip to manuscript
      </a>
      <header className="top" data-d23-theme="dark">
        <a href="../" className="brand" aria-label="D23 Lab, home">
          <img src={mark} width="88" alt="D23 Lab" />
        </a>
        <h1>Press</h1>
        <label className="title">
          Publication title
          <input
            maxLength={200}
            value={title}
            onChange={(e) => {
              meta.current.title = e.target.value;
              setTitle(e.target.value);
              change();
            }}
          />
        </label>
        <div className="actions">
          <button
            disabled={reading}
            onClick={() => {
              if (confirmReplace()) replace({ ...sample, html: '<p></p>' });
            }}
          >
            New project
          </button>
          <button disabled={reading} onClick={() => file.current?.click()}>
            Import document
          </button>
          <button disabled={reading} onClick={() => json.current?.click()}>
            Open project
          </button>
          <button disabled={reading} onClick={save}>
            Save project
          </button>
          <button className="primary" disabled={reading || !proof.printable} onClick={proof.print}>
            {proof.production ? 'Print imposed sheets' : 'Print / PDF'}
          </button>
        </div>
      </header>
      <input
        hidden
        ref={file}
        type="file"
        accept=".docx,.md,.markdown,.txt"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void load(f, 'document');
          e.target.value = '';
        }}
      />
      <input
        hidden
        ref={json}
        type="file"
        accept=".json"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void load(f, 'project');
          e.target.value = '';
        }}
      />
      <input
        hidden
        ref={image}
        type="file"
        accept="image/png,image/jpeg,image/gif,image/webp"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void load(f, 'image');
          e.target.value = '';
        }}
      />

      <div className="sub">
        <div aria-live="polite">
          <strong role={recovery.error ? 'alert' : undefined}>{recovery.message}</strong>
          {recovery.exported !== undefined && (
            <span>
              {' '}
              ·{' '}
              {recovery.exported === 'opened'
                ? 'Opened from file'
                : recovery.exported === 'requested'
                  ? 'File export requested — check downloads'
                  : 'Changes not exported'}
            </span>
          )}
          {recovery.error && session.write && (
            <button onClick={() => void recovery.flush()}>Retry local save</button>
          )}
        </div>
        <details>
          <summary>About local recovery</summary>
          <p>
            Press keeps one recovery copy in this browser profile. New projects and imports replace it.
            Clearing site data, private browsing or storage limits can remove it. Use one tab. Download a
            .press.json backup and check your downloads.
          </p>
        </details>
      </div>
      {reading && <p aria-live="polite">Reading file…</p>}
      {notice && <p role="alert">{notice}</p>}
      {warnings.length > 0 && (
        <details className="warnings" aria-live="polite" open>
          <summary>Import notes ({warnings.length})</summary>
          <ul>
            {warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </details>
      )}
      <main className="workspace">
        <section className="editor" id="manuscript" tabIndex={-1}>
          <h2>01 / Manuscript</h2>
          <div className="toolbar" role="group" aria-label="Text formatting">
            {button('Undo', () => editor?.chain().focus().undo().run())}
            {button('Redo', () => editor?.chain().focus().redo().run())}
            {button(
              'Paragraph',
              () => editor?.chain().focus().setParagraph().run(),
              editor?.isActive('paragraph'),
            )}
            {button(
              'Heading 1',
              () => editor?.chain().focus().toggleHeading({ level: 1 }).run(),
              editor?.isActive('heading', { level: 1 }),
            )}
            {button(
              'Heading 2',
              () => editor?.chain().focus().toggleHeading({ level: 2 }).run(),
              editor?.isActive('heading', { level: 2 }),
            )}
            {button('Bold', () => editor?.chain().focus().toggleBold().run(), editor?.isActive('bold'))}
            {button('Italic', () => editor?.chain().focus().toggleItalic().run(), editor?.isActive('italic'))}
            {button(
              'List',
              () => editor?.chain().focus().toggleBulletList().run(),
              editor?.isActive('bulletList'),
            )}
            {button(
              'Quote',
              () => editor?.chain().focus().toggleBlockquote().run(),
              editor?.isActive('blockquote'),
            )}
            <button onClick={() => image.current?.click()}>+ Image</button>
          </div>
          {editor && <ImageControls editor={editor} />}
          <EditorContent
            editor={editor}
            style={{
              fontFamily: fontStack(layoutValue.font),
              fontSize: layoutValue.fontSize + 'pt',
              lineHeight: layoutValue.leading,
            }}
          />
        </section>
        <aside className="inspector">
          <h2>02 / Layout</h2>
          <label>
            Editorial preset
            <select
              value=""
              disabled={reading}
              onChange={(event) => {
                const name = event.target.value;
                if (
                  name &&
                  window.confirm(
                    'Apply ' + name + ' settings? This replaces the layout and keeps your manuscript.',
                  )
                ) {
                  proof.setProduction(false);
                  layout({ ...presets[name] });
                }
              }}
            >
              <option value="">Apply preset…</option>
              {Object.keys(presets).map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label>
            Paper size
            <select
              value={layoutValue.size}
              onChange={(e) => layout({ ...layoutValue, size: e.target.value as Layout['size'] })}
            >
              {Object.keys(paper).map((x) => (
                <option key={x} value={x}>
                  {x === 'Mini' ? 'Mini · ⅛ A4' : x}
                </option>
              ))}
            </select>
          </label>
          <p className="dimension">{paper[layoutValue.size].join(' × ')} mm</p>
          <label>
            Typeface
            <select
              value={layoutValue.font}
              onChange={(e) => layout({ ...layoutValue, font: e.target.value as Layout['font'] })}
            >
              {fonts.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Font size · {layoutValue.fontSize} pt
            <input
              type="range"
              min="8"
              max="24"
              value={layoutValue.fontSize}
              onChange={(e) => layout({ ...layoutValue, fontSize: +e.target.value })}
            />
          </label>
          <label>
            Margins · {layoutValue.margin} mm
            <input
              type="range"
              min="5"
              max="25"
              value={layoutValue.margin}
              onChange={(e) => layout({ ...layoutValue, margin: +e.target.value })}
            />
          </label>
          <label>
            Line spacing · {layoutValue.leading.toFixed(1)}
            <input
              type="range"
              min="1"
              max="2"
              step=".1"
              value={layoutValue.leading}
              onChange={(e) => layout({ ...layoutValue, leading: +e.target.value })}
            />
          </label>
          <label>
            Columns
            <select
              value={layoutValue.columns}
              onChange={(e) => layout({ ...layoutValue, columns: +e.target.value as 1 | 2 })}
            >
              <option value="1">One</option>
              <option value="2">Two (experimental)</option>
            </select>
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={layoutValue.numbering !== false}
              onChange={(e) => layout({ ...layoutValue, numbering: e.target.checked })}
            />{' '}
            Page numbers
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={!!layoutValue.headingBreaks}
              onChange={(e) => layout({ ...layoutValue, headingBreaks: e.target.checked })}
            />{' '}
            New page at H1
          </label>
          <button onClick={() => layout({ ...defaultLayout })}>Reset layout</button>
          <p>Print at actual size with browser headers and footers disabled.</p>
        </aside>
        <section className="preview">
          <h2>03 / Page proof</h2>
          <div className="proof-actions">
            <label>
              Output
              <select
                value={proof.production ? 'production' : 'reading'}
                onChange={(e) => proof.setProduction(e.target.value === 'production')}
              >
                <option value="reading">Reading order</option>
                <option value="production">
                  {layoutValue.size === 'Mini' ? 'Imposed · one sheet' : 'Imposed · booklet'}
                </option>
              </select>
            </label>
            <label>
              <input type="checkbox" checked={!proof.manual} onChange={proof.toggle} /> Auto preview
            </label>
            {(proof.manual || proof.error) && <button onClick={proof.refresh}>Update preview</button>}
          </div>
          <p role="status">
            {proof.overflow ? 'Reading order only' : proof.status} · {layoutValue.size} · {proof.count}{' '}
            {proof.count === 1 ? 'page' : 'pages'}
          </p>
          {proof.overflow && (
            <p role="alert">
              One A4 sheet holds eight pages. Shorten the manuscript or change size. No pages have been
              discarded.
            </p>
          )}
          {proof.plan && (
            <div className="production">
              <p>
                {proof.plan.stock.name} · {proof.plan.stock.width} × {proof.plan.stock.height} mm · Landscape
                · 100% · {proof.plan.mini ? 'Single-sided' : 'Duplex, flip on short edge'}
              </p>
              <p>
                {proof.plan.blanks} blank {proof.plan.blanks === 1 ? 'page' : 'pages'} added at the end for
                printing only.
              </p>
              {!proof.plan.mini && (
                <details>
                  <summary>Sheet order and fold</summary>
                  <p>Stack in sheet order with the first front outside. Fold at the centre.</p>
                  {proof.plan.sides.map((side) => (
                    <p key={side.sheet + side.face}>
                      Sheet {side.sheet} · {side.face} ·{' '}
                      {side.panels.map((p) => p.page ?? 'Blank').join(' | ')}
                    </p>
                  ))}
                </details>
              )}
            </div>
          )}
          {layoutValue.size === 'Mini' && (
            <details className="production">
              <summary>Fold and cut guide</summary>
              <svg
                viewBox="0 0 300 212"
                role="img"
                aria-label="Top row upside down 5, 4, 3, 2. Bottom row upright 6, 7, 8, 1. Cut horizontally between the first and third vertical folds."
              >
                <g fill="none" stroke="currentColor">
                  <rect x="2" y="2" width="296" height="208" />
                  <path strokeDasharray="4 4" d="M76 2V210 M150 2V210 M224 2V210 M2 106H298" />
                  <path strokeWidth="3" d="M76 106H224" />
                </g>
                {[5, 4, 3, 2, 6, 7, 8, 1].map((n, i) => {
                  const x = 39 + (i % 4) * 74,
                    y = i < 4 ? 54 : 158;
                  return (
                    <text
                      key={n}
                      x={x}
                      y={y}
                      textAnchor="middle"
                      fill="currentColor"
                      transform={i < 4 ? 'rotate(180 ' + x + ' ' + y + ')' : undefined}
                    >
                      {n} ↑
                    </text>
                  );
                })}
              </svg>
              <p>
                Crease the dashed lines. Unfold and cut only the solid centre line. Fold lengthwise, ink out.
                Push the ends together to open the slit into a diamond. Collapse and wrap page 1 around the
                front.
              </p>
            </details>
          )}
          <iframe title="Paginated publication preview" ref={proof.frame} />
        </section>
      </main>
    </>
  );
}
