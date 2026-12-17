import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const editor = (page: Page) => page.locator('.tiptap');
const saved = (page: Page) => expect(page.getByText('Saved locally', { exact: true })).toBeVisible();
const print = (page: Page) => page.getByRole('button', { name: 'Print / PDF' });
async function start(page: Page) {
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await expect(print(page)).toBeEnabled({ timeout: 20000 });
}
async function write(page: Page, text: string) {
  await editor(page).click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText(text);
  await expect(editor(page)).toHaveText(text);
}
async function download(page: Page) {
  const wait = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save project' }).click();
  return JSON.parse(await readFile(await (await wait).path(), 'utf8'));
}

test('creates an empty project and restores only committed local edits after closing', async ({
  page,
  context,
}) => {
  await start(page);
  await page.getByRole('button', { name: 'New project' }).click();
  await expect(editor(page)).toHaveText('');
  await page.getByLabel('Publication title').fill('Notebook');
  await page.getByLabel('Paper size').selectOption('A6');
  await write(page, 'Local draft');
  await saved(page);
  await expect(page.locator('.sub')).toContainText('Changes not exported');
  await page.close();
  const next = await context.newPage();
  await start(next);
  await expect(next.locator('.sub')).toContainText('Local copy restored');
  await expect(next.getByLabel('Publication title')).toHaveValue('Notebook');
  await expect(next.getByLabel('Paper size')).toHaveValue('A6');
  await expect(editor(next)).toHaveText('Local draft');
  await expect(next.frameLocator('iframe').locator('body')).toContainText('Local draft');
  expect((await download(next)).html).toContain('Local draft');
  await saved(next);
  await next.reload();
  await expect(next.locator('.sub')).toContainText('export requested');
  await write(next, 'Later draft');
  await expect(next.locator('.sub')).toContainText('Changes not exported');
  await saved(next);
});

test('manual proof blocks stale print even when local save completes', async ({ page }) => {
  await start(page);
  await page.getByLabel('Auto preview').uncheck();
  await write(page, 'Manual revision');
  await expect(print(page)).toBeDisabled();
  await saved(page);
  await expect(page.getByRole('status')).toContainText('out of date');
  await page.emulateMedia({ media: 'print' });
  await expect(page.frameLocator('iframe').locator('#pages')).toBeHidden();
  await page.emulateMedia({ media: 'screen' });
  await page.getByText('Update preview').click();
  await expect(print(page)).toBeEnabled();
  await expect(page.frameLocator('iframe').locator('body')).toContainText('Manual revision');
  await page.getByLabel('Typeface').selectOption('Arial');
  await expect(print(page)).toBeDisabled();
  await page.getByLabel('Auto preview').check();
  await expect(print(page)).toBeEnabled();
});

test('a blocked database still allows editing and export', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'indexedDB', {
      get() {
        throw new DOMException('Denied', 'SecurityError');
      },
    }),
  );
  await start(page);
  await expect(page.getByRole('alert')).toContainText('unavailable');
  await write(page, 'Keep this');
  expect((await download(page)).html).toContain('Keep this');
  // Simulate leaving without closing the browser context. A request is not a confirmed backup.
  expect(await page.evaluate(() => {
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  })).toBe(true);
  await expect(page.getByRole('alert')).toContainText('unavailable');
});

test('quota failure preserves the previous snapshot and retry commits the latest', async ({ page }) => {
  await start(page);
  await write(page, 'First');
  await saved(page);
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function () {
      IDBObjectStore.prototype.put = put;
      throw new DOMException('Full', 'QuotaExceededError');
    };
  });
  await write(page, 'Second');
  await expect(page.getByRole('alert')).toContainText('full');
  const other = await page.context().newPage();
  await start(other);
  await expect(editor(other)).toHaveText('First');
  await page.getByText('Retry local save').click();
  await saved(page);
  await other.reload();
  await expect(editor(other)).toHaveText('Second');
});

test('two tabs cannot silently replace one another', async ({ page, context }) => {
  await start(page);
  const other = await context.newPage();
  await start(other);
  await write(page, 'Original');
  await saved(page);
  await write(other, 'Conflict');
  await expect(other.getByRole('alert')).toContainText('Another tab');
  expect((await download(other)).html).toContain('Conflict');
  await page.reload();
  await expect(editor(page)).toHaveText('Original');
});

test('cancelling replacement retains the current manuscript and recovery copy', async ({page}) => {
  await start(page);
  await write(page, 'Keep my manuscript');
  await saved(page);
  page.removeAllListeners('dialog');
  page.once('dialog', dialog => dialog.dismiss());
  await page.getByRole('button', {name:'New project'}).click();
  await expect(editor(page)).toHaveText('Keep my manuscript');
  await page.reload();
  await expect(editor(page)).toHaveText('Keep my manuscript');
});

test('invalid project leaves the current document intact', async ({ page }) => {
  await start(page);
  await write(page, 'Preserve me');
  await page
    .locator('input[accept=".json"]')
    .setInputFiles({ name: 'invalid.press.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await expect(page.getByRole('alert')).toContainText('Invalid');
  await saved(page);
  await expect(editor(page)).toHaveText('Preserve me');
});

for (const width of [320, 390, 768, 1280, 1440]) {
  test('workspace fits ' + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 900 });
    await start(page);
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    if (width <= 390) {
      const paper = page.frameLocator('iframe').locator('.pagedjs_page').first();
      await expect.poll(async () => (await paper.boundingBox())!.width).toBeLessThan(width);
      await page.emulateMedia({ media: 'print' });
      await expect(paper).toBeVisible();
      expect((await paper.boundingBox())!.width).toBeCloseTo((148 * 96) / 25.4, 0);
      await page.emulateMedia({ media: 'screen' });
    }
    await page.keyboard.press('Tab');
    await expect(page.getByText('Skip to manuscript')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#manuscript')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByText('Undo', { exact: true })).toBeFocused();
    await page.screenshot({ path: info.outputPath('workspace-' + width + '.png'), fullPage: true });
  });
}
