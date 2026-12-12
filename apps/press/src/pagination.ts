import { pageCSS, type Layout } from './model';
import { clean } from './imports';
import pagedScript from 'pagedjs/dist/paged.polyfill.js?url';

// Run Paged.js in a fresh document for every revision. Its CSS, internal
// handlers and pagination state must never be reused across publications.
export async function paginate(frame: HTMLIFrameElement, html: string, layout: Layout): Promise<number> {
 const doc=frame.contentDocument;
 if(!doc) throw Error('Preview unavailable.');
 doc.open();
 doc.write('<!doctype html><html lang="en"><head><meta charset="utf-8"><style>body{margin:0;background:#d9dbd5}.pagedjs_page{background:white;margin:16px auto;box-shadow:0 2px 8px #0002}@media print{body{background:white}.pagedjs_page{margin:0;box-shadow:none}}</style></head><body></body></html>');
 doc.close();
 const win=frame.contentWindow as (Window & {PagedConfig?:{auto:boolean};PagedPolyfill?:{preview:(content:HTMLElement,stylesheets:Array<Record<string,string>>,target:HTMLElement)=>Promise<{total:number}>}})|null;
 if(!win) throw Error('Preview window unavailable.');
 win.PagedConfig={auto:false};
 const source=doc.createElement('article');
 source.className='publication';
 source.innerHTML=clean(html);
 const target=doc.createElement('main');
 target.id='pages';
 doc.body.append(target);
 const script=doc.createElement('script');
 script.src=new URL(pagedScript,window.location.href).href;
 await new Promise<void>((resolve,reject)=>{script.onload=()=>resolve();script.onerror=()=>reject(Error('Paged.js failed to load'));doc.head.append(script);});
 if(!win.PagedPolyfill)throw Error('Paged.js unavailable.');
 const result=await win.PagedPolyfill.preview(source,[{'press-layout.css':pageCSS(layout)}],target);
 const count=target.querySelectorAll('.pagedjs_page').length;
 if(!count)throw Error('No pages generated.');
 return count || result.total;
}
