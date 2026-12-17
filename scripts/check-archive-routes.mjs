import { readFileSync, statSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const root = 'apps/archive/dist';
const site = 'https://d23-lab.es';
const routes = ['', 'writing/', 'workshop/', 'experiments/', 'archive/', 'tools/', 'about/', 'design/', 'press/', 'library/', 'librarian/'];
for (const route of routes) assert.ok(existsSync(join(root,route,'index.html')),route);
assert.ok(existsSync(join(root,'404.html')));
const manager = join(root, 'librarian');
for (const name of readdirSync(manager, {recursive:true})) {
  assert.match(name, /^(index\.html|assets|assets\/[\w.-]+\.(js|css|woff2))$/, 'Unexpected Librarian asset: '+name);
  if(name.endsWith('.js')) assert.doesNotMatch(readFileSync(join(manager,name),'utf8'), /book-0001|Synthetic example|Workbook example|PRIVATE\.csv|BEGIN PRIVATE KEY|github_pat_|ghp_[A-Za-z0-9]{36}/);
}
assert.match(readFileSync(join(manager,'index.html'),'utf8'), /connect-src (?:'|&#39;)none(?:'|&#39;)/);
assert.ok(readdirSync(join(root,'library/assets')).some(name=>/^catalogue-.*\.json$/.test(name)));
assert.match(readFileSync(join(root, 'favicon.svg'), 'utf8'), /<svg\b/);
assert.ok(!existsSync(join(root, 'design/review-02')));
assert.ok(readdirSync(join(root, 'press/assets')).some(name => /^paged\.polyfill-.*\.js$/.test(name)));

const catalogue = readdirSync(join(root,'library/assets')).find(name => /^catalogue-.*\.json$/.test(name));
const editions = new Set(JSON.parse(readFileSync(join(root,'library/assets',catalogue),'utf8')).entries.map(b => b.id));

function verify(source, href) {
  const url = new URL(href, new URL('/' + source, site));
  if (url.hostname !== new URL(site).hostname) return;
  if (url.pathname === '/library/' && url.searchParams.has('book')) {
    assert.ok(editions.has(url.searchParams.get('book')), href);
  }
  const message = source + ': ' + href;
  assert.equal(url.origin, site, message);
  const path = decodeURIComponent(url.pathname);
  assert.doesNotMatch(path, /^\/ecosystem(?:\/|$)|(?:^|\/)\.\.(?:\/|$)/, message);
  let file = join(root, path);
  if (statSync(file).isDirectory()) file = join(file, 'index.html');
  assert.ok(statSync(file).isFile() && statSync(file).size, message);
  if (url.hash && file.endsWith('.html')) {
    const id = decodeURIComponent(url.hash.slice(1));
    assert.ok(readFileSync(file, 'utf8').includes('id="' + id + '"'), message);
  }
}

for (const source of readdirSync(root, {recursive: true})) {
  if (!/\.(html|css)$/.test(source)) continue;
  const content = readFileSync(join(root, source), 'utf8');
  if (source.endsWith('.css')) {
    for (const [, href] of content.matchAll(/url\(["']?([^"')]+)["']?\)/g)) verify(source, href);
    continue;
  }
  const language = content.match(/<html\s+lang="([^"]+)"/)?.[1];
  assert.ok(language && Intl.getCanonicalLocales(language).length, source);
  if (!source.startsWith('entry/')) assert.equal(language, 'en', source);
  assert.match(content, /<title>[^<]+<\/title>/, source);
  assert.match(content, /<meta name="description" content="[^"]+"/, source);
  assert.match(content, /<meta name="viewport"/, source);
  assert.match(content, /<link rel="icon"/, source);
  for (const [, , href] of content.matchAll(/\s(?:href|src)=(["'])(.*?)\1/g)) verify(source, href);
}
console.log('Pages routes, metadata, HTML links and CSS assets verified.');

const feed = readFileSync(join(root, 'rss.xml'), 'utf8');
assert.match(feed, /<rss version="2.0"><channel>/);
for (const [, target] of feed.matchAll(/<link>([^<]+)<\/link>/g)) {
  assert.equal(new URL(target).origin, site);
  verify('rss.xml', target);
}
const mentions = JSON.parse(readFileSync(join(root,'mentions.json'),'utf8'));
for (const [id, links] of Object.entries(mentions)) {
  assert.ok(editions.has(id),id);
  for (const link of links) verify('library/index.html',link.href);
}
assert.match(readFileSync(join(root,'library/index.html'),'utf8'), /id="mentions"/);
console.log('RSS links and Library references verified.');
