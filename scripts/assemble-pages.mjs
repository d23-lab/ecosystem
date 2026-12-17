import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const root = 'apps/archive/dist';
// Share the approved artwork without changing standalone builds or Librarian's data-only image policy.
const icon = readFileSync(root + '/favicon.svg').toString('base64');
for (const app of ['press', 'library', 'librarian']) {
  const target = root + '/' + app;
  cpSync('apps/' + app + '/dist', target, { recursive: true, force: false, errorOnExist: true });
  const file = target + '/index.html';
  let html = readFileSync(file, 'utf8');
  if (app === 'library') {
    // Only the combined site has Archive routes. Keep standalone Library independent.
    const mentions = readFileSync(root + '/mentions.json', 'utf8').replaceAll('<', '\\u003c');
    html = html.replace('</head>', () => '<script type="application/json" id="mentions">' + mentions + '</script></head>');
  }
  assert.match(html, /<\/head>/);
  writeFileSync(file, html.replace('</head>', `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,${icon}"></head>`));
}
