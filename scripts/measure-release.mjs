// Run against the assembled Pages directory on loopback. No external requests.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const { build } = createRequire(new URL('../apps/library/package.json', import.meta.url))('vite');
const { chromium } = createRequire(new URL('../apps/press/package.json', import.meta.url))('@playwright/test');
const origin = 'http://127.0.0.1:4699';
// Compile the actual search function into memory for timing in the same engine.
// Never ship a benchmark API in the Library bundle.
const [benchmark] = await build({
  configFile:false, logLevel:'error',
  build:{write:false, lib:{entry:'apps/library/src/browse.ts', name:'D23Benchmark', formats:['iife']}},
});
const browser = await chromium.launch();
const books = JSON.parse(readFileSync('apps/library/data/catalogue.json')).entries;
const article = readFileSync('apps/archive/dist/archive/index.html','utf8').match(/href="(\/entry\/[^"]+)"/)?.[1];
const errors = [];
const routes = ['/', '/archive/', article, '/writing/', '/workshop/', '/tools/', '/library/', '/press/'].filter(Boolean);

async function keyboard(page, route) {
  const selector = 'a[href],button,input,select,textarea,summary,[contenteditable=true]';
  const targets = await page.evaluateHandle(selector => Array.from(document.querySelectorAll(selector))
    .filter(el => !el.matches(':disabled') && el.tabIndex >= 0 && el.checkVisibility({visibilityProperty:true})), selector);
  const count = await targets.evaluate(list => list.length);
  assert.ok(count > 0,route);
  for (let i=0; i<count; i++) {
    await page.keyboard.press('Tab');
    const result = await targets.evaluate((list,i) => {
      const current = document.activeElement;
      return current === list[i] && current.matches(':focus-visible') ? null :
        [i, list[i].outerHTML.slice(0,100), current.outerHTML.slice(0,100)];
    },i);
    assert.equal(result,null,route+' keyboard '+JSON.stringify(result));
  }
  await targets.dispose();
  console.log(route, count, 'keyboard stops');
}

