import { study } from '@d23/design-system/studies.mjs';
import sharp from 'sharp';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { parse, stringify } from 'yaml';
import { checkMedia } from '../media.mjs';

const read = path => readFileSync(path,'utf8');
const cms = parse(read('../../.pages.yml'));
const website = cms.content.find(item => item.name === 'website');
const publications = cms.content.flatMap(item => item.items ?? [item]).filter(item => item.type === 'collection');
const sections = ['writing','workshop','experiments','archive','tools'];
const libraries = new Map(cms.media.map(m => [m.name,m]));
const types = ['object','string','text','rich-text','boolean','date','select','image','file'];

function verify(fields, values) {
  assert.deepEqual(Object.keys(values).sort(), fields.map(f => f.name).sort());
  for (const f of fields) {
    const value = values[f.name];
    assert.ok(types.includes(f.type) && f.label, f.name);
    if (f.list) {
      assert.equal(value.length, f.list.min);
      for (const item of value) verify(f.fields, item);
    } else if (f.type === 'object') verify(f.fields, value);
    else if (f.type === 'select') assert.ok(f.options.values.includes(value));
    else assert.ok(typeof value === 'string' && value.trim(), f.name);
  }
}

test('Pages fields, paths and media match the site', () => {
  const names = cms.content.flatMap(item => [item.name, ...(item.items ?? []).map(child => child.name)]);
  assert.equal(new Set(names).size, names.length);
  assert.equal(libraries.size, cms.media.length);
  for (const m of cms.media) {
    assert.equal(m.input, 'apps/archive/public'+m.output);
    assert.ok(existsSync('../../'+m.input));
  }
  for (const item of [...website.items,...publications]) {
    const path = '../../'+item.path;
    for (const f of item.fields) {
      assert.ok(types.includes(f.type), f.type);
      if (['file','image','rich-text'].includes(f.type)) assert.ok(libraries.has(f.options.media));
    }
    if (item.type === 'collection') {
      assert.equal(item.path,'apps/archive/src/content/entries/'+item.name);
      assert.equal(item.fields.find(f => f.name==='draft').default,true);
      const expected = ['title','description','date','draft','featured','example','category','related','tags','cover','alt','caption','illustration','illustrationAlt','illustrationCaption','photo','photoAlt','photoCaption','photoCredit','photoCatalogue','photoMetadata','attachment','body','language','updated'];
      const project = ['workshop','experiments'].includes(item.name);
      if (project) expected.push('status','materials','nextStep');
      assert.deepEqual(item.fields.map(f=>f.name).sort(),expected.sort());
      assert.deepEqual(item.fields.filter(f => f.required).map(f => f.name),
        project ? ['title','description','date'] : ['title','description','date','body']);
      assert.deepEqual(item.view.default, {sort:'date',order:'desc'});
      for (const key of [...item.view.search, ...item.view.sort, ...item.view.fields]) assert.ok(expected.includes(key));
      assert.ok(item.view.sort.includes(item.view.default.sort));
      assert.equal(item.fields.find(f => f.name === 'updated').default, '');
      continue;
    }
    const source = read(path);
    if (path.endsWith('.json')) verify(item.fields, JSON.parse(source));
    else {
      const [,head,body] = source.split(/^---$/m);
      verify(item.fields, {...parse(head),body});
    }
  }
  assert.deepEqual(publications.map(i=>i.name), sections);
  for (const bad of ['/media/covers/../x.png','/media/covers/missing.jpg','//evil/x.png','/media/covers/x.svg'])
    assert.throws(()=>checkMedia(bad,'covers'));
});

