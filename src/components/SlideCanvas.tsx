import {useRef,useState,type PointerEvent as ReactPointerEvent,type DragEvent} from 'react';
import {Maximize2,RotateCw} from 'lucide-react';
import {CANVAS_HEIGHT,CANVAS_WIDTH,type Slide,type SlideElement,type Theme} from '../domain/types';
import {imageTransferSources} from '../utils/images';
import {ElementContent} from './ElementContent';
import {CropEditor} from './CropEditor';
import {adjustTextSpans} from '../domain/richText';

type Patch = Partial<SlideElement>;

interface Props {
  slide:Slide;
  theme:Theme;
  selectedId:string|null;
  selectedIds:string[];
  zoom:number;
  onSelect:(id:string|null)=>void;
  onToggle:(id:string)=>void;
  onChange:(id:string,patch:Patch)=>void;
  onChangeMany:(changes:{id:string;x:number;y:number}[])=>void;
  onImportImages:(sources:Array<File|string>,point?:{x:number;y:number})=>void;
  onError:(message:string)=>void;
  showGrid?:boolean;
}

type Gesture = {kind:'move'|'resize'|'rotate';id:string;startX:number;startY:number;original:SlideElement;node:HTMLElement};

export function SlideCanvas({slide,theme,selectedId,selectedIds,zoom,onSelect,onToggle,onChange,onChangeMany,onImportImages,onError,showGrid}:Props){
  const stageRef=useRef<HTMLDivElement>(null);
  const [dragging,setDragging]=useState(false);
  const [editingId,setEditingId]=useState<string|null>(null);
  const [cropId,setCropId]=useState<string|null>(null);
  const [editingText,setEditingText]=useState('');
  const cancelEdit=useRef(false);

  const startGesture=(event:ReactPointerEvent,element:SlideElement,kind:Gesture['kind'])=>{
    if(element.locked)return;
    event.preventDefault();event.stopPropagation();if(event.shiftKey&&kind==='move'){onToggle(element.id);return}if(!selectedIds.includes(element.id))onSelect(element.id);
    const node=(event.currentTarget.closest('.canvas-element')??event.currentTarget) as HTMLElement;
    const gesture:Gesture={kind,id:element.id,startX:event.clientX,startY:event.clientY,original:structuredClone(element),node};
    const group=kind==='move'&&selectedIds.includes(element.id)&&selectedIds.length>1?slide.elements.filter((item)=>selectedIds.includes(item.id)&&!item.locked).map((item)=>({id:item.id,x:item.x,y:item.y,node:stageRef.current?.querySelector(`[data-element-id="${CSS.escape(item.id)}"]`) as HTMLElement|null})):[];
    const position=(dx:number,dy:number)=>{const x=Math.round(gesture.original.x+dx),y=Math.round(gesture.original.y+dy);const candidatesX=[0,CANVAS_WIDTH/2,CANVAS_WIDTH,...slide.elements.filter((e)=>e.id!==element.id&&!e.hidden).flatMap((e)=>[e.x,e.x+e.width/2,e.x+e.width])];const candidatesY=[0,CANVAS_HEIGHT/2,CANVAS_HEIGHT,...slide.elements.filter((e)=>e.id!==element.id&&!e.hidden).flatMap((e)=>[e.y,e.y+e.height/2,e.y+e.height])];let bestX=9,bestY=9,offsetX=0,offsetY=0;for(const p of [x,x+element.width/2,x+element.width])for(const target of candidatesX)if(Math.abs(target-p)<bestX){bestX=Math.abs(target-p);offsetX=target-p;}for(const p of [y,y+element.height/2,y+element.height])for(const target of candidatesY)if(Math.abs(target-p)<bestY){bestY=Math.abs(target-p);offsetY=target-p;}return {x:Math.round(x+offsetX),y:Math.round(y+offsetY)}};
    const dimensions=(dx:number,dy:number,keep:boolean)=>{const width=Math.max(40,Math.round(gesture.original.width+dx));return {width,height:keep?Math.max(30,Math.round(width*gesture.original.height/gesture.original.width)):Math.max(30,Math.round(gesture.original.height+dy))}};
    const move=(e:PointerEvent)=>{
      const rect=stageRef.current?.getBoundingClientRect();if(!rect)return;
      const dx=(e.clientX-gesture.startX)*CANVAS_WIDTH/rect.width;
      const dy=(e.clientY-gesture.startY)*CANVAS_HEIGHT/rect.height;
      if(kind==='move'){
        const {x,y}=position(dx,dy);
        gesture.node.style.left=`${x/CANVAS_WIDTH*100}%`;gesture.node.style.top=`${y/CANVAS_HEIGHT*100}%`;
        for(const item of group){if(item.id===element.id||!item.node)continue;item.node.style.left=`${(item.x+x-gesture.original.x)/CANVAS_WIDTH*100}%`;item.node.style.top=`${(item.y+y-gesture.original.y)/CANVAS_HEIGHT*100}%`}
      }else if(kind==='resize'){
        const {width,height}=dimensions(dx,dy,element.kind==='image'&&element.lockAspectRatio!==false?!e.shiftKey:e.shiftKey);
        gesture.node.style.width=`${width/CANVAS_WIDTH*100}%`;gesture.node.style.height=`${height/CANVAS_HEIGHT*100}%`;
      }else{
        const box=gesture.node.getBoundingClientRect();const cx=box.left+box.width/2,cy=box.top+box.height/2;
        const rotation=Math.round(Math.atan2(e.clientY-cy,e.clientX-cx)*180/Math.PI+90);
        gesture.node.style.transform=`rotate(${rotation}deg)`;
      }
    };
    const end=(e:PointerEvent)=>{
      const rect=stageRef.current?.getBoundingClientRect();
      if(rect){const dx=(e.clientX-gesture.startX)*CANVAS_WIDTH/rect.width,dy=(e.clientY-gesture.startY)*CANVAS_HEIGHT/rect.height;
        if(kind==='move'){const {x,y}=position(dx,dy);if(group.length>1)onChangeMany(group.map((item)=>({id:item.id,x:item.x+x-gesture.original.x,y:item.y+y-gesture.original.y})));else onChange(element.id,{x,y} as Patch)}
        else if(kind==='resize')onChange(element.id,dimensions(dx,dy,element.kind==='image'&&element.lockAspectRatio!==false?!e.shiftKey:e.shiftKey) as Patch);
        else {const box=gesture.node.getBoundingClientRect(),cx=box.left+box.width/2,cy=box.top+box.height/2;onChange(element.id,{rotation:Math.round(Math.atan2(e.clientY-cy,e.clientX-cx)*180/Math.PI+90)} as Patch);}
      }
      window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);
    };
    window.addEventListener('pointermove',move);window.addEventListener('pointerup',end,{once:true});
  };

  const onDrop=(event:DragEvent)=>{
    event.preventDefault();event.stopPropagation();setDragging(false);
    const rect=stageRef.current?.getBoundingClientRect();if(!rect)return;
    const sources=imageTransferSources(event.dataTransfer);
    if(sources.length)onImportImages(sources,{x:(event.clientX-rect.left)*CANVAS_WIDTH/rect.width,y:(event.clientY-rect.top)*CANVAS_HEIGHT/rect.height});
    else onError('أفلت ملفات صور أو صورة من صفحة ويب داخل الشريحة');
  };

  return <div className="canvas-viewport" style={{width:CANVAS_WIDTH*zoom/100,height:CANVAS_HEIGHT*zoom/100}}>
    <div className={`canvas-frame ${dragging?'drop-active':''}`} ref={stageRef} onPointerDown={()=>onSelect(null)} onDragOver={(event)=>{event.preventDefault();setDragging(true)}} onDragLeave={(event)=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))setDragging(false)}} onDrop={onDrop}
      style={{background:slide.backgroundImage?`linear-gradient(#0003,#0003),url(${slide.backgroundImage}) center/cover`:slide.background,transform:`scale(${zoom/100})`}}>
      {showGrid&&<div className="canvas-grid" aria-hidden="true"/>}
      {slide.elements.map((element)=>!element.hidden&&<div key={element.id} data-element-id={element.id} className={`canvas-element ${selectedIds.includes(element.id)?'selected':''} ${element.locked?'locked':''}`}
        style={{left:`${element.x/CANVAS_WIDTH*100}%`,top:`${element.y/CANVAS_HEIGHT*100}%`,width:`${element.width/CANVAS_WIDTH*100}%`,height:`${element.height/CANVAS_HEIGHT*100}%`,transform:`rotate(${element.rotation}deg)`,opacity:element.opacity,zIndex:slide.elements.indexOf(element)+1}}
        onPointerDown={(event)=>{if(editingId!==element.id&&cropId!==element.id)startGesture(event,element,'move')}} onDoubleClick={(event)=>{event.stopPropagation();onSelect(element.id);if(element.kind==='text'){cancelEdit.current=false;setEditingText(element.text);setEditingId(element.id)}if(element.kind==='image'&&!element.locked&&element.src)setCropId(element.id)}}>
        {cropId===element.id&&element.kind==='image'?<CropEditor key={element.id} element={element} onApply={(patch)=>{onChange(element.id,patch);setCropId(null)}} onCancel={()=>setCropId(null)}/>:<ElementContent element={element} theme={theme}/>}
        {editingId===element.id&&element.kind==='text'&&<textarea autoFocus className="canvas-direct-edit" value={editingText} onChange={(event)=>setEditingText(event.target.value)} onPointerDown={(event)=>event.stopPropagation()} onKeyDown={(event)=>{event.stopPropagation();if(event.key==='Escape'){cancelEdit.current=true;setEditingId(null)}}} onBlur={()=>{if(!cancelEdit.current&&editingText!==element.text)onChange(element.id,{text:editingText,spans:adjustTextSpans(element.text,editingText,element.spans||[])} as Patch);setEditingId(null)}} style={{fontSize:element.fontSize,fontFamily:element.fontFamily,fontWeight:element.fontWeight,textAlign:element.align,lineHeight:element.lineHeight,color:element.color,padding:element.padding,background:element.background}}/>}
        {selectedId===element.id&&selectedIds.length===1&&!element.locked&&cropId!==element.id&&<>
          <button className="resize-handle" title={element.kind==='image'?'اسحب مع الحفاظ على النسبة · Shift لتغيير الإطار بحرية':'Shift للحفاظ على النسبة'} aria-label="تغيير الحجم" onPointerDown={(event)=>startGesture(event,element,'resize')}><Maximize2/></button>
          <button className="rotate-handle" aria-label="تدوير" title="اسحب للتدوير · نقرتان لإعادة الدوران إلى صفر" onPointerDown={(event)=>startGesture(event,element,'rotate')} onDoubleClick={(event)=>{event.preventDefault();event.stopPropagation();onChange(element.id,{rotation:0} as Patch)}}><RotateCw/></button>
        </>}
      </div>)}
      {dragging&&<div className="drop-overlay">أفلت الصورة هنا</div>}
    </div>
  </div>;
}