async function nativeZoom() {
  // A fresh profile keeps the user's browser settings untouched.
  const profile = mkdtempSync(join(tmpdir(),'d23-zoom-'));
  mkdirSync(join(profile,'Default'));
  writeFileSync(join(profile,'Default','Preferences'), JSON.stringify({
    partition:{default_zoom_level:{x:Math.log(2)/Math.log(1.2)}},
  }));
  let context;
  try {
    context = await chromium.launchPersistentContext(profile, {
      channel:'chromium',headless:true,viewport:null,args:['--window-size=1440,900'],
    });
    await context.route('**/*', req => new URL(req.request().url()).origin === origin ? req.continue() : req.abort());
    const page = context.pages()[0];
    page.on('pageerror', e => errors.push(e.message));
    for (const route of routes) {
      await page.goto(origin+route);
      await page.locator('h1:not(.tiptap *)').waitFor();
      if (route === '/press/') await page.getByText(/Preview ready/).first().waitFor();
      await page.evaluate(()=>document.fonts.ready);
      const metrics = await page.evaluate(()=>[innerWidth,devicePixelRatio,document.documentElement.scrollWidth]);
      assert.deepEqual(metrics,[720,2,720],route+' native zoom '+metrics);
    }
    console.log('Chromium native zoom 200% verified', routes.length);
  } finally {
    await context?.close();
    rmSync(profile,{recursive:true,force:true});
  }
}
console.log(browser.version(), process.platform, process.arch);
try {
  for (const route of routes) {
    const page = await browser.newPage({viewport:{width:1440,height:900}});
    page.on('pageerror', e => errors.push([route,e.stack]));
    page.on('response', r => { if (!r.ok()) errors.push(r.url()); });
    await page.route('**/*', req => {
      const url = new URL(req.request().url());
      if (url.origin !== origin || (route !== '/press/' && url.pathname.startsWith('/press/'))) {
        errors.push(url.href);
        return req.abort();
      }
      return req.continue();
    });
    await page.addInitScript(() => {
      window.metrics = { lcp: null, shift: 0 };
      new PerformanceObserver(list => {
        for (const e of list.getEntries()) window.metrics.lcp = e.startTime;
      }).observe({type:'largest-contentful-paint', buffered:true});
      new PerformanceObserver(list => {
        for (const e of list.getEntries()) if (!e.hadRecentInput) window.metrics.shift += e.value;
      }).observe({type:'layout-shift', buffered:true});
    });
    const startNavigation = Date.now();
    await page.goto(origin+route);
    if (route === '/library/') await page.getByRole('searchbox').waitFor();
    if (route === '/press/') await page.getByText(/Preview ready/).first().waitFor();
    if (route === '/press/') console.log('Press initial proof ms',Date.now()-startNavigation);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    console.log(route, JSON.stringify(await page.evaluate(() => {
      const [nav] = performance.getEntriesByType('navigation');
      const bytes = {html:nav.decodedBodySize};
      const blocking = [];
      for (const item of performance.getEntriesByType('resource')) {
        const path = new URL(item.name).pathname;
        const type = path.split('.').pop();
        bytes[type] = (bytes[type] || 0) + item.decodedBodySize;
        if (item.renderBlockingStatus === 'blocking') blocking.push(type);
      }
      return {...window.metrics, bytes, blocking};
    })));
    assert.equal(await page.locator('h1:not(.tiptap *)').count(),1,route);
    for (const width of [1440,768,390,320,720]) {
      await page.setViewportSize({width,height:width===720?450:900});
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (overflow > 1) errors.push({route,width,overflow});
      if (process.env.D23_SHOTS && [390,1440].includes(width))
        await page.screenshot({path:process.env.D23_SHOTS+'/'+(route.split('/')[1]||'home')+width+'.png'});
    }
    await page.setViewportSize({width:1440,height:900});
    await page.evaluate(()=>document.documentElement.style.zoom='2');
    if (await page.evaluate(()=>document.documentElement.scrollWidth > innerWidth+1))
      errors.push({route,zoom:2});
    await page.evaluate(()=>document.documentElement.style.zoom='');
    await keyboard(page,route);
    if (route === '/archive/' && article) {
      if (await page.locator('details .tags a').count()) {
        await page.locator('details summary').focus();
        await page.keyboard.press('Enter');
        await page.keyboard.press('Tab');
        await page.keyboard.press('Enter');
        await page.waitForURL(/tag=/);
      }
      const q = page.locator('[name=q]');
      await q.fill('no-match-release-000');
      await page.locator('#no-results').waitFor();
      await page.locator('[type=reset]').focus();
      await page.keyboard.press('Enter');
      await page.locator('#no-results').waitFor({state:'hidden'});
      assert.ok(await q.evaluate(el=>document.activeElement===el));
    }
    if (route === '/library/' && books.length) {
      const titles = books.slice(0,30).map(book=>book.title);
      await page.addScriptTag({content:benchmark.output[0].code});
      const samples = await page.evaluate(async ({books,titles}) => {
        const input = document.getElementById('query');
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
        const compute = [], dom = [], frame = [];
        for (const title of titles) {
          const start = performance.now();
          const result = window.D23Benchmark.browse(books,title,{},'relevance');
          compute.push(performance.now()-start);
          if (!result.hits.length) throw Error('Missing search result');
          setter.call(input,title);
          const dispatch = performance.now();
          input.dispatchEvent(new Event('input',{bubbles:true}));
          await Promise.resolve();
          const rows = Array.from(document.querySelectorAll('.entry strong'));
          if (!rows.some(el => el.firstChild.textContent === title)) throw Error('Missing rendered title');
          dom.push(performance.now()-dispatch);
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
          frame.push(performance.now()-dispatch);
        }
        return {compute,dom,frame};
      },{books,titles});
      for (const [label,times] of Object.entries(samples)) {
        times.sort((a,b)=>a-b);
        console.log('Library',label,'ms, median/p95/max', ...[.5,.95,1].map(q => times[Math.ceil(q*times.length)-1].toFixed(2)));
      }
    }
    if (route === '/press/') {
      const start = Date.now();
      await page.locator('.tiptap').press('End');
      await page.keyboard.type('x');
      await page.getByText(/Reflowing pages/).first().waitFor();
      await page.getByText(/Preview ready/).first().waitFor();
      console.log('Press edit to proof ms', Date.now()-start);
    }
    await page.close();
  }
  await nativeZoom();
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
