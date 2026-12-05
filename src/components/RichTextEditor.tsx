import {useRef,useState} from 'react';
import type {SlideElement,TextElement} from '../domain/types';
import {adjustTextSpans} from '../domain/richText';

export function RichTextEditor({element,patch}:{element:TextElement;patch:(value:Partial<SlideElement>)=>void}){
  const selection=useRef({start:0,end:0});const [color,setColor]=useState('#d49038');
  const format=(bold:boolean)=>{const {start,end}=selection.current;if(end<=start)return;patch({spans:[...(element.spans||[]),{start,end,...(bold?{bold:true}:{color})}].slice(-200)} as Partial<SlideElement>)};
  const list=(numbered:boolean)=>patch({text:element.text.split('\n').map((line,i)=>`${numbered?`${i+1}.`:'•'} ${line}`).join('\n'),spans:[]} as Partial<SlideElement>);
  return <><textarea aria-label="نص العنصر" rows={6} value={element.text} onSelect={(event)=>{selection.current={start:event.currentTarget.selectionStart,end:event.currentTarget.selectionEnd}}} onChange={(event)=>patch({text:event.target.value,spans:adjustTextSpans(element.text,event.target.value,element.spans||[])} as Partial<SlideElement>)}/><div className="rich-controls"><button onMouseDown={(event)=>event.preventDefault()} onClick={()=>format(true)}>عريض للتحديد</button><input aria-label="لون النص المحدد" type="color" value={color} onChange={(event)=>setColor(event.target.value)}/><button onMouseDown={(event)=>event.preventDefault()} onClick={()=>format(false)}>لون التحديد</button><button onClick={()=>list(false)}>قائمة نقطية</button><button onClick={()=>list(true)}>قائمة مرقمة</button><button onClick={()=>patch({spans:[]} as Partial<SlideElement>)}>إزالة التنسيق الجزئي</button></div><p className="section-help">حدد الكلمات داخل مربع النص ثم اختر التنسيق. إنشاء قائمة يعيد ضبط التنسيق الجزئي.</p></>;
}
