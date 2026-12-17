import Image from '@tiptap/extension-image';
import type {Editor} from '@tiptap/react';
import {NodeSelection} from '@tiptap/pm/state';
import {readImage} from './imports';

const widthOf=(n:number)=>Math.max(1,Math.min(100,Math.round(n)));

export const PublicationImage=Image.extend({
  draggable:false,
  addAttributes(){
    return {
      ...this.parent?.(),
      'data-width':{default:null},
      'data-align':{default:'left'},
      'data-caption':{default:null,parseHTML:el=>el.getAttribute('data-caption')},
    };
  },
  addNodeView(){
    return ({node,editor,getPos})=>{
      const dom=document.createElement('figure');
      const img=document.createElement('img');
      img.src=node.attrs.src;
      img.alt=node.attrs.alt||'';
      img.draggable=false;
      // Snap to sibling boundaries so a drop never splits a paragraph.
      dom.onpointerdown=e=>{
        if(e.button!==0||(e.target as HTMLElement).classList.contains('grip'))return;
        e.preventDefault();
        dom.setPointerCapture(e.pointerId);
        let marker:HTMLElement|undefined;
        let destination:number|undefined;
        dom.onpointermove=event=>{
          if(Math.abs(event.clientY-e.clientY)<4)return;
          const pos=getPos();
          if(typeof pos!=='number')return;
          const resolved=editor.state.doc.resolve(pos);
          destination=resolved.start();
          marker?.classList.remove('drop-before','drop-after');
          resolved.parent.forEach((child,offset)=>{
            const start=resolved.start()+offset;
            const block=editor.view.nodeDOM(start);
            if(!(block instanceof HTMLElement))return;
            const rect=block.getBoundingClientRect();
            if(event.clientY>=rect.top+rect.height/2)destination=start+child.nodeSize;
          });
          const end=destination===resolved.end();
          const target=editor.view.nodeDOM(end?destination-resolved.parent.lastChild!.nodeSize:destination);
          if(target instanceof HTMLElement){
            marker=target;
            marker.classList.add(end?'drop-after':'drop-before');
          }
        };
        dom.onlostpointercapture=()=>{
          marker?.classList.remove('drop-before','drop-after');
          dom.onpointermove=dom.onpointerup=null;
        };
        dom.onpointerup=()=>{
          marker?.classList.remove('drop-before','drop-after');
          const pos=getPos();
          if(typeof pos!=='number')return;
          if(destination===undefined||destination===pos||destination===pos+node.nodeSize){
            // Do not queue a focus change after the user enters the width field.
            editor.view.focus();
            editor.commands.setNodeSelection(pos);
          }else{
            const tr=editor.state.tr.delete(pos,pos+node.nodeSize);
            const next=tr.mapping.map(destination);
            tr.insert(next,node);
            editor.view.dispatch(tr.setSelection(NodeSelection.create(tr.doc,next)).scrollIntoView());
          }
        };
      };
      dom.dataset.align=node.attrs['data-align'];
      dom.style.width=node.attrs['data-width'] ? node.attrs['data-width']+'%' : 'fit-content';
      dom.append(img);
      if(node.attrs['data-caption']){
        const caption=document.createElement('figcaption');
        caption.textContent=node.attrs['data-caption'];
        dom.append(caption);
      }
      for(const corner of ['nw','ne','sw','se']){
        const grip=document.createElement('span');
        grip.className='grip '+corner;
        grip.onpointerdown=e=>{
          e.preventDefault();
          grip.setPointerCapture(e.pointerId);
          const initial=dom.style.width;
          const start=dom.offsetWidth;
          const parent=dom.parentElement!;
          const css=getComputedStyle(parent);
          const available=parent.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight);
          const scale=(corner.endsWith('w')?-1:1)*(dom.dataset.align==='centre'?2:1);
          const width=(x:number)=>widthOf(100*(start+(x-e.clientX)*scale)/available);
          grip.onpointermove=event=>{dom.style.width=width(event.clientX)+'%'};
          grip.onlostpointercapture=()=>{
            grip.onpointermove=grip.onpointerup=null;
            dom.style.width=initial;
          };
          grip.onpointerup=event=>{
            const pos=getPos();
            if(typeof pos==='number') editor.chain().setNodeSelection(pos)
              .updateAttributes('image',{'data-width':width(event.clientX)}).run();
          };
        };
        dom.append(grip);
      }
      return {dom,stopEvent:event=>event.type==='mousedown'||event.type==='dragstart'};
    };
  },
}).configure({allowBase64:true});

export function ImageControls({editor}:{editor:Editor}){
  const {selection}=editor.state;
  if(!(selection instanceof NodeSelection)||selection.node.type.name!=='image') return null;
  const {node,$from,$to,from,to}=selection;
  const attrs=node.attrs;
  const update=(patch:Record<string,unknown>)=>editor.commands.updateAttributes('image',patch);
  function move(up:boolean){
    const neighbour=up?$from.nodeBefore:$to.nodeAfter;
    if(!neighbour)return;
    const pos=from+(up?-1:1)*neighbour.nodeSize;
    const tr=editor.state.tr.delete(from,to).insert(pos,node);
    editor.view.dispatch(tr.setSelection(NodeSelection.create(tr.doc,pos)).scrollIntoView());
  }
  async function replace(file:File){
    try{
      const src=await readImage(file);
      if(editor.state.doc.nodeAt(from)!==node)return;
      editor.chain().setNodeSelection(from).updateAttributes('image',{src,alt:file.name}).run();
    }catch(error){window.alert(String(error))}
  }
  return <div className="toolbar images" role="group" aria-label="Selected image">
    <button disabled={!$from.nodeBefore} onClick={()=>move(true)}>Move up</button>
    <button disabled={!$to.nodeAfter} onClick={()=>move(false)}>Move down</button>
    {['Left','Centre','Right'].map(label=><button key={label} aria-pressed={attrs['data-align']===label.toLowerCase()}
      onClick={()=>update({'data-align':label.toLowerCase()})}>{label}</button>)}
    <label>Width (%) <input type="number" min="1" max="100" placeholder="Auto" value={attrs['data-width']??''}
      onChange={e=>update({'data-width':e.target.value?widthOf(+e.target.value):null})}/></label>
    <label>Caption <input value={attrs['data-caption']??''} onChange={e=>update({'data-caption':e.target.value||null})}/></label>
    <button onClick={e=>(e.currentTarget.nextElementSibling as HTMLInputElement).click()}>Replace image</button>
    <input hidden type="file" accept="image/png,image/jpeg,image/gif,image/webp" onChange={e=>{
      const file=e.target.files?.[0];
      if(file)void replace(file);
      e.target.value='';
    }}/>
    <button onClick={()=>editor.chain().focus().deleteSelection().run()}>Delete image</button>
  </div>;
}
