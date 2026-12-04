import {useRef,useState} from 'react';
import type {ImageElement} from '../domain/types';
import {imagePresentation} from '../domain/images';

export function CropEditor({element,onApply,onCancel}:{element:ImageElement;onApply:(patch:Partial<ImageElement>)=>void;onCancel:()=>void}){
  const [x,setX]=useState(element.positionX??50),[y,setY]=useState(element.positionY??50),[zoom,setZoom]=useState(element.imageZoom??1);
  const drag=useRef<{x:number;y:number;left:number;top:number;width:number;height:number}|null>(null);
  return <div className="crop-editor" onPointerDown={(event)=>event.stopPropagation()} onDoubleClick={(event)=>event.stopPropagation()}>
    <div className="crop-surface" onPointerDown={(event)=>{event.stopPropagation();const rect=event.currentTarget.getBoundingClientRect();drag.current={x:event.clientX,y:event.clientY,left:x,top:y,width:rect.width,height:rect.height};event.currentTarget.setPointerCapture(event.pointerId)}} onPointerMove={(event)=>{const d=drag.current;if(!d)return;setX(Math.max(0,Math.min(100,d.left-(event.clientX-d.x)*100/d.width)));setY(Math.max(0,Math.min(100,d.top-(event.clientY-d.y)*100/d.height)))}} onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}}>
      <img src={element.src} alt="" draggable={false} style={{objectFit:'cover',...imagePresentation({...element,positionX:x,positionY:y,imageZoom:zoom})}}/>
    </div>
    <div className="crop-controls" onPointerDown={(event)=>event.stopPropagation()}><span>اسحب الصورة لضبط القصّ</span><input aria-label="تكبير القص" type="range" min="1" max="3" step=".05" value={zoom} onChange={(event)=>setZoom(Number(event.target.value))}/><button onClick={()=>onApply({positionX:x,positionY:y,imageZoom:zoom,fit:'cover'})}>تطبيق</button><button onClick={onCancel}>إلغاء</button></div>
  </div>;
}
