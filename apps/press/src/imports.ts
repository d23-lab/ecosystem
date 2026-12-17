import DOMPurify from 'dompurify';

export const MAX_FILE=20*1024*1024;
const tags=['p','h1','h2','h3','h4','h5','h6','strong','b','em','i','s','del','u','ul','ol','li','blockquote','pre','code','br','hr','img','a','table','thead','tbody','tr','th','td'];
export function cleanContent(html:string) {
 const safe=DOMPurify.sanitize(html,{RETURN_DOM:true,ALLOWED_TAGS:tags,ALLOWED_ATTR:['data-caption','data-align','data-width','href','src','alt','title','start','colspan','rowspan'],ALLOW_DATA_ATTR:false});
 if(!safe) throw Error('Cannot read this document safely.');
 const doc=safe.ownerDocument;
 for(const img of safe.querySelectorAll('img')){
   if(!/^(?:[1-9]\d?|100)$/.test(img.dataset.width||''))img.removeAttribute('data-width');
   if(!['left','centre','right'].includes(img.dataset.align||''))img.removeAttribute('data-align');
   if(!/^data:image\/(png|jpeg|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(img.getAttribute('src')||'')){const p=doc.createElement('p');p.textContent='[External or unsupported image omitted: '+(img.getAttribute('alt')||'image')+']';img.replaceWith(p);}}
 for(const a of safe.querySelectorAll('a')){const href=a.getAttribute('href')||'';if(!/^(https?:\/\/|mailto:|#)/i.test(href))a.removeAttribute('href');}
 return safe;
}
export function clean(html:string):string {return cleanContent(html).innerHTML;}
export function plain(text:string){const esc=(x:string)=>x.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');return text.replace(/\r\n?/g,'\n').split(/\n\s*\n/).map(x=>'<p>'+esc(x).replaceAll('\n','<br>')+'</p>').join('');}
export async function importDocument(file:File){if(file.size>MAX_FILE)throw Error('Files must be smaller than 20 MB.');const ext=file.name.split('.').pop()?.toLowerCase();let html:string;let warnings:string[]=[];
 if(ext==='docx'){const {default:mammoth}=await import('mammoth');const result=await mammoth.convertToHtml({arrayBuffer:await file.arrayBuffer()},{externalFileAccess:false});html=result.value;warnings=result.messages.map(x=>x.message);}
 else if(ext==='md'||ext==='markdown')html=await (await import('marked')).marked.parse(await file.text());
 else if(ext==='txt')html=plain(await file.text());
 else throw Error('Choose a DOCX, Markdown or TXT document.');
 if(/<table\b/i.test(html))warnings.push('Tables are imported as readable text; complex table layout is not supported in this version.');
 if(/<img\b/i.test(html))warnings.push('Only embedded PNG, JPEG, GIF and WebP images are retained. External images are omitted.');
 const safe=clean(html);if(safe.length>30_000_000)throw Error('Converted document exceeds the 30 MB project limit.');
 return {html:safe,title:file.name.replace(/\.[^.]+$/,''),warnings};
}
export function readImage(file:File):Promise<string>{return new Promise((resolve,reject)=>{if(!/^image\/(png|jpeg|gif|webp)$/.test(file.type)||file.size>MAX_FILE){reject(Error('Choose a PNG, JPEG, GIF or WebP under 20 MB.'));return;}const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(Error('Image could not be read.'));reader.readAsDataURL(file);});}
