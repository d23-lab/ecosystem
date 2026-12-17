import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const file = '../../examples/press/fold-test.press.json';
const proof = (page: Page) => page.frameLocator('iframe');
const ready = async (page: Page) =>
  expect(page.getByRole('status')).toContainText('Preview ready', { timeout: 15000 });
const imposed = (page: Page) => page.getByLabel('Output').selectOption('production');

test.beforeEach(async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await ready(page);
});

// Playwright prints a top-level document. Copy the completed iframe with its
// generated CSSOM into a blank tab and use Chromium's own print engine.
async function pdf(page: Page, name: string, expected: number, width: number, height: number) {
  const html = await proof(page)
    .locator('html')
    .evaluate((el) => {
      const clone = el.cloneNode(true) as HTMLElement;
      clone.querySelectorAll('script,style').forEach((node) => node.remove());
      for (const sheet of el.ownerDocument.styleSheets) {
        const style = document.createElement('style');
        style.textContent = Array.from(sheet.cssRules, (r) => r.cssText).join('\n');
        clone.querySelector('head')!.append(style);
      }
      return '<!doctype html>' + clone.outerHTML;
    });
  const print = await page.context().newPage();
  await print.setContent(html);
  const bytes = await print.pdf({ path: test.info().outputPath(name + '.pdf'), preferCSSPageSize: true });
  await print.close();
  const raw = bytes.toString('latin1');
  expect(raw.match(/\/Type\s*\/Page\b/g)?.length).toBe(expected);
  const media = raw.match(/\/MediaBox\s*\[0 0 ([\d.]+) ([\d.]+)/)!;
  for (const [i, mm] of [width, height].entries())
    expect(Math.abs((+media[i + 1] * 25.4) / 72 - mm)).toBeLessThan(0.6);
}

test('reads eight labelled pages, folds one A4 sheet and restores reading order', async ({ page }, info) => {
  await page.locator('input[accept=".json"]').setInputFiles(file);
  await expect(page.getByRole('status')).toContainText('8 pages', { timeout: 10000 });
  const pages = proof(page).locator('.pagedjs_page');
  await expect(pages).toHaveCount(8);
  await pdf(page, 'reading', 8, 74.25, 105);
  await imposed(page);
  await expect(proof(page).locator('.press-side')).toHaveCount(1);
  await expect(pages.locator('h1')).toHaveText([5, 4, 3, 2, 6, 7, 8, 1].map((n) => 'PAGE 0' + n));
  await expect(proof(page).locator('.panel').first()).toHaveCSS('transform', /matrix\(-1/);
  await page.getByText('Fold and cut guide').click();
  await page.screenshot({ path: info.outputPath('minizine.png'), fullPage: true });
  await pdf(page, 'minizine', 1, 297, 210);
  await page.getByLabel('Output').selectOption('reading');
  await expect(pages.locator('h1')).toHaveText(Array.from({ length: 8 }, (_, i) => 'PAGE 0' + (i + 1)));
});
test('booklet pairs, print geometry, numbering and blank padding', async ({ page }, info) => {
  await page.locator('input[accept=".json"]').setInputFiles(file);
  await page.getByLabel('Paper size').selectOption('A5');
  await page.getByLabel('Page numbers').check();
  await ready(page);
  await imposed(page);
  const sides = proof(page).locator('.press-side');
  await expect(sides).toHaveCount(4);
  await expect(sides.locator('h1')).toHaveText([8, 1, 2, 7, 6, 3, 4, 5].map((n) => 'PAGE 0' + n));
  await page.screenshot({ path: info.outputPath('booklet.png'), fullPage: true });
  await pdf(page, 'booklet', 4, 297, 210);
  for (const [size, width, height] of [
    ['A6', 210, 148],
    ['A4', 420, 297],
  ] as const) {
    await page.getByLabel('Paper size').selectOption(size);
    await ready(page);
    await expect(sides).toHaveCount(4);
    await pdf(page, size + '-booklet', 4, width, height);
  }
  await page.getByRole('button', { name: 'New project' }).click();
  await ready(page);
  await imposed(page);
  await expect(proof(page).locator('.panel:empty')).toHaveCount(3);
  await expect(sides).toHaveCount(2);
  await pdf(page, 'padded', 2, 297, 210);
});
test('blocks overflow on one sheet and keeps the text', async ({ page }) => {
  const project = JSON.parse(await readFile(file, 'utf8'));
  project.html += '<h1>PAGE 09</h1><p>Overflow</p>';
  await page
    .locator('input[accept=".json"]')
    .setInputFiles({
      name: 'nine.press.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(project)),
    });
  await ready(page);
  await imposed(page);
  await expect(page.getByRole('alert')).toContainText('eight pages');
  await expect(page.getByRole('button', { name: 'Print imposed sheets' })).toBeDisabled();
  await expect(proof(page).locator('body')).toContainText('Overflow');
});
test('presets keep the manuscript and remain editable', async ({ page }) => {
  const preset = page.getByLabel('Editorial preset');
  const text = await page.locator('.tiptap').innerText();
  for (const [name, size] of [
    ['Microessay', 'A5'],
    ['One-sheet minizine', 'Mini'],
    ['Field notes', 'A6'],
  ]) {
    await preset.selectOption(name);
    await expect(page.getByLabel('Paper size')).toHaveValue(size);
    await page.getByLabel('Font size').fill('12');
    await ready(page);
    expect(await page.locator('.tiptap').innerText()).toBe(text);
  }
  page.removeAllListeners('dialog');
  page.once('dialog', (d) => d.dismiss());
  await preset.selectOption('Microessay');
  await expect(page.getByLabel('Paper size')).toHaveValue('A6');
});

test('completed pages remain stable across screen sizes and zoom', async ({page}) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const pages = proof(page).locator('.pagedjs_page');
  const original = await pages.allTextContents();
  for (const [width, zoom] of [[320, 1], [768, 1], [390, 1], [1440, 2], [1440, 1]]) {
    await page.evaluate(factor => document.documentElement.style.zoom = String(factor), zoom);
    await page.setViewportSize({width, height: 900});
    await page.evaluate(async () => {
      for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame);
    });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(await pages.allTextContents()).toEqual(original);
    await expect(page.getByRole('button', {name:'Print / PDF'})).toBeEnabled();
  }
  expect(errors).toEqual([]);
});
