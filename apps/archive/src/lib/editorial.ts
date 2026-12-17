export function normalise(value: string) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

// Use rendered prose, never the front matter or Markdown link destinations.
export function proseText(html: string) {
  return html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function readingMinutes(text: string, language: string) {
  const segments = new Intl.Segmenter(language, { granularity: 'word' }).segment(text);
  let words = 0;
  for (const segment of segments) if (segment.isWordLike) words++;
  return Math.max(1, Math.ceil(words / 200));
}

export interface IndexItem {
  section: string;
  tags: string[];
  year: string;
  text: string;
}

export function archiveFilter(params: URLSearchParams) {
  const words = normalise(params.get('q') ?? '').split(/\s+/);
  const section = params.get('section'), tag = params.get('tag'), year = params.get('year');
  return (item: IndexItem) => (!section || item.section === section)
    && (!tag || item.tags.includes(tag))
    && (!year || item.year === year)
    && words.every(word => item.text.includes(word));
}
