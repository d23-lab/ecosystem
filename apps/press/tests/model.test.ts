// @vitest-environment jsdom
import {describe,it,expect} from 'vitest';import {parseProject,sample,pageCSS} from '../src/model';import {clean,plain,importDocument} from '../src/imports';
describe('project and import',()=>{it('round trips a project',()=>expect(parseProject(JSON.stringify(sample))).toEqual(sample));it('rejects invalid layout and future schemas',()=>{expect(()=>parseProject(JSON.stringify({...sample,schemaVersion:2}))).toThrow();expect(()=>parseProject(JSON.stringify({...sample,layout:{...sample.layout,margin:999}}))).toThrow()});it('uses real paper dimensions',()=>expect(pageCSS(sample.layout)).toContain('148mm 210mm'));it('escapes plain text',()=>expect(plain('<script>\n\nNext')).toBe('<p>&lt;script&gt;</p><p>Next</p>'));it('removes active and remote content',()=>{const x=clean('<script>alert(1)</script><img src="https://example.com/a.png" onerror="alert(1)"><p>hello</p>');expect(x).not.toContain('https://');expect(x).not.toContain('onerror');expect(x).toContain('hello')});it('imports Markdown',async()=>{const f={name:'essay.md',size:10,text:async()=> '# Heading\n\nParagraph'} as File;expect((await importDocument(f)).html).toContain('<h1>Heading</h1>')})});
it('retains only supported image layout values',()=>{
  const src='data:image/png;base64,AAAA';
  const safe=clean(`<img src="${src}" data-width="60" data-align="centre" data-caption="Notes" style="position:fixed"><img src="${src}" data-width="101" data-align="invalid">`);
  expect(safe).toContain('data-width="60"');
  expect(safe).toContain('data-align="centre"');
  expect(safe).toContain('data-caption="Notes"');
  expect(safe).not.toMatch(/101|invalid|fixed/);
});
