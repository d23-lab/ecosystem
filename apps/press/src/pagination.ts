import { pageCSS, type Layout } from './model';
import { cleanContent } from './imports';
import pagedScript from '@paged-polyfill?url';

// Run Paged.js in a fresh document for every revision. Its CSS, internal
// handlers and pagination state must never be reused across publications.
export async function paginate(frame: HTMLIFrameElement, html: string, layout: Layout): Promise<number> {
 const doc=frame.contentDocument;
 if(!doc) throw Error('Preview unavailable.');
 doc.open();
 const theme=getComputedStyle(frame);
 const surface=theme.getPropertyValue('--d23-surface').trim() || 'white';
 const rule=theme.getPropertyValue('--d23-rule').trim() || 'currentColor';
 doc.write('<!doctype html><html lang="en"><head><meta charset="utf-8"><style>body{margin:0;background:'+surface+'}.pagedjs_page{background:white;margin:16px auto;outline:1px solid '+rule+'}@media screen{#pages{zoom:var(--proof-scale,1)}}@media print{html:not([data-current]) #pages{display:none}body{background:white}.pagedjs_page{margin:0;outline:none;box-shadow:none}}</style></head><body></body></html>');
 doc.close();
 const win=frame.contentWindow as (Window & {PagedConfig?:{auto:boolean};PagedPolyfill?:{preview:(content:HTMLElement,stylesheets:Array<Record<string,string>>,target:HTMLElement)=>Promise<{total:number;pages:Array<{removeListeners():void}>}>}})|null;
 if(!win) throw Error('Preview window unavailable.');
 win.PagedConfig={auto:false};
 // Paged.js flows the children of its input. Keep the styled article among them.
 const content=doc.createElement('div');
 const source=doc.createElement('article');
 content.append(source);
 source.className='publication';
 const safe=cleanContent(html);
 while(safe.firstChild)source.append(safe.firstChild);
 for(const img of source.querySelectorAll('img')){
   const figure=doc.createElement('figure');
   img.replaceWith(figure);
   figure.append(img);
   if(img.dataset.width){
     figure.style.width=img.dataset.width+'%';
     img.style.width='100%';
   }else figure.style.width='fit-content';
   if(img.dataset.align==='centre'||img.dataset.align==='right')figure.style.marginLeft='auto';
   if(img.dataset.align==='centre')figure.style.marginRight='auto';
   if(img.dataset.caption){
     const caption=doc.createElement('figcaption');
     caption.textContent=img.dataset.caption;
     figure.append(caption);
   }
 }
 const target=doc.createElement('main');
 target.id='pages';
 doc.body.append(target);
 const script=doc.createElement('script');
 script.src=new URL(pagedScript,window.location.href).href;
 await new Promise<void>((resolve,reject)=>{script.onload=()=>resolve();script.onerror=()=>reject(Error('Paged.js failed to load'));doc.head.append(script);});
 if(!win.PagedPolyfill)throw Error('Paged.js unavailable.');
 const result=await win.PagedPolyfill.preview(content,[{'press-layout.css':pageCSS(layout)}],target);
 // The finished proof has fixed physical dimensions. Only a new manuscript
 // revision may reflow it. Screen zoom and imposition move the rendered nodes.
 for (const page of result.pages) page.removeListeners();
 const count=target.querySelectorAll('.pagedjs_page').length;
 if(!count)throw Error('No pages generated.');
 return count || result.total;
}
