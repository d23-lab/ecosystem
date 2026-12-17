import type { APIRoute } from 'astro';
import { publishedEntries } from '../lib/entries';
import { general, seo, url } from '../lib/sections';

const xml = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export const GET: APIRoute = async ({ site, request }) => {
  const absolute = (path: string) => xml(new URL(url(path), site ?? request.url).href);
  const entries = (await publishedEntries()).filter(entry => !entry.data.example);
  const items = entries.map(({ data, path }) => {
    const link = absolute('entry/' + path + '/');
    return `<item><title>${xml(data.title)}</title><link>${link}</link><guid>${link}</guid>
<description>${xml(data.description)}</description><pubDate>${data.date.toUTCString()}</pubDate>
${data.tags.map(tag => '<category>' + xml(tag) + '</category>').join('')}</item>`;
  });
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>${xml(general.name)}</title>
<link>${absolute('archive/')}</link><description>${xml(seo.description)}</description>
${items.join('\n')}</channel></rss>`, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
