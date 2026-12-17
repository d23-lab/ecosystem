export const paper = { A4: [210, 297], A5: [148, 210], A6: [105, 148], Mini: [74.25, 105] } as const;
export const fonts = ['Georgia', 'Arial', 'Times New Roman', 'Courier New'] as const;
export type Layout = {
  size: keyof typeof paper;
  font: (typeof fonts)[number];
  fontSize: number;
  margin: number;
  leading: number;
  columns: 1 | 2;
  numbering?: boolean;
  headingBreaks?: boolean;
};
export type Project = { type: 'd23-press'; schemaVersion: 1; title: string; html: string; layout: Layout };
export const defaultLayout: Layout = {
  size: 'A5',
  font: 'Georgia',
  fontSize: 11,
  margin: 15,
  leading: 1.5,
  columns: 1,
};
export const presets: Record<string, Layout> = {
  Microessay: { ...defaultLayout, margin: 17, leading: 1.6 },
  'One-sheet minizine': {
    ...defaultLayout,
    size: 'Mini',
    margin: 7,
    fontSize: 9,
    leading: 1.3,
    headingBreaks: true,
    numbering: false,
  },
  'Field notes': { ...defaultLayout, size: 'A6', margin: 10, font: 'Arial', fontSize: 10, leading: 1.3 },
};
export const sample: Project = {
  type: 'd23-press',
  schemaVersion: 1,
  title: 'Untitled publication',
  html: '<h1>An open notebook</h1><p>Import a document or start writing here. Press flows your content across as many pages as it needs.</p><h2>Make it your own</h2><p>Adjust paper, typography and margins in the inspector. Preview the result, then print or save as PDF.</p>',
  layout: defaultLayout,
};
const bounded = (x: unknown, a: number, b: number): x is number =>
  typeof x === 'number' && Number.isFinite(x) && x >= a && x <= b;
export function parseProject(text: string): Project {
  if (text.length > 30_000_000) throw Error('Project exceeds the 30 MB text limit.');
  const x = JSON.parse(text);
  const l = x?.layout;
  if (
    x?.type !== 'd23-press' ||
    x.schemaVersion !== 1 ||
    typeof x.title !== 'string' ||
    x.title.length > 200 ||
    typeof x.html !== 'string' ||
    !l ||
    typeof l.size !== 'string' ||
    [l.numbering, l.headingBreaks].some((v) => v !== undefined && typeof v !== 'boolean') ||
    !Object.hasOwn(paper, l.size) ||
    !fonts.includes(l.font) ||
    !bounded(l.fontSize, 8, 24) ||
    !bounded(l.margin, 5, 25) ||
    !bounded(l.leading, 1, 2) ||
    ![1, 2].includes(l.columns)
  )
    throw Error('Invalid or unsupported Press project.');
  return {
    type: 'd23-press',
    schemaVersion: 1,
    title: x.title,
    html: x.html,
    layout: {
      size: l.size,
      font: l.font,
      fontSize: l.fontSize,
      margin: l.margin,
      leading: l.leading,
      columns: l.columns,
      ...(l.numbering !== undefined ? { numbering: l.numbering } : {}),
      ...(l.headingBreaks !== undefined ? { headingBreaks: l.headingBreaks } : {}),
    },
  };
}
export function fontStack(font: Layout['font']) {
  return (
    '"' + font + '", ' + (font === 'Arial' ? 'sans-serif' : font === 'Courier New' ? 'monospace' : 'serif')
  );
}
export function pageCSS(l: Layout) {
  const [w, h] = paper[l.size];
  return `@page {size:${w}mm ${h}mm;margin:${l.margin}mm;${l.numbering === false ? '' : '@bottom-center{content:counter(page);font:9pt Arial;color:#555}'}} ${l.headingBreaks ? '.publication h1:not(:first-child){break-before:page}' : ''} .publication{font-family:${fontStack(l.font)};font-size:${l.fontSize}pt;line-height:${l.leading};color:#20211e;overflow-wrap:anywhere;${l.columns === 2 ? 'column-count:2;column-gap:5mm;' : ''}} .publication p{margin:0 0 .75em;orphans:3;widows:3} .publication h1,.publication h2,.publication h3{line-height:1.15;break-after:avoid;margin:1em 0 .5em} .publication figure{margin:0 0 .75em;max-width:100%;break-inside:avoid}
 .publication figcaption{font-size:.85em}
 .publication img{display:block;max-width:100%;max-height:${h - 2 * l.margin - 8}mm;object-fit:contain;height:auto;break-inside:avoid} .publication blockquote{margin:1em 0;padding-left:1em;border-left:1px solid #999} .publication pre{white-space:pre-wrap} .publication table{max-width:100%;border-collapse:collapse}`;
}
