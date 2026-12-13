import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
const root = new URL('../', import.meta.url);
test('required routes and collection configuration exist', () => {
  for (const p of ['src/pages/index.astro','src/pages/[section].astro','src/pages/entry/[...id].astro','src/pages/about.astro','src/pages/404.astro','src/content.config.ts']) assert.ok(existsSync(new URL(p,root)),p);
});
