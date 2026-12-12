import {test, expect, type Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {paper} from '../src/model';

const proof = (page:Page) => page.frameLocator('iframe');
const printButton = (page:Page) => page.getByRole('button',{name:'Print / PDF'});
const input = (page:Page) => page.locator('input[accept*=".docx"]');

async function ready(page:Page) {
  await expect(page.getByRole('status')).toContainText('Preview ready',{timeout:80000});
  await expect(printButton(page)).toBeEnabled();
  await expect(proof(page).locator('.pagedjs_pages')).toHaveCount(1);
}

test.beforeEach(async ({page}) => {
  page.on('dialog', d => d.accept());
  await page.goto('/');
  await ready(page);
});

test('long TXT survives repeated pagination, save and reopen', async ({page}) => {
  const text = Array.from({length:90}, (_,i) => 'Paragraph '+i+' '+
    'A manuscript flows through the editorial pages. '.repeat(12)).join('\n\n')+'\n\nFINAL SENTINEL';
  await input(page).setInputFiles({name:'long.txt',mimeType:'text/plain',buffer:Buffer.from(text)});
  const title = page.getByLabel('Publication title');
  await expect(title).toHaveValue('long');
  const pages = proof(page).locator('.pagedjs_page');
  const counts:number[] = [];
  for (const size of ['A5','A4','A6','A5'] as const) {
    await page.getByLabel('Paper size').selectOption(size);
    await ready(page);
    await expect(pages.last()).toContainText('FINAL SENTINEL');
    counts.push(await pages.count());
    const box = await pages.first().boundingBox();
    expect(box!.width).toBeCloseTo(paper[size][0]*96/25.4,0);
    expect(box!.height).toBeCloseTo(paper[size][1]*96/25.4,0);
    const content = await proof(page).locator('.pagedjs_page_content').allTextContents();
    expect(content.join('').replace(/\s/g,'') === text.replace(/\s/g,'')).toBe(true);
    await expect(proof(page).locator('.publication').first()).toHaveCSS('line-height','22px');
  }
  console.log('Page totals A5/A4/A6/A5',counts);
  expect(counts[0]).toBeGreaterThan(2);
  expect(counts[1]).toBeLessThan(counts[0]);
  expect(counts[2]).toBeGreaterThan(counts[0]);
  expect(counts[3]).toBe(counts[0]);

  const download = page.waitForEvent('download');
  await page.getByText('Save project',{exact:true}).click();
  const saved = await download;
  expect(saved.suggestedFilename()).toBe('long.press.json');
  const path = await saved.path();
  const project = JSON.parse(await readFile(path,'utf8'));
  const editor = page.locator('.ProseMirror');
  const html = await editor.innerHTML();
  expect(project.html === html).toBe(true);
  await editor.fill('Replacement');
  await title.fill('Other');
  await page.getByLabel('Paper size').selectOption('A6');
  await page.locator('input[accept=".json"]').setInputFiles(path);
  await expect(title).toHaveValue('long');
  await ready(page);
  await expect(page.getByLabel('Paper size')).toHaveValue('A5');
  expect(await editor.innerHTML() === html).toBe(true);
  await expect(pages).toHaveCount(counts[0]);
  await expect(pages.last()).toContainText('FINAL SENTINEL');
});

test('DOCX and Markdown replace the proof and print the latest revision', async ({page},info) => {
  await input(page).setInputFiles('e2e/fixtures/letter.docx');
  await expect(page.getByLabel('Publication title')).toHaveValue('letter');
  await ready(page);
  const body = proof(page).locator('body');
  await expect(body).toContainText('Dear reader');
  await expect(body.locator('strong')).toHaveText('Résumé & notes');
  await input(page).setInputFiles({name:'notes.md',mimeType:'text/markdown',
    buffer:Buffer.from('# Field notes\n\nA **new** edition.')});
  await expect(page.getByLabel('Publication title')).toHaveValue('notes');
  await expect(printButton(page)).toBeDisabled();
  await ready(page);
  await expect(body.locator('h1')).toHaveText('Field notes');
  await expect(body.locator('strong')).toHaveText('new');
  await expect(body).not.toContainText('Dear reader');
  await page.screenshot({path:info.outputPath('proof.png')});
  await body.evaluate(el => window.addEventListener('beforeprint',()=>el.dataset.printed='yes'));
  await printButton(page).click();
  await expect(body).toHaveAttribute('data-printed','yes');
  await page.emulateMedia({media:'print'});
  await expect(body.locator('.pagedjs_page')).toHaveCSS('margin-top','0px');
  await expect(body.locator('.pagedjs_page')).toHaveCSS('box-shadow','none');
});

test('edits during pagination leave only the latest manuscript and styles', async ({page}) => {
  const editor = page.locator('.ProseMirror');
  await editor.fill('Old manuscript. '.repeat(3500));
  const pages = proof(page).locator('.pagedjs_page');
  await pages.nth(2).waitFor({state:'attached'});
  await editor.fill('Final manuscript');
  await page.getByLabel('Typeface').selectOption('Arial');
  await page.getByLabel('Paper size').selectOption('A6');
  await ready(page);
  await expect(pages).toHaveCount(1);
  await expect(pages).toHaveText(/Final manuscript/);
  await expect(pages).not.toContainText('Old manuscript');
  await expect(pages.locator('.publication')).toHaveCSS('font-family',/Arial/);
  await expect(page.locator('.pagedjs_pages')).toHaveCount(0);
});