test('production output follows editorial changes and excludes drafts', async t => {
  const tmp = mkdtempSync('./studio-test-');
  const cwd = tmp + '/archive';
  mkdirSync(tmp+'/library/data', {recursive:true});
  writeFileSync(tmp+'/library/data/catalogue.json',JSON.stringify({entries:[{id:'test-id',title:'Test edition'}]}));
  t.after(()=>rmSync(tmp,{recursive:true,force:true}));
  for (const file of ['src','public','astro.config.mjs','media.mjs','package.json','tsconfig.json'])
    cpSync(file,cwd+'/'+file,{recursive:true});
  const save = (path,value) => writeFileSync(cwd+'/'+path,value);
  function change(name,edit) {
    const file = 'src/site/'+name+'.json';
    const value = JSON.parse(read(cwd+'/'+file));
    edit(value);
    save(file,JSON.stringify(value));
  }
  change('homepage', d=>d.intro='Edited introduction');
  change('navigation', d=>{ d.links.reverse(); d.links[0].label='Edited navigation'; });
  change('sections', d=>d.writing.description='Edited section');
  save('src/content/entries/workshop/sample-test.md', '---\ntitle: Sample fixture\ndescription: Example\ndate: 2030-01-01\ndraft: false\nexample: true\n---\n');
  const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64');
  for (const dir of ['covers','photographs','illustrations']) save('public/media/'+dir+'/test.png',image);
  save('public/media/attachments/test.pdf','%PDF-1.4');
  const entry = (title,draft) => `---
title: ${title}
description: Example summary
date: 2001-02-03
draft: ${draft}
featured: true
cover: /media/covers/test.png
alt: Test cover
illustration: /media/illustrations/test.png
illustrationAlt: Test illustration
photo: /media/photographs/test.png
photoAlt: Documentary fixture
photoCaption: Caption fixture
photoCredit: Credit fixture
photoCatalogue: CAT-23
photoMetadata: Metadata fixture
attachment: /media/attachments/test.pdf
---
![Test photograph](/media/photographs/test.png)
`;
  const base = 'src/content/entries/';
  save(base+'writing/studio-public.md',entry('Public fixture',false)
    .replace('featured: true','language: es-ES\nupdated: 2001-02-05\ntags: ["café & tea"]') + 'palabra '.repeat(201));
  save(base+'writing/studio-draft.md',entry('Hidden fixture',true));
  // Serialize only the required fields, then explicitly opt into public visibility.
  for (const section of ['workshop', 'experiments']) {
    const form = publications.find(item => item.name === section);
    const values = { title: 'Minimal '+section, description: 'First objective', date: '1999-01-01' };
    const fields = Object.fromEntries(form.fields.filter(f => f.required).map(f => [f.name, values[f.name]]));
    save(base+section+'/minimal.md', '---\n'+stringify({...fields, draft:false})+'---\n');
  }
  save(base+'workshop/prototype.md', `---
title: Prototype fixture
description: Check the joint
date: 2002-04-03
draft: false
status: In progress
related: [writing/studio-public, "book:test-id"]
materials: [Pine, Glue]
nextStep: Adjust the fit
---
## Process

Trial assembly
`);
  save(base+'experiments/unpublished.md',entry('Unpublished fixture',true)
    .replace('draft: true','tags: [secretmarker]') + 'hiddenbodymarker');
  // Exercise the legacy filenames even after the owner withdraws the samples.
  for (const id of sections) save(base+id+'/'+id+'.md',entry(id,false));
  execFileSync(process.execPath,['../../node_modules/astro/astro.js','build'],{cwd,env:{...process.env,D23_PAGES:'true'}});
  const html = route => read(cwd+'/dist/'+route+'index.html');
  for (const id of sections) assert.ok(html('entry/'+id+'/').includes('<h1>'+id+'</h1>'));
  const home = html('');
  assert.match(home,/Edited introduction/);
  assert.match(home, /class="shortcuts".*href="\/library\/".*href="\/press\/"/s);
  assert.match(home, /href="\/entry\/experiments\/"/);
  assert.match(home, /Credit fixture/);
  assert.doesNotMatch(home, /Sample fixture|href="\/entry\/(tools|archive)\/"/);
  assert.match(html('workshop/'), /Sample fixture/);
  assert.match(html('workshop/'), /href="\/entry\/experiments\/"/);
  for (const id of sections) {
    const parent = id === 'experiments' ? 'workshop' : id;
    const nav = html('entry/'+id+'/').match(/<nav.*?<\/nav>/s)[0];
    assert.equal(nav.match(/aria-current/g)?.length, 1);
    assert.ok(nav.includes('href="/'+parent+'/" aria-current="location"'));
  }
  assert.ok(html('entry/writing/studio-public/').includes('href="/writing/" aria-current="location"'));
  assert.ok(html('writing/').includes('href="/writing/" aria-current="page"'));
  assert.ok(html('experiments/').includes('href="/workshop/" aria-current="location"'));
  assert.match(html('about/'), /<nav[^>]*>\s*<a[^>]*>Edited navigation/);
  assert.match(html('writing/'),/Edited section/);
  for (const route of ['','writing/','archive/']) assert.match(html(route),/Public fixture/);
  assert.doesNotMatch(html('tools/'),/Public fixture/);
  const article = html('entry/writing/studio-public/');
  assert.match(article, /<html lang="es-ES"/);
  for (const alt of ['Test cover','Documentary fixture','Test illustration','Test photograph']) {
    const tag = article.match(new RegExp('<img[^>]*alt="'+alt+'"[^>]*>'))?.[0] ?? '';
    assert.match(tag, /width="1"/);
    assert.match(tag, /height="1"/);
    if (alt !== 'Test cover') assert.match(tag, /loading="lazy"/);
  }
  assert.match(article, /2 min read/);
  assert.match(article, /Updated.*5 Feb 2001/s);
  assert.ok(article.includes('/archive/?tag=caf%C3%A9%20%26%20tea'));
  const project = html('entry/workshop/prototype/');
  for (const text of ['project-layout','Check the joint','In progress','Pine','Adjust the fit','Trial assembly'])
    assert.ok(project.includes(text), text);
  assert.ok(project.includes('/library/?book=test-id'));
  assert.ok(article.includes('/entry/workshop/prototype/'));
  assert.equal(JSON.parse(read(cwd+'/dist/mentions.json'))['test-id'][0].href,'/entry/workshop/prototype/');
  const feed = read(cwd+'/dist/rss.xml');
  assert.match(feed,/https:\/\/d23-lab.es\/entry\/writing\/studio-public\//);
  assert.match(feed,/café &amp; tea/);
  assert.doesNotMatch(feed,/Sample fixture/);
  assert.doesNotMatch(project, /min read/);
  assert.match(html('entry/experiments/'), /project-layout/);
  const index = html('archive/').match(/data-index="([^"]+)"/)[1];
  for (const section of ['workshop', 'experiments']) {
    const minimal = html('entry/'+section+'/minimal/');
    assert.ok(minimal.includes('First objective'));
    assert.doesNotMatch(minimal, /class="prose"|Project status|Materials and components|Next step/);
    assert.ok(index.includes('minimal '+section));
  }
  assert.match(index, /trial assembly/);
  assert.match(index, /cafe/);
  assert.doesNotMatch(index, /hidden fixture|unpublished fixture|secretmarker|hiddenbodymarker/);
  for (const value of ['Documentary fixture','Caption fixture','Credit fixture','CAT-23','Metadata fixture'])
    assert.ok(article.includes(value));
  assert.ok(html('').includes(study(1, 23)));
  assert.ok(html('').includes('https://app.pagescms.org/'));
  const reference = html('design/');
  const {width, height} = await sharp(cwd+'/dist/lunar-study.webp').metadata();
  const lunar = reference.match(/<img[^>]*src="\/lunar-study.webp"[^>]*>/)?.[0] ?? '';
  assert.ok(lunar.includes('width="'+width+'"') && lunar.includes('height="'+height+'"'));
  for (let i = 0; i < 6; i++) assert.ok(reference.includes(study(i, 23)));
  assert.doesNotMatch(reference, /The Monolith|The Instrument|The Index/);
  assert.ok(!existsSync(cwd+'/dist/design/review-02'));

  for (const m of cms.media) {
    const path = m.output+'/test.'+(m.name==='attachments'?'pdf':'png');
    assert.ok(article.includes(path) && existsSync(cwd+'/dist'+path),path);
  }
  for (const path of readdirSync(cwd+'/dist',{recursive:true})) {
    assert.doesNotMatch(path, /studio-draft|unpublished/);
    if (/\.(html|xml|json|js|txt)$/.test(path)) assert.doesNotMatch(read(cwd+'/dist/'+path),/Hidden fixture|Unpublished fixture|secretmarker|hiddenbodymarker/i);
  }
});

test('Library CMS targets only the two public datasets',()=>{
  const [catalogue,ideas]=cms.content.find(c=>c.name==='library').items
  assert.equal(catalogue.type,'file')
  assert.equal(catalogue.fields,undefined)
  assert.equal(catalogue.path,'apps/library/data/catalogue.json')
  assert.equal(ideas.path,'apps/library/data/candidates.json')
  assert.ok(ideas.fields.find(f=>f.name==='entries').fields.some(f=>f.name==='wishlist'))
  assert.ok(!read('../../.pages.yml').includes('apps/librarian/'))
})
