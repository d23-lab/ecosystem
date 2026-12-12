import { getCollection } from 'astro:content';
export async function publishedEntries() {
  const entries = await getCollection('entries', ({ data }) => !data.draft);
  return entries.sort((a,b) => b.data.date.getTime() - a.data.date.getTime() || a.id.localeCompare(b.id));
}
export function formatDate(date: Date) {
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
}
