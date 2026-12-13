import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const root = 'apps/archive/dist';
const base = '/';
const routes = ['', 'writing/', 'workshop/', 'experiments/', 'archive/', 'tools/', 'about/', 'design/', 'press/', 'library/'];
for (const route of routes) assert.ok(existsSync(join(root,route,'index.html')),route);
assert.ok(existsSync(join(root,'404.html')));
assert.ok(!existsSync(join(root,'librarian')));
assert.ok(readdirSync(join(root,'library/assets')).some(name=>/^catalogue-.*\.json$/.test(name)));
function walk(dir) {
  for (const entry of readdirSync(dir,{withFileTypes:true})) {
    const path = join(dir,entry.name);
    if (entry.isDirectory()) walk(path);
    else if (path.endsWith('.html')) {
      const html = readFileSync(path,'utf8');
      assert.match(html, /<html\s+lang="en"/, path + ': document language');
      for (const [,href] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
        if (href.startsWith('//')) continue;
        assert.ok(href.startsWith(base) && !/^\/ecosystem(?:\/|$)/.test(href),path+': '+href);
        const relative = decodeURIComponent(href.slice(base.length).split(/[?#]/)[0]);
        assert.ok(existsSync(join(root,relative.endsWith('/') || !relative ? relative+'index.html' : relative)),path+': '+href);
      }
    }
  }
}
walk(root);
console.log('Pages routes and absolute internal links verified.');
