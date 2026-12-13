import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
for (const width of [320, 390, 1280]) {
  test('manage a local collection ' + width, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    const requests: string[] = [];
    page.on('request', (req) => requests.push(req.url()));
    await page.goto('./');
    const click = (name: string) => page.getByRole('button', { name, exact: true }).click();
    await expect(page.getByText('Local collection ready.')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect(page.getByText('Search 0 editions')).toBeVisible();
    await expect(page.getByText(/Export a private backup regularly/)).toBeVisible();
    expect(requests.every((url) => url.startsWith(new URL('./', page.url()).href))).toBe(true);
    requests.length = 0;
    await page.screenshot({ path: testInfo.outputPath('librarian-' + width + '.png') });
    await click('Import or restore');
    const file = page.locator('input[type=file]');
    await file.setInputFiles({
      name: 'example.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('Book,Location,Quantity,ISBN\nSynthetic example,SECRET,2,123'),
    });
    await page.getByRole('combobox', { name: 'Title', exact: true }).selectOption({ label: 'Book' });
    await click('Preview changes');
    await expect(page.getByText(/New 1/)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.locator('details summary').first().click();
    await expect(page.getByText(/Invalid ISBN/)).toBeVisible();
    await click('Apply selected changes');
    await expect(page.getByText(/Saved in this browser/)).toBeVisible();
    expect(requests).toEqual([]);
    await page.reload();
    await expect(page.getByText('Local collection ready.')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(requests.every((url) => url.startsWith(new URL('./', page.url()).href))).toBe(true);
    requests.length = 0;
    await page.getByRole('searchbox').fill('Synthetic example');
    await page.locator('.row').first().click();
    await expect(page.getByLabel('Location').first()).toHaveValue('SECRET');
    await expect(page.getByLabel('Location')).toHaveCount(2);
    await page.getByLabel('Title', { exact: true }).fill('Edited example');
    await click('Save book');
    await click('Export');
    async function download(label: string) {
      const event = page.waitForEvent('download');
      await click(label);
      return readFileSync(await (await event).path(), 'utf8');
    }
    const backup = await download('Download private backup');
    expect(backup).toContain('SECRET');
    const published = await download('Export public JSON');
    expect(published).not.toContain('SECRET');
    expect(published).toContain('Edited example');
    await click('← Back to collection');
    await page.getByRole('searchbox').fill('Edited example');
    await page.locator('.row').first().click();
    page.on('dialog', (d) => d.accept());
    await click('Delete book');
    await click('Import or restore');
    await file.setInputFiles({
      name: 'backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(backup),
    });
    await click('Restore backup');
    await page.getByRole('searchbox').fill('Edited example');
    await expect(page.locator('.row').first()).toContainText('Edited example');
    await click('Add book');
    await page.getByLabel('Title', { exact: true }).fill('Manual entry');
    await click('Save book');
    await expect(page.getByText(/Saved in this browser/)).toBeVisible();
    expect(requests).toEqual([]);
  });
}

import { zipSync, strToU8 } from 'fflate';
test('reads an Excel worksheet locally', async ({ page }) => {
  const sheet = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const xml = (s: string) => strToU8('<?xml version="1.0" encoding="UTF-8"?>' + s);
  const workbook = zipSync({
    'xl/workbook.xml': xml(
      `<workbook xmlns="${sheet}" xmlns:r="${rel}"><sheets><sheet name="Books" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    ),
    'xl/_rels/workbook.xml.rels': xml(
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
    ),
    'xl/worksheets/sheet1.xml': xml(`<worksheet xmlns="${sheet}"><dimension ref="A1:B2"/><sheetData>
 <row r="1"><c r="A1" t="inlineStr"><is><t>Title</t></is></c><c r="B1" t="inlineStr"><is><t>Quantity</t></is></c></row>
 <row r="2"><c r="A2" t="inlineStr"><is><t>Workbook example</t></is></c><c r="B2"><v>2</v></c></row></sheetData></worksheet>`),
  });
  await page.goto('./');
  await page.getByText('Import or restore').click();
  await page.locator('input[type=file]').setInputFiles({
    name: 'sample.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer: Buffer.from(workbook),
  });
  await page.getByText('Preview changes').click({ timeout: 5000 });
  await expect(page.getByText(/New · Workbook example/)).toBeVisible();
});
