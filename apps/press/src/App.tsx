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
  const proof = useProof(snapshot);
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
          <button className="primary" disabled={reading || !proof.count} onClick={proof.print}>
            Print / PDF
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
            Paper size
            <select
              value={layoutValue.size}
              onChange={(e) => layout({ ...layoutValue, size: e.target.value as Layout['size'] })}
            >
              {Object.keys(paper).map((x) => (
                <option key={x}>{x}</option>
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
          <button onClick={() => layout({ ...defaultLayout })}>Reset layout</button>
          <p>Print at actual size with browser headers and footers disabled.</p>
        </aside>
        <section className="preview">
          <h2>03 / Page proof</h2>
          <div className="proof-actions">
            <label>
              <input type="checkbox" checked={!proof.manual} onChange={proof.toggle} /> Auto preview
            </label>
            {(proof.manual || proof.error) && <button onClick={proof.refresh}>Update preview</button>}
          </div>
          <p role="status">
            {proof.status} · {layoutValue.size} · {proof.count} {proof.count === 1 ? 'page' : 'pages'}
          </p>
          <iframe title="Paginated publication preview" ref={proof.frame} />
        </section>
      </main>
    </>
  );
}
