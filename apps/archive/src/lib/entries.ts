import { getCollection } from 'astro:content';
import { ids, url } from './sections';
import { readFileSync } from 'node:fs';
import { relations } from './relations';

export async function publishedEntries() {
  const entries = await getCollection('entries', ({ data }) => !data.draft);
  return entries.map(entry => {
    const [folder, slug] = entry.id.split('/');
    const section = ids.find(id => id === folder);
    if (!section || !slug) throw new Error('Invalid publication path: '+entry.id);
    // Keep the five original single-segment URLs.
    const path = section === slug ? slug : entry.id;
    return { ...entry, path, data: { ...entry.data, section } };
  }).sort((a,b) => b.data.date.getTime() - a.data.date.getTime() || a.id.localeCompare(b.id));
}
export function formatDate(date: Date) {
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
}

export async function publicationLinks() {
  const entries = await publishedEntries();
  const books = JSON.parse(readFileSync('../library/data/catalogue.json', 'utf8')).entries;
  return { entries, ...relations(entries, books, url()) };
}
