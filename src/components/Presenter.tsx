import {useEffect,useRef,useState,type PointerEvent as ReactPointerEvent} from 'react';
import {ChevronLeft,ChevronRight,List,Maximize,Minimize,NotebookPen,X} from 'lucide-react';
import type {Project,Theme} from '../domain/types';
import {ElementContent} from './ElementContent';
import {revealGroups,revealStep} from '../domain/reveal';

export function Presenter({project,theme,onClose}:{project:Project;theme:Theme;onClose:()=>void}){
  const [index,setIndex]=useState(0),[notes,setNotes]=useState(false),[toc,setToc]=useState(false),[full,setFull]=useState(false),[scale,setScale]=useState(.75);
  const [black,setBlack]=useState(false),[seconds,setSeconds]=useState(0),[running,setRunning]=useState(false),[revealed,setRevealed]=useState(0);
  const [tool,setTool]=useState<'none'|'laser'|'pen'>('none');
  const [zoom,setZoom]=useState(100);
  const [laser,setLaser]=useState<{x:number;y:number}|null>(null);
  const [strokes,setStrokes]=useState<{x:number;y:number}[][]>([]);
  const drawing=useRef(false);
  const slide=project.slides[index];
  const groups=revealGroups(slide.elements);
  const revealedIds=new Set(slide.elements.flatMap((item,i)=>item.reveal&&!item.hidden&&groups.slice(0,revealed).includes(revealStep(item,i))?[item.id]:[]));
  const go=(next:number)=>{setIndex(Math.max(0,Math.min(project.slides.length-1,next)));setRevealed(0);setStrokes([]);setLaser(null)};
  const advance=()=>{if(revealed<groups.length)setRevealed(revealed+1);else go(index+1)};
  const previous=()=>{if(revealed>0)setRevealed(revealed-1);else go(index-1)};
  useEffect(()=>{if(!running)return;const id=window.setInterval(()=>setSeconds((value)=>value+1),1000);return()=>window.clearInterval(id)},[running]);
  useEffect(()=>{const resize=()=>setScale(Math.max(.05,Math.min((window.innerWidth-32)/1600,(window.innerHeight-145)/900))*zoom/100);resize();window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize)},[zoom]);
  useEffect(()=>{const key=(event:KeyboardEvent)=>{const target=event.target as HTMLElement;if(target.matches('input,textarea,select,button'))return;if(event.key==='ArrowLeft'||event.key===' '){event.preventDefault();advance()}if(event.key==='ArrowRight')previous();if(event.key.toLowerCase()==='n')setNotes((v)=>!v);if(event.key.toLowerCase()==='o')setToc((v)=>!v);if(event.key.toLowerCase()==='b')setBlack((v)=>!v);if(event.key==='Escape'){if(black)setBlack(false);else if(tool!=='none')setTool('none');else onClose()}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[index,black,tool,revealed,project,onClose]);
  const point=(event:ReactPointerEvent<HTMLDivElement>)=>{const rect=event.currentTarget.getBoundingClientRect();return {x:(event.clientX-rect.left)*1600/rect.width,y:(event.clientY-rect.top)*900/rect.height}};
  return <div className="presenter">
    <header><span>أَثَر · {project.title}</span><div><button onClick={()=>setZoom((value)=>Math.max(50,value-10))} aria-label="تصغير العرض">−</button><button onClick={()=>setZoom(100)} title="ملاءمة العرض للشاشة">{zoom}% · ملاءمة</button><button onClick={()=>setZoom((value)=>Math.min(150,value+10))} aria-label="تكبير العرض">+</button><button onClick={()=>setRunning(!running)} title="بدء أو إيقاف المؤقت">⏱ {String(Math.floor(seconds/60)).padStart(2,'0')}:{String(seconds%60).padStart(2,'0')} {running?'إيقاف':'بدء'}</button><button onClick={()=>{setRunning(false);setSeconds(0)}}>تصفير</button><button onClick={()=>setBlack(!black)}>شاشة سوداء B</button><button className={tool==='laser'?'active':''} onClick={()=>setTool(tool==='laser'?'none':'laser')}>مؤشر ليزر</button><button className={tool==='pen'?'active':''} onClick={()=>setTool(tool==='pen'?'none':'pen')}>قلم</button><button onClick={()=>setStrokes([])}>مسح الرسم</button><button onClick={()=>setToc(!toc)}><List/>الفهرس</button><button onClick={()=>setNotes(!notes)}><NotebookPen/>الملاحظات</button><button onClick={()=>{if(!document.fullscreenElement){void document.documentElement.requestFullscreen();setFull(true)}else{void document.exitFullscreen();setFull(false)}}}>{full?<Minimize/>:<Maximize/>}</button><button onClick={onClose}><X/></button></div></header>
    <main><div className={`presentation-scale tool-${tool}`} style={{width:1600*scale,height:900*scale}} onPointerDown={(event)=>{if(tool!=='pen')return;const start=point(event);drawing.current=true;event.currentTarget.setPointerCapture?.(event.pointerId);setStrokes((old)=>[...old,[start]])}} onPointerMove={(event)=>{if(tool==='laser')setLaser({x:event.clientX-event.currentTarget.getBoundingClientRect().left,y:event.clientY-event.currentTarget.getBoundingClientRect().top});if(tool==='pen'&&drawing.current){const next=point(event);setStrokes((old)=>old.map((stroke,i)=>i===old.length-1?[...stroke,next]:stroke))}}} onPointerUp={()=>{drawing.current=false}} onPointerCancel={()=>{drawing.current=false}} onLostPointerCapture={()=>{drawing.current=false}} onPointerLeave={()=>setLaser(null)}>
      <div key={slide.id} className={`presentation-slide transition-${slide.transition}`} style={{background:slide.backgroundImage?`url(${slide.backgroundImage}) center/cover`:slide.background,transform:`scale(${scale})`}}>{slide.elements.filter((item)=>!item.hidden&&(!item.reveal||revealedIds.has(item.id))).map((element)=><div key={element.id} className="presentation-element" style={{left:element.x,top:element.y,width:element.width,height:element.height,transform:`rotate(${element.rotation}deg)`,opacity:element.opacity,zIndex:slide.elements.indexOf(element)+1}}><ElementContent element={element} theme={theme}/></div>)}</div>
      <svg className="presenter-ink" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true">{strokes.map((stroke,i)=><polyline key={i} points={stroke.map((p)=>`${p.x},${p.y}`).join(' ')} fill="none" stroke="#ff5252" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>)}</svg>
      {tool==='laser'&&laser&&<span className="presenter-laser" style={{left:laser.x,top:laser.y}}/>}
    </div></main>
    <footer><button onClick={previous} disabled={!index&&!revealed}><ChevronRight/></button><span>{index+1} / {project.slides.length}</span><div className="progress"><i style={{width:`${(index+1)/project.slides.length*100}%`,background:theme.accent}}/></div><button onClick={advance} disabled={index===project.slides.length-1&&revealed>=groups.length}><ChevronLeft/></button></footer>
    {notes&&<aside className="presenter-notes"><strong>ملاحظات المحاضر</strong><p>{slide.notes||'لا توجد ملاحظات لهذه الشريحة.'}</p><small>التالي: {project.slides[index+1]?.name||'نهاية العرض'}</small></aside>}
    {toc&&<aside className="presenter-toc"><strong>الشرائح</strong>{project.slides.map((item,i)=><button className={i===index?'active':''} key={item.id} onClick={()=>{go(i);setToc(false)}}><span>{String(i+1).padStart(2,'0')}</span>{item.name}</button>)}</aside>}
    {black&&<button aria-label="إنهاء الشاشة السوداء" onClick={()=>setBlack(false)} style={{position:'fixed',inset:0,zIndex:9999,background:'#000',border:0,cursor:'pointer'}}/>}
  </div>;
}
