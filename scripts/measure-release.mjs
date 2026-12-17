// Run against the assembled Pages directory on loopback. No external requests.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire(new URL('../apps/press/package.json', import.meta.url))('@playwright/test');
const origin = 'http://127.0.0.1:4699';
const browser = await chromium.launch();
const books = JSON.parse(readFileSync('apps/library/data/catalogue.json')).entries;
const article = readFileSync('apps/archive/dist/archive/index.html','utf8').match(/href="(\/entry\/[^"]+)"/)?.[1];
const errors = [];
console.log(browser.version(), process.platform, process.arch);
try {
  for (const route of ['/', '/archive/', article, '/writing/', '/workshop/', '/tools/', '/library/', '/press/'].filter(Boolean)) {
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
    if (route === '/library/') await page.locator('.entry').first().waitFor();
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
    await page.keyboard.press('Tab');
    assert.ok(await page.evaluate(()=>document.activeElement !== document.body),route);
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
      const times = await page.evaluate(async titles => {
        const input = document.getElementById('query');
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
        const times = [];
        for (const title of titles) {
          const start = performance.now();
          setter.call(input,title);
          input.dispatchEvent(new Event('input',{bubbles:true}));
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
          if (!Array.from(document.querySelectorAll('.entry strong')).some(el=>el.textContent.includes(title))) throw Error('Missing edition');
          times.push(performance.now()-start);
        }
        return times.sort((a,b)=>a-b);
      },Array.from({length:30},(_,i)=>books[i%books.length].title));
      console.log('Library ms, median/p95/max',times[14],times[28],times[29]);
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
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
