import {useState} from 'react';
import type {Slide,SlideElement} from '../domain/types';
import {revealStep} from '../domain/reveal';

export function RevealPanel({slide,onChange,onPreview}:{slide:Slide;onChange:(elements:SlideElement[])=>void;onPreview:()=>void}){
  const [dragged,setDragged]=useState<string|null>(null);
  const entries=slide.elements.map((element,index)=>({element,index,step:revealStep(element,index)})).filter(({element})=>element.reveal&&!element.hidden).sort((a,b)=>a.step-b.step||a.index-b.index);
  const update=(id:string,patch:Partial<SlideElement>)=>onChange(slide.elements.map((item)=>item.id===id?{...item,...patch} as SlideElement:item));
  const move=(id:string,to:number)=>{
    const source=entries.find((entry)=>entry.element.id===id);
    if(!source)return;
    const without=entries.filter((entry)=>entry.element.id!==id);
    const ids=without.map((entry)=>entry.element.id);ids.splice(Math.max(0,Math.min(ids.length,to)),0,id);
    // Preserve all other groups; the moved item becomes its own step.
    const keys=ids.map((entryId)=>entryId===id?`moved:${id}`:`step:${entries.find((entry)=>entry.element.id===entryId)!.step}`);
    let order=0,previous='';const steps=keys.map((key)=>{if(key!==previous)order++;previous=key;return order});
    onChange(slide.elements.map((item)=>{const index=ids.indexOf(item.id);return index<0?item:{...item,revealOrder:steps[index]}}));
  };
  return <section className="reveal-panel"><h3>ترتيب ظهور العناصر</h3><p className="section-help">اسحب العنصر أو استخدم الأسهم. فعّل «مع السابق» لظهورهما معاً. ترتيب الطبقات لا يتغير.</p>
    {entries.length?entries.map(({element,step},index)=><div className="reveal-row" key={element.id} draggable onDragStart={()=>setDragged(element.id)} onDragEnd={()=>setDragged(null)} onDragOver={(event)=>event.preventDefault()} onDrop={(event)=>{event.preventDefault();if(dragged&&dragged!==element.id)move(dragged,index);setDragged(null)}}>
      <span title="اسحب للترتيب">⠿</span><strong>{element.name}</strong><small>خطوة {step}</small>
      <button aria-label={`تقديم ${element.name}`} disabled={index===0} onClick={()=>move(element.id,index-1)}>↑</button><button aria-label={`تأخير ${element.name}`} disabled={index===entries.length-1} onClick={()=>move(element.id,index+1)}>↓</button>
      {index>0&&<label><input type="checkbox" checked={step===entries[index-1].step} onChange={(event)=>update(element.id,{revealOrder:event.target.checked?entries[index-1].step:Math.max(...entries.map((item)=>item.step))+1})}/> مع السابق</label>}
      <button aria-label={`إلغاء ظهور ${element.name} بالتتابع`} onClick={()=>update(element.id,{reveal:false})}>×</button>
    </div>):<p>لا توجد عناصر مؤجلة الظهور بعد.</p>}
    <details><summary>إضافة عنصر للظهور بالتتابع</summary>{slide.elements.filter((item)=>!item.reveal&&!item.hidden).map((item)=><button className="wide-action" key={item.id} onClick={()=>update(item.id,{reveal:true,revealOrder:Math.max(0,...entries.map((entry)=>entry.step))+1})}>{item.name}</button>)}</details><button className="wide-action" onClick={onPreview}>معاينة الظهور في هذه الشريحة</button>
  </section>;
}
