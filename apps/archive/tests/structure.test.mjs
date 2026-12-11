import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const root = new URL('../', import.meta.url);
test('required routes and collection configuration exist', () => {
  for (const p of ['src/pages/index.astro','src/pages/[section].astro','src/pages/entry/[...id].astro','src/pages/about.astro','src/pages/404.astro','src/content.config.ts']) assert.ok(existsSync(new URL(p,root)),p);
});
test('sample entries explicitly labelled', () => {
  for (const name of ['writing','workshop','experiments','archive','tools']) {
    const content = readFileSync(new URL('src/content/entries/'+name+'.md',root),'utf8');
    assert.match(content,/^example: true$/m);
    assert.ok(content.includes('section: '+name));
  }
});
