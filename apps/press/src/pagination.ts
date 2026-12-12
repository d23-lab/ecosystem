import { Previewer } from 'pagedjs';
import { pageCSS, type Layout } from './model';
import { clean } from './imports';
// Each run renders in an isolated same-origin iframe to prevent stale pages and
// Paged.js styles from affecting the editor. The iframe has no external content.
export async function paginate(frame:HTMLIFrameElement,html:string,layout:Layout):Promise<number>{
 const doc=frame.contentDocument;if(!doc)throw Error('Preview unavailable.');
 doc.open();doc.write('<!doctype html><html lang="en"><head><meta charset="utf-8"><style>body{margin:0;background:#d9dbd5}.pagedjs_page{background:white;margin:16px auto;box-shadow:0 2px 8px #0002}@media print{body{background:white}.pagedjs_page{margin:0;box-shadow:none}}</style></head><body><main id="pages"></main></body></html>');doc.close();
 const source=doc.createElement('article');source.className='publication';source.innerHTML=clean(html);
 const target=doc.getElementById('pages')!;
 // Paged.js uses the host document for some stylesheet operations. Import
 // source into the host and use a temporary host render target, then transfer
 // the finished page DOM and generated styles to the isolated print document.
 const staging=document.createElement('div');staging.style.cssText='position:absolute;left:-100000px;top:0;width:1200px;visibility:hidden';document.body.append(staging);
 const before=new Set(document.querySelectorAll('style[data-pagedjs-inserted-styles],style[data-pagedjs-generated-styles]'));
 try{
 const engine=new Previewer();const result=await engine.preview(document.importNode(source,true),[{'press-layout.css':pageCSS(layout)}],staging);
 for(const style of document.querySelectorAll('style[data-pagedjs-inserted-styles],style[data-pagedjs-generated-styles]'))doc.head.append(doc.importNode(style,true));
 const css=doc.createElement('style');css.textContent=pageCSS(layout);doc.head.append(css);
 for(const child of Array.from(staging.children))target.append(doc.importNode(child,true));
 return result.total||target.querySelectorAll('.pagedjs_page').length;
 }finally{staging.remove();for(const style of document.querySelectorAll('style[data-pagedjs-inserted-styles],style[data-pagedjs-generated-styles]'))if(!before.has(style))style.remove();}
}
