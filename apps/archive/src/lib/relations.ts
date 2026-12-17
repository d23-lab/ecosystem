interface Entry {
  id: string;
  path: string;
  data: { title: string; related?: string[] | null };
}
interface Link { title: string; href: string }

// A reference is declared once. Both ends receive an ordinary link.
export function relations(entries: Entry[], books: { id: string; title: string }[], base = '/') {
  const targets = new Map<string, Link>();
  const edges = new Map<string, Set<string>>();
  function add(id: string, title: string, href: string) {
    if (targets.has(id)) throw Error('Duplicate public ID: ' + id);
    targets.set(id, { title, href });
    edges.set(id, new Set());
  }
  for (const entry of entries) add(entry.id, entry.data.title, base + 'entry/' + entry.path + '/');
  for (const book of books) add('book:' + book.id, book.title, base + 'library/?book=' + encodeURIComponent(book.id));
  for (const { id, data } of entries) {
    for (const ref of data.related ?? []) {
      if (id === ref || !targets.has(ref)) throw Error('Invalid public reference in ' + id + ': ' + ref);
      edges.get(id)!.add(ref);
      edges.get(ref)!.add(id);
    }
  }
  const links = (id: string) => Array.from(edges.get(id)!, key => targets.get(key)!);
  const mentions = Object.fromEntries(books.filter(b => edges.get('book:' + b.id)!.size)
    .map(b => [b.id, links('book:' + b.id)]));
  return { links, mentions };
}
