import { test, expect } from '@playwright/test';
import data from '../data/catalogue.json' with { type: 'json' };
for (const width of [320, 390, 768, 1280, 1440]) {
  test('local discovery ' + width, async ({ page, baseURL }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    const external: string[] = [];
    await page.route('**/*', (route) => {
      const url = route.request().url();
      if (url.startsWith(baseURL!)) return route.continue();
      external.push(url);
      return route.abort();
    });
    await page.goto('./');
    await expect(page.locator('.entry').first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await expect(page.getByRole('button', { name: 'Clear' })).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath('library-' + width + '.png') });
    await page.context().setOffline(true);
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    const input = page.getByRole('searchbox');
    await expect(input).toBeFocused();
    const book = data.entries.find((b) => b.isbn)!;
    await input.fill(book.isbn!);
    await expect(page.getByRole('status')).toContainText('Already in the library');
    await input.press('Enter');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toContainText(book.title);
    await page.keyboard.press('Escape');
    await expect(page.locator('.entry').first()).toBeFocused();
    await input.fill('nonexistentbookzz');
    await expect(page.getByRole('status')).toContainText('may still have');
    await page.getByText('Gift ideas', { exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Gift ideas' })).toBeVisible();
    const wishlist = page.getByRole('link', {name: 'My Amazon wish list'});
    await expect(wishlist).toBeVisible();
    await expect(wishlist).toHaveAttribute('href', 'https://www.amazon.es/hz/wishlist/ls/36ZEMBGT8YT9M?ref_=wl_share');
    await expect(wishlist).toHaveAttribute('rel', 'noreferrer');
    await page.keyboard.press('Tab');
    await expect(wishlist).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.screenshot({path: testInfo.outputPath('gifts-' + width + '.png')});
    expect(external).toEqual([]);
    expect(await page.evaluate(() => document.fonts.check('16px "Archivo Black"'))).toBe(true);
  });
}
test('explores a shared credit and navigates to another edition', async ({ page }) => {
  const example = data.entries.find(
    (b) => b.authorCredit && data.entries.some((x) => x.authorCredit === b.authorCredit && x.id !== b.id),
  )!;
  await page.goto('./');
  await page.getByRole('searchbox').fill(example.authorCredit!);
  await page.locator('.entry').first().click();
  const before = await page.locator('#book').textContent();
  await page.locator('.related').first().click();
  await expect(page.locator('#book')).not.toHaveText(before!);
});

test('filters, picks and exports matching editions offline on mobile', async ({page}) => {
  await page.setViewportSize({width:320,height:800});
  await page.goto('./');
  await page.locator('.entry').first().waitFor();
  const book = data.entries.find(b => b.language && b.publicationYear)!;
  await page.getByText('Filters', {exact:true}).click();
  await page.getByLabel('Language').selectOption({label:book.language!});
  await page.getByLabel('Year').selectOption({label:String(book.publicationYear)});
  await page.getByLabel('Sort by').selectOption('author');
  const matches = data.entries.filter(b => b.language === book.language && b.publicationYear === book.publicationYear);
  await expect(page.getByRole('status')).toContainText('· ' + matches.length);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.context().setOffline(true);
  await page.getByText('Random book').click();
  expect(matches.map(b => b.title)).toContain(await page.locator('#book').textContent());
  await page.keyboard.press('Escape');
  const waiting = page.waitForEvent('download');
  await page.getByText('Export CSV').click();
  const {readFileSync} = await import('node:fs');
  const csv = readFileSync(await (await waiting).path(), 'utf8');
  for (const b of matches) expect(csv).toContain(b.id);
  await page.getByRole('searchbox').fill('zzzzzzzzzzzzzzzz');
  await expect(page.getByText('Random book')).toBeDisabled();
  await page.getByText('Clear all').click();
  await expect(page.getByRole('status')).toContainText('All books · ' + data.entries.length);
  await page.context().setOffline(false);
  await page.reload();
  await expect(page.getByLabel('Sort by')).toHaveValue('author');
});

test('edition URLs open directly, close with Escape and handle unknown IDs', async ({page}) => {
  const book = data.entries[0];
  await page.goto('./?book=' + encodeURIComponent(book.id));
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('#book')).toHaveText(book.title);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('searchbox')).toBeFocused();
  await expect(page).not.toHaveURL(/book=/);
  await page.goto('./?book=unknown-edition-test');
  await expect(page.getByRole('alert')).toContainText('unavailable');
  await page.locator('.entry').first().click();
  await expect(page).toHaveURL(/book=/);
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('search, clear and filters dismiss an unavailable edition without losing other URL state', async ({page}) => {
  for (const action of ['search', 'clear', 'filter']) {
    await page.goto('./?book=unknown-edition-test&from=archive#query');
    await expect(page.getByRole('alert')).toBeVisible();
    if (action === 'search') {
      await page.getByRole('searchbox').fill(data.entries[0].title);
      await expect(page.locator('.entry').first()).toContainText(data.entries[0].title);
    } else if (action === 'clear') {
      await page.getByRole('button', {name:'Clear all'}).click();
    } else {
      await page.locator('summary').click();
      await page.locator('.fields select').first().selectOption({index:1});
    }
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(page).toHaveURL(/\/library\/\?from=archive#query$/);
  }
});
