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

test('typography reaches paragraphs and print', async ({page})=>{
  const text='The manuscript flows across the page. '.repeat(130);
  await input(page).setInputFiles({name:'type.txt',mimeType:'text/plain',buffer:Buffer.from(text)});
  const paragraphs=proof(page).locator('.pagedjs_page_content p');
  const pages=proof(page).locator('.pagedjs_page');
  const counts:number[]=[];
  for(const [font,size] of [['Arial','10'],['Courier New','10'],['Courier New','20']]){
    await page.getByLabel('Typeface').selectOption(font);
    await page.getByLabel('Font size').fill(size);
    await ready(page);
    for(const p of [paragraphs.first(),paragraphs.last(),page.locator('.tiptap p').first()]){
      await expect(p).toHaveCSS('font-family',new RegExp(font));
      expect(await p.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeCloseTo(+size*96/72);
    }
    counts.push(await pages.count());
    expect((await paragraphs.allTextContents()).join('').replace(/\s/g,'')===text.replace(/\s/g,'')).toBe(true);
  }
  console.log('Arial 10, Courier New 10 and 20',counts);
  expect(counts[2]).toBeGreaterThan(counts[1]);
  await page.emulateMedia({media:'print'});
  await expect(paragraphs.last()).toHaveCSS('font-family',/Courier New/);
  await expect(paragraphs.last()).toHaveCSS('font-size',/26\.66/);
});

test('move, resize and reopen an illustrated manuscript',async ({page},info)=>{
  const editor=page.locator('.tiptap');
  const picture=editor.locator('figure img');
  const buffer=await page.locator('.top').screenshot();
  const file={name:'banner.png',mimeType:'image/png',buffer};
  await editor.locator('h1').click({position:{x:310,y:10}});
  await page.locator('input[accept^="image"]').setInputFiles(file);
  await editor.locator('figure').click();
  await page.getByRole('button',{name:'Move down'}).click();
  await expect(editor.locator('p + figure')).toHaveCount(1);
  await page.getByRole('button',{name:'Move up'}).click();
  await expect(editor.locator('h1 + figure')).toHaveCount(1);
  await editor.locator('figure').dragTo(editor.locator('h2'),{targetPosition:{x:1,y:1}});
  await expect(editor.locator('p + figure')).toHaveCount(1);
  await editor.locator('figure').click();
  await page.getByLabel('Width (%)').fill('80');
  await expect(page.getByLabel('Width (%)')).toHaveValue('80');
  await editor.locator('.se').hover();
  const before=await picture.boundingBox();
  const handle=await editor.locator('.se').boundingBox();
  const x=handle!.x+7,y=handle!.y+7;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x-60,y-4,{steps:8});
  await page.mouse.up();
  const after=await picture.boundingBox();
  expect(after!.width).toBeCloseTo(before!.width-60,-1);
  expect(after!.height).toBeLessThan(before!.height);
  const width=await page.getByLabel('Width (%)').inputValue();
  await page.getByRole('button',{name:'Right',exact:true}).click();
  await page.getByLabel('Caption').fill('A <local> image & notes');
  await page.locator('.images input[type=file]').setInputFiles({...file,name:'replacement.png'});
  await expect(picture).toHaveAttribute('alt','replacement.png');
  const download=page.waitForEvent('download');
  await page.getByText('Save project').click();
  const path=await (await download).path();
  await page.getByText('Delete image').click();
  await expect(picture).toHaveCount(0);
  await page.locator('input[accept=".json"]').setInputFiles(path);
  await ready(page);
  await expect(editor.locator('p + figure')).toHaveCount(1);
  await editor.locator('figure').click();
  await expect(page.getByLabel('Width (%)')).toHaveValue(width);
  await expect(page.getByLabel('Caption')).toHaveValue('A <local> image & notes');
  await page.screenshot({path:info.outputPath('image.png')});
  await page.emulateMedia({media:'print'});
  const figure=proof(page).locator('.publication figure');
  await expect(figure.locator('figcaption')).toHaveText('A <local> image & notes');
  const box=await figure.boundingBox();
  const area=await proof(page).locator('.pagedjs_page_content').first().boundingBox();
  expect(box!.width).toBeCloseTo(area!.width*Number(width)/100,0);
  expect(box!.x+box!.width).toBeCloseTo(area!.x+area!.width,0);
});

test('legacy images open at automatic width and stay inside the print area',async ({page})=>{
  const src='data:image/png;base64,'+(await page.locator('.top').screenshot()).toString('base64');
  const project={type:'d23-press',schemaVersion:1,title:'Older project',
    html:'<p>Before</p><img src="'+src+'" alt="Original"><p>After</p>',
    layout:{font:'Arial',size:'A6',margin:25,leading:1.2,fontSize:10,columns:1}};
  await page.locator('input[accept=".json"]').setInputFiles({
    name:'old.press.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))});
  await expect(page.getByLabel('Publication title')).toHaveValue(project.title);
  await ready(page);
  await page.locator('.tiptap figure').click();
  await expect(page.getByLabel('Width (%)')).toHaveValue('');
  await expect(page.getByRole('button',{name:'Left',exact:true})).toHaveAttribute('aria-pressed','true');
  await page.emulateMedia({media:'print'});
  const area=proof(page).locator('.pagedjs_page_content').first();
  const img=area.getByAltText('Original');
  await expect(img).toBeVisible();
  expect((await img.boundingBox())!.width).toBeLessThanOrEqual((await area.boundingBox())!.width);
  await expect(area).toContainText('After');
});
