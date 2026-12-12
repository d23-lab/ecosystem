import { test, expect } from '@playwright/test';
import { createRequire } from 'node:module';
import { resolve, dirname } from 'node:path';

test('installed Paged.js paginates a standalone manuscript', async ({page}) => {
  const entry = createRequire(import.meta.url).resolve('pagedjs');
  await page.setContent('<!doctype html><main></main>');
  await page.addScriptTag({content:'window.PagedConfig = {auto:false}'});
  await page.addScriptTag({path:resolve(dirname(entry),'../dist/paged.polyfill.js')});
  const paragraphs = Array.from({length:100}, (_,i) => i + ' A line of text.');
  await page.evaluate(async lines => {
    const source = document.createElement('template');
    source.innerHTML = '<article>' + lines.map(line => '<p>'+line+'</p>').join('') + '</article>';
    await window.PagedPolyfill.preview(source.content, [
      {'https://example.invalid/layout.css':'@page {size:148mm 210mm;margin:15mm}'}
    ], document.querySelector('main'));
  }, paragraphs);
  expect(await page.locator('.pagedjs_page').count()).toBeGreaterThan(2);
  expect(await page.locator('article p').allTextContents()).toEqual(paragraphs);
});
